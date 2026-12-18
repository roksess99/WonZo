// Address lookup without a network (D-41, WZ-6): the pieces that decide what
// the customer sees. The service is only ever a stub (tests/unit/address-stub.ts).

import { afterEach, describe, expect, it, vi } from "vitest";
import { LruCache } from "@/lib/address/cache";
import { fetchAddress } from "@/lib/address/client";
import { normalizeAddressInput } from "@/lib/address/normalize";
import { parseAddressResponse } from "@/lib/address/parse";
import { CLIENT_TIMEOUT_MS, fillFromFound, LOOKUP_DEBOUNCE_MS, noteKey, outcomeFromApi, RETRY_COOLDOWN_MS, shouldLookup, statusAfter, type SessionEntry } from "@/lib/address/state";
import { HOUSE_NUMBER, POSTCODE, parseCustomer } from "@/lib/orders/customer";
import { DAM_ROW, REAL_HOST, stubFetch } from "./address-stub";

afterEach(() => vi.unstubAllEnvs());

describe("one definition of postcode and house number", () => {
  it("exports the regexes that parseCustomer uses", () => {
    expect(POSTCODE.test("1012 JS")).toBe(true);
    expect(POSTCODE.test("0123 AB")).toBe(false);
    expect(HOUSE_NUMBER.test("12a")).toBe(true);
    expect(HOUSE_NUMBER.test("a12")).toBe(false);
  });

  it("leaves parseCustomer as it was", () => {
    const ok = parseCustomer({ email: "a@b.nl", phone: "0612345678", firstName: "A", lastName: "B", street: "Dam", houseNumber: "1", postcode: "1012js", city: "Amsterdam", country: "NL" });
    expect(ok).toMatchObject({ ok: true, customer: { postcode: "1012 JS" } });
  });
});

describe("normalisation", () => {
  it("makes one key out of the ways to type an address", () => {
    expect(normalizeAddressInput("1012 js", "1")).toEqual({ postcode: "1012JS", houseNumber: "1", key: "1012JS|1" });
    expect(normalizeAddressInput(" 1012JS ", "12 a")).toEqual({ postcode: "1012JS", houseNumber: "12", key: "1012JS|12" });
  });

  it("sends and remembers only the digits: an addition does not change street or city", () => {
    for (const typed of ["12", "12a", "12 A", "12-3", "12bis"]) expect(normalizeAddressInput("1012 JS", typed)).toEqual({ postcode: "1012JS", houseNumber: "12", key: "1012JS|12" });
    expect(normalizeAddressInput("1012 JS", "12345a")?.houseNumber).toBe("12345");
  });

  it("refuses what the form refuses", () => {
    expect(normalizeAddressInput("1012", "1")).toBeNull();
    expect(normalizeAddressInput("0123 AB", "1")).toBeNull();
    expect(normalizeAddressInput("1012 JS", "")).toBeNull();
    expect(normalizeAddressInput("1012 JS", "../1")).toBeNull();
    expect(normalizeAddressInput(undefined, 1)).toBeNull();
  });
});

describe("parsing the service's answer", () => {
  it("takes street and city from one Dutch result, and nothing else", () => {
    const parsed = parseAddressResponse([DAM_ROW]);
    expect(parsed).toEqual({ kind: "found", street: "Dam", city: "Amsterdam" });
    expect(Object.keys(parsed)).toEqual(["kind", "street", "city"]);
  });

  it("fills in when all results agree (apartments, additions)", () => {
    expect(parseAddressResponse([DAM_ROW, { ...DAM_ROW, huisletter: "A" }])).toMatchObject({ kind: "found", street: "Dam" });
  });

  it("does not fill in when results differ", () => {
    expect(parseAddressResponse([DAM_ROW, { ...DAM_ROW, straat: "Damrak" }])).toEqual({ kind: "ambiguous" });
    expect(parseAddressResponse([DAM_ROW, { ...DAM_ROW, plaats: "Diemen" }])).toEqual({ kind: "ambiguous" });
  });

  it("ignores a result outside the Netherlands", () => {
    expect(parseAddressResponse([{ ...DAM_ROW, country: "be" }])).toEqual({ kind: "not-found" });
    expect(parseAddressResponse([{ ...DAM_ROW, country: "be" }, DAM_ROW])).toMatchObject({ kind: "found" });
  });

  it("treats empty and invalid answers as not found", () => {
    for (const bad of [[], null, undefined, "x", 3, {}, [null], [{}], [{ country: "nl", straat: "Dam" }], [{ ...DAM_ROW, straat: 5 }], [{ ...DAM_ROW, plaats: "" }], [{ ...DAM_ROW, straat: "Da\u0000m" }], [{ ...DAM_ROW, straat: "x".repeat(201) }]]) {
      expect(parseAddressResponse(bad)).toEqual({ kind: "not-found" });
    }
  });
});

