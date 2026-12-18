// POST /api/address (D-41, WZ-6) without a database or network: the rate limit
// and the database flag are mocked, the service is a stub that fails on any
// other host. Autorisation here is: our own Origin, and a limit per visitor and
// for the whole shop (docs/TESTEN.md).

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as route from "@/app/api/address/route";
import { addressCache } from "@/lib/address/service";
import { DAM_ROW, stubFetch, type Canned } from "./address-stub";

const state = vi.hoisted(() => ({ hasDatabase: true, allow: vi.fn<(bucket: string, max: number, windowMs: number) => Promise<boolean>>() }));
vi.mock("@/lib/db", () => ({
  get hasDatabase() {
    return state.hasDatabase;
  },
}));
vi.mock("@/lib/db/rate-limit", () => ({ allowHit: (bucket: string, max: number, windowMs: number) => state.allow(bucket, max, windowMs) }));

const POST = route.POST;
const DAM_PATH = "/api/postcode/1012JS/1";

const post = (body: unknown, headers: Record<string, string> = {}, raw?: string) =>
  new Request("http://localhost:3000/api/address", {
    method: "POST",
    body: raw ?? JSON.stringify(body),
    headers: { "content-type": "application/json", origin: "http://localhost:3000", "x-forwarded-for": "203.0.113.7", cookie: "secret=1", ...headers },
  });
const dam = () => post({ postcode: "1012 JS", houseNumber: "1" });

let stub: ReturnType<typeof stubFetch>;
function serve(canned: Record<string, Canned>) {
  stub = stubFetch(canned);
  vi.stubGlobal("fetch", stub.fn);
}

beforeEach(() => {
  state.hasDatabase = true;
  state.allow.mockReset();
  state.allow.mockResolvedValue(true);
  addressCache.clear();
  serve({ [DAM_PATH]: { status: 200, body: [DAM_ROW] } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("shape of the route", () => {
  it("only answers POST (a GET would put the address in a URL)", () => {
    expect(Object.keys(route)).not.toContain("GET");
  });
});

describe("what the route refuses before anything happens", () => {
  it("another Origin, or none: 403, no limit counted, no call", async () => {
    expect((await POST(post({ postcode: "1012 JS", houseNumber: "1" }, { origin: "https://evil.example" }))).status).toBe(403);
    const noOrigin = new Request("http://localhost:3000/api/address", { method: "POST", body: "{}", headers: { "content-type": "application/json" } });
    expect((await POST(noOrigin)).status).toBe(403);
    expect(state.allow).not.toHaveBeenCalled();
    expect(stub.calls).toHaveLength(0);
  });

  it("without a database: unavailable, and the service is not asked", async () => {
    state.hasDatabase = false;
    const res = await POST(dam());
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ kind: "unavailable" });
    expect(stub.calls).toHaveLength(0);
  });

  it("a wrong content type, broken JSON or a body that does not fit", async () => {
    expect((await POST(post({}, { "content-type": "text/plain" }))).status).toBe(415);
    expect((await POST(post(null, {}, "{nope"))).status).toBe(400);
    expect((await POST(post({ postcode: "1012", houseNumber: "1" }))).status).toBe(400);
    expect((await POST(post({ postcode: "1012 JS", houseNumber: "../x" }))).status).toBe(400);
    expect((await POST(post({ postcode: "1012 JS" }))).status).toBe(400);
    expect((await POST(post({ postcode: 1012, houseNumber: 1 }))).status).toBe(400);
    expect((await POST(post(["1012 JS", "1"]))).status).toBe(400);
    expect((await POST(post(null, {}, "x".repeat(5000)))).status).toBe(413);
    expect(stub.calls).toHaveLength(0);
    expect(state.allow).not.toHaveBeenCalled();
  });
});

describe("answers", () => {
  it("found: street and city only, never stored by the browser", async () => {
    const res = await POST(dam());
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ kind: "found", street: "Dam", city: "Amsterdam" });
    expect(stub.calls).toHaveLength(1);
    expect(stub.calls[0]!.url).toBe("https://gratis-postcodedata.nl/api/postcode/1012JS/1");
  });

  it("sends the service nothing about the customer", async () => {
    await POST(dam());
    const headers = JSON.stringify(stub.calls[0]!.init?.headers ?? {}).toLowerCase();
    for (const leak of ["203.0.113.7", "secret", "cookie", "x-forwarded", "origin", "localhost"]) expect(headers).not.toContain(leak);
    expect(stub.calls[0]!.init?.body).toBeUndefined();
  });

  it("not found (404) and ambiguous are answers, not errors", async () => {
    serve({ "/api/postcode/1012JS/1": { status: 404 } });
    const nf = await POST(dam());
    expect(nf.status).toBe(200);
    expect(await nf.json()).toEqual({ kind: "not-found" });

    addressCache.clear();
    serve({ "/api/postcode/1012JS/1": { status: 200, body: [DAM_ROW, { ...DAM_ROW, straat: "Damrak" }] } });
    expect(await (await POST(dam())).json()).toEqual({ kind: "ambiguous" });
  });

  it("a result outside the Netherlands is not an address for us", async () => {
    serve({ "/api/postcode/1012JS/1": { status: 200, body: [{ ...DAM_ROW, country: "be" }] } });
    expect(await (await POST(dam())).json()).toEqual({ kind: "not-found" });
  });

  it.each([
    ["400 from the service", { status: 400 } as Canned],
    ["429 from the service", { status: 429 } as Canned],
    ["503 from the service", { status: 503 } as Canned],
    ["a timeout", "timeout" as Canned],
    ["a network error", "network" as Canned],
    ["a body that is not JSON", { status: 200, raw: "<html>" } as Canned],
  ])("%s: unavailable (503), and not remembered", async (_name, canned) => {
    serve({ [DAM_PATH]: canned });
    const res = await POST(dam());
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ kind: "unavailable" });
    await POST(dam());
    expect(stub.calls).toHaveLength(2); // an outage is never cached
  });
});