describe("the client of the service", () => {
  it("asks the fixed host, without spaces in the postcode, with a timeout and no cache", async () => {
    const stub = stubFetch({ "/api/postcode/1012JS/1": { status: 200, body: [DAM_ROW] } });
    const result = await fetchAddress("1012JS", "1", { fetch: stub.fn });
    expect(result).toEqual({ kind: "found", street: "Dam", city: "Amsterdam" });
    expect(stub.calls).toHaveLength(1);
    expect(stub.calls[0]!.url).toBe(`https://${REAL_HOST}/api/postcode/1012JS/1`);
    expect(stub.calls[0]!.init?.cache).toBe("no-store");
    expect(stub.calls[0]!.init?.signal).toBeInstanceOf(AbortSignal);
    expect(stub.calls[0]!.init?.method ?? "GET").toBe("GET");
  });

  it("does not follow a redirect", async () => {
    const stub = stubFetch({ "/api/postcode/1012JS/1": { status: 200, body: [DAM_ROW] } });
    await fetchAddress("1012JS", "1", { fetch: stub.fn });
    expect(stub.calls[0]!.init?.redirect).toBe("error");
    const redirected = async () => {
      throw new TypeError("fetch failed: redirect");
    };
    expect(await fetchAddress("1012JS", "1", { fetch: redirected as unknown as typeof fetch })).toMatchObject({ kind: "unavailable", reason: "network" });
  });

  it("puts the whole house number through encodeURIComponent", async () => {
    const stub = stubFetch({});
    await fetchAddress("1012JS", "1/2", { fetch: stub.fn });
    expect(stub.calls[0]!.url).toContain("/1012JS/1%2F2");
  });

  it("maps statuses: only 404 is not found; 400, 429, 503, 500 are unavailable", async () => {
    const run = async (status: number) => fetchAddress("1012JS", "1", { fetch: stubFetch({ "/api/postcode/1012JS/1": { status } }).fn });
    expect(await run(404)).toEqual({ kind: "not-found" });
    // A 400 says our request was wrong: that is a fault to look at, not "no such address".
    expect(await run(400)).toMatchObject({ kind: "unavailable", reason: "http", status: 400 });
    expect(await run(429)).toMatchObject({ kind: "unavailable", reason: "http", status: 429 });
    expect(await run(503)).toMatchObject({ kind: "unavailable", reason: "http", status: 503 });
    expect(await run(500)).toMatchObject({ kind: "unavailable", reason: "http", status: 500 });
  });

  it("maps a timeout, a network error and broken JSON to unavailable, without retrying", async () => {
    const timeout = stubFetch({ "/api/postcode/1012JS/1": "timeout" });
    expect(await fetchAddress("1012JS", "1", { fetch: timeout.fn })).toMatchObject({ kind: "unavailable", reason: "timeout" });
    expect(timeout.calls).toHaveLength(1); // one attempt, no retry (it would eat the shop-wide limit)
    const network = stubFetch({ "/api/postcode/1012JS/1": "network" });
    expect(await fetchAddress("1012JS", "1", { fetch: network.fn })).toMatchObject({ kind: "unavailable", reason: "network" });
    const broken = stubFetch({ "/api/postcode/1012JS/1": { status: 200, raw: "<html>" } });
    expect(await fetchAddress("1012JS", "1", { fetch: broken.fn })).toMatchObject({ kind: "unavailable", reason: "parse" });
    expect(broken.calls).toHaveLength(1);
  });

  it("lets another base URL through outside production only", async () => {
    const stub = stubFetch({ "/api/postcode/1012JS/1": { status: 200, body: [DAM_ROW] } }, ["stub.test"]);
    await fetchAddress("1012JS", "1", { fetch: stub.fn, baseUrl: "https://stub.test" });
    expect(stub.calls[0]!.url.startsWith("https://stub.test/")).toBe(true);

    vi.stubEnv("NODE_ENV", "production");
    const prod = stubFetch({ "/api/postcode/1012JS/1": { status: 200, body: [DAM_ROW] } });
    await fetchAddress("1012JS", "1", { fetch: prod.fn, baseUrl: "https://stub.test" });
    expect(prod.calls[0]!.url.startsWith(`https://${REAL_HOST}/`)).toBe(true);
  });

  it("the stub itself refuses any other host, so no test reaches the real world", async () => {
    const stub = stubFetch({});
    await expect(stub.fn("https://wonzo.nl/api/health")).rejects.toThrow(/real host/);
    await expect(stub.fn("https://example.com/")).rejects.toThrow(/real host/);
    expect(stub.calls).toHaveLength(0);
  });
});