describe("the cache", () => {
  it("answers a repeated address, however typed, without asking again", async () => {
    await POST(dam());
    const again = await POST(post({ postcode: " 1012js ", houseNumber: "1" }));
    expect(await again.json()).toEqual({ kind: "found", street: "Dam", city: "Amsterdam" });
    expect(stub.calls).toHaveLength(1);
  });

  it("an addition does not make a new request: the digits are the key", async () => {
    await POST(dam());
    await POST(post({ postcode: "1012 JS", houseNumber: "1a" }));
    await POST(post({ postcode: "1012 JS", houseNumber: "1 bis" }));
    expect(stub.calls).toHaveLength(1);
  });

  it("also remembers 'not found'", async () => {
    serve({ [DAM_PATH]: { status: 404 } });
    await POST(dam());
    await POST(dam());
    expect(stub.calls).toHaveLength(1);
  });

  it("a cached answer uses none of the shop-wide allowance", async () => {
    await POST(dam());
    await POST(dam());
    expect(state.allow.mock.calls.filter(([bucket]) => bucket === "address:global")).toHaveLength(1);
  });
});

describe("limits", () => {
  it("counts per visitor (30 per 10 minutes) and for the shop (20 per 30 s, so any 60 s stays at most 60, the limit of the service)", async () => {
    await POST(dam());
    const calls = state.allow.mock.calls;
    const visitor = calls.find(([bucket]) => bucket.startsWith("address:visitor:"))!;
    expect(visitor[1]).toBe(30);
    expect(visitor[2]).toBe(10 * 60_000);
    expect(visitor[0]).not.toContain("203.0.113.7");
    expect(calls.find(([bucket]) => bucket === "address:global")).toEqual(["address:global", 20, 30_000]);
  });

  it("a visitor over the limit gets 429 and the service is not touched", async () => {
    state.allow.mockImplementation(async (bucket) => !bucket.startsWith("address:visitor:"));
    const res = await POST(dam());
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ kind: "rate-limit" });
    expect(stub.calls).toHaveLength(0);
  });

  it("the shop over its limit: 429, the service is not touched, and the next day is another matter", async () => {
    state.allow.mockImplementation(async (bucket) => bucket !== "address:global");
    const res = await POST(dam());
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ kind: "rate-limit" });
    expect(stub.calls).toHaveLength(0);
  });

  it("an address already known is still answered when the shop's allowance is gone", async () => {
    await POST(dam());
    state.allow.mockImplementation(async (bucket) => bucket !== "address:global");
    const res = await POST(dam());
    expect(res.status).toBe(200);
  });
});

describe("when the limit or the database fails", () => {
  it.each([
    ["the visitor limit", (bucket: string) => bucket.startsWith("address:visitor:")],
    ["the shop limit", (bucket: string) => bucket === "address:global"],
  ])("%s throwing gives 503 unavailable, no call, and a log without personal data", async (_name, breaks) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    state.allow.mockImplementation(async (bucket) => {
      if (breaks(bucket)) throw new Error("connect ECONNREFUSED 3011AD 77 203.0.113.7");
      return true;
    });
    const res = await POST(post({ postcode: "3011 AD", houseNumber: "77" }));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ kind: "unavailable" });
    expect(stub.calls).toHaveLength(0);
    const logged = JSON.stringify(warn.mock.calls).toLowerCase();
    expect(logged).toContain("address");
    for (const secret of ["3011", "77", "203.0.113.7", "econnrefused"]) expect(logged).not.toContain(secret);
  });
});

describe("logging", () => {
  it("logs a class and a status, never the postcode or house number", async () => {
    const spies = [vi.spyOn(console, "warn").mockImplementation(() => {}), vi.spyOn(console, "error").mockImplementation(() => {}), vi.spyOn(console, "log").mockImplementation(() => {}), vi.spyOn(console, "info").mockImplementation(() => {})];
    serve({ "/api/postcode/3011AD/77": { status: 503 } });
    await POST(post({ postcode: "3011 AD", houseNumber: "77" }));
    serve({ "/api/postcode/3011AD/78": "timeout" });
    await POST(post({ postcode: "3011 AD", houseNumber: "78" }));
    const logged = JSON.stringify(spies.flatMap((s) => s.mock.calls)).toLowerCase();
    expect(logged).toContain("503");
    expect(logged).toContain("timeout");
    for (const secret of ["3011", "77", "78", "203.0.113.7"]) expect(logged).not.toContain(secret);
  });
});