describe("the cache", () => {
  it("keeps an entry for 24 hours, then forgets it", () => {
    let now = 0;
    const cache = new LruCache<string>({ max: 500, ttlMs: 24 * 3_600_000, now: () => now });
    cache.set("a", "x");
    now = 24 * 3_600_000 - 1;
    expect(cache.get("a")).toBe("x");
    now = 24 * 3_600_000;
    expect(cache.get("a")).toBeUndefined();
    expect(cache.size).toBe(0);
  });

  it("drops the least recently used entry beyond its maximum", () => {
    const cache = new LruCache<number>({ max: 3, ttlMs: 1000, now: () => 0 });
    cache.set("a", 1);
    cache.set("b", 2);
    cache.set("c", 3);
    cache.get("a"); // a is fresh again, b is now the oldest
    cache.set("d", 4);
    expect(cache.get("b")).toBeUndefined();
    expect([cache.get("a"), cache.get("c"), cache.get("d")]).toEqual([1, 3, 4]);
    expect(cache.size).toBe(3);
  });

  it("never grows past 500 by default", () => {
    const cache = new LruCache<number>();
    for (let i = 0; i < 600; i++) cache.set(String(i), i);
    expect(cache.size).toBe(500);
  });
});

describe("the state machine", () => {
  it("waits 600 ms of silence", () => {
    expect(LOOKUP_DEBOUNCE_MS).toBe(600);
  });

  it("asks only for a valid address not yet asked in this session", () => {
    const session = new Map<string, SessionEntry>([["1012JS|1", { outcome: { kind: "found", street: "Dam", city: "Amsterdam" }, at: 0 }]]);
    expect(shouldLookup("1012JS|1", session, 10 * 3_600_000)).toBe(false);
    expect(shouldLookup("1012JS|2", session, 0)).toBe(true);
    expect(shouldLookup(null, session, 0)).toBe(false);
  });

  it("keeps found, not found and ambiguous for the whole session", () => {
    for (const outcome of [{ kind: "found", street: "Dam", city: "Amsterdam" }, { kind: "not-found" }, { kind: "ambiguous" }] as const) {
      expect(shouldLookup("k", new Map([["k", { outcome, at: 0 }]]), 24 * 3_600_000)).toBe(false);
    }
  });

  it("lets an outage or our own limit rest for 45 s per key, then allows another try", () => {
    expect(RETRY_COOLDOWN_MS).toBe(45_000);
    for (const kind of ["unavailable", "rate-limit"] as const) {
      const session = new Map<string, SessionEntry>([["k", { outcome: { kind }, at: 1000 }]]);
      expect(shouldLookup("k", session, 1000)).toBe(false);
      expect(shouldLookup("k", session, 1000 + 44_999)).toBe(false);
      expect(shouldLookup("k", session, 1000 + 45_000)).toBe(true);
      // Another address is not held back by this one.
      expect(shouldLookup("other", session, 1000)).toBe(true);
    }
  });

  it("gives the browser's own request 6 seconds", () => {
    expect(CLIENT_TIMEOUT_MS).toBe(6000);
  });

  it("fills an empty field and a field it filled itself, never what the customer typed", () => {
    const found = { street: "Dam", city: "Amsterdam" };
    const first = fillFromFound({ street: "", city: "  " }, { street: null, city: null }, found);
    expect(first.patch).toEqual({ street: "Dam", city: "Amsterdam" });
    // The customer moves on to another number: the old fill may be replaced.
    const again = fillFromFound({ street: "Dam", city: "Amsterdam" }, first.lastFilled, { street: "Damrak", city: "Amsterdam" });
    expect(again.patch).toEqual({ street: "Damrak" });
    // The customer edited the street: it stays theirs.
    const typed = fillFromFound({ street: "Mijn straat", city: "Amsterdam" }, again.lastFilled, { street: "Kalverstraat", city: "Utrecht" });
    expect(typed.patch).toEqual({ city: "Utrecht" });
    // Typed before anything was filled: also theirs.
    expect(fillFromFound({ street: "Eigen", city: "Eigen" }, { street: null, city: null }, found).patch).toEqual({});
  });

  it("says nothing when nothing changed", () => {
    expect(statusAfter({ kind: "found", street: "Dam", city: "Amsterdam" }, {})).toBe("idle");
    expect(statusAfter({ kind: "found", street: "Dam", city: "Amsterdam" }, { street: "Dam" })).toBe("found");
    expect(statusAfter({ kind: "not-found" }, {})).toBe("not-found");
    expect(statusAfter({ kind: "ambiguous" }, {})).toBe("ambiguous");
    expect(statusAfter({ kind: "unavailable" }, {})).toBe("unavailable");
    expect(statusAfter({ kind: "rate-limit" }, {})).toBe("rate-limit");
  });

  it("has a neutral text for every state, with an invitation to fill in by hand", () => {
    expect(noteKey("idle")).toBeNull();
    expect(noteKey("loading")).toBe("loading");
    expect(noteKey("found")).toBe("found");
    expect(noteKey("not-found")).toBe("notFound");
    expect(noteKey("ambiguous")).toBe("ambiguous");
    expect(noteKey("unavailable")).toBe("unavailable");
    expect(noteKey("rate-limit")).toBe("unavailable");
  });

  it("reads our own route's answer defensively", () => {
    expect(outcomeFromApi(200, { kind: "found", street: "Dam", city: "Amsterdam" })).toEqual({ kind: "found", street: "Dam", city: "Amsterdam" });
    expect(outcomeFromApi(200, { kind: "found", street: 3, city: "x" })).toEqual({ kind: "unavailable" });
    expect(outcomeFromApi(200, { kind: "not-found" })).toEqual({ kind: "not-found" });
    expect(outcomeFromApi(200, { kind: "ambiguous" })).toEqual({ kind: "ambiguous" });
    expect(outcomeFromApi(429, { kind: "rate-limit" })).toEqual({ kind: "rate-limit" });
    expect(outcomeFromApi(429, {})).toEqual({ kind: "rate-limit" });
    expect(outcomeFromApi(503, { kind: "unavailable" })).toEqual({ kind: "unavailable" });
    expect(outcomeFromApi(200, "nonsense")).toEqual({ kind: "unavailable" });
    expect(outcomeFromApi(500, null)).toEqual({ kind: "unavailable" });
  });
});
