// Technical audit 2026-12-08: CSP with a nonce, short slugs, lastmod in the
// sitemap, IndexNow. Pure parts only; the cron route and the query run in
// the browser check and the database tests.

import { describe, expect, it } from "vitest";
import type { Product } from "@/lib/catalog/types";
import { contentSecurityPolicy, CSP_HEADER, newNonce } from "@/lib/csp";
import { changedProductUrls, INDEXNOW_ENDPOINT, parseIndexNowKey, submitToIndexNow } from "@/lib/indexnow";
import { money } from "@/lib/money";
import { sitemapEntries } from "@/lib/sitemap";
import { SLUG_MAX, slugify } from "@/lib/text";

const base = new URL("https://wonzo.nl");

function product(id: string, slug: string): Product {
  return {
    id, source: "bigbuy", slug, name: slug, brand: null, sku: `S${id}`, ean: null, price: money(1000), promotion: null,
    vatRateBasisPoints: 2100, availability: "in_stock", stock: 5, offerId: `${id}-1`,
    delivery: { minWorkingDays: 3, maxWorkingDays: 6, shipsFrom: "ES" }, shippingAlone: money(858), imageUrls: [],
    categoryKey: "wonen", subcategoryKey: "opslag", specs: [], description: [], safety: { manufacturer: null, warnings: [] }, addedAt: "2026-01-01",
  };
}

describe("content security policy", () => {
  it("is report-only for now (measure, then enforce)", () => {
    expect(CSP_HEADER).toBe("Content-Security-Policy-Report-Only");
  });

  it("allows scripts only with the nonce, no plugins, forms only to us and Mollie", () => {
    const p = contentSecurityPolicy("abc");
    expect(p).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(p).not.toContain("unsafe-eval");
    expect(p).toContain("object-src 'none'");
    expect(p).toContain("base-uri 'self'");
    expect(p).toContain("form-action 'self' https://www.mollie.com");
    expect(p).toContain("frame-ancestors 'none'");
    expect(contentSecurityPolicy("abc", true)).toContain("'unsafe-eval'");
  });

  it("makes a new, unguessable nonce each time", () => {
    const a = newNonce();
    expect(a).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(newNonce()).not.toBe(a);
  });
});

describe("slugs", () => {
  it("leave short names alone", () => {
    expect(slugify("Kruidenrek Bamboe (3 Stuks)")).toBe("kruidenrek-bamboe-3-stuks");
  });

  it(`cut long names after the last whole word within ${SLUG_MAX}`, () => {
    const s = slugify("Pack Inklapbaar verticaal kledingdroogrek op wielen en kledingvouwer InnovaGoods");
    expect(s.length).toBeLessThanOrEqual(SLUG_MAX);
    expect(s).toBe("pack-inklapbaar-verticaal-kledingdroogrek-op-wielen-en");
    // The longest English product URL stays within 100 characters.
    expect(`https://wonzo.nl/en/product/${s}-12345678`.length).toBeLessThanOrEqual(100);
  });

  it("cut inside a single word longer than the limit rather than give nothing", () => {
    expect(slugify("a".repeat(80))).toBe("a".repeat(SLUG_MAX));
  });
});

describe("sitemap lastmod", () => {
  const at = new Date("2026-12-01T10:00:00Z");
  const entries = sitemapEntries(base, { nl: [product("1", "mand-1"), product("2", "kist-2")], en: [product("1", "basket-1")] }, new Map([["1", at]]));
  const find = (url: string) => entries.find((e) => e.url === url);

  it("gives a product its date in both languages", () => {
    expect(find("https://wonzo.nl/product/mand-1")?.lastModified).toEqual(at);
    expect(find("https://wonzo.nl/en/product/basket-1")?.lastModified).toEqual(at);
  });

  it("gives no date where none is known", () => {
    expect(find("https://wonzo.nl/product/kist-2")?.lastModified).toBeUndefined();
    expect(find("https://wonzo.nl/contact")?.lastModified).toBeUndefined();
  });

  it("dates the legal pages and the guide with their own date", () => {
    expect(find("https://wonzo.nl/privacy")?.lastModified).toBeInstanceOf(Date);
    expect(find("https://wonzo.nl/gids/opbergen-en-organiseren")?.lastModified).toEqual(new Date("2026-12-08T12:00:00Z"));
  });
});

describe("IndexNow", () => {
  it("accepts only a key IndexNow accepts, and is off without one", () => {
    expect(parseIndexNowKey("")).toBeNull();
    expect(parseIndexNowKey(undefined)).toBeNull();
    expect(parseIndexNowKey("abc-1234-def")).toBe("abc-1234-def");
    expect(() => parseIndexNowKey("short")).toThrow(/INDEXNOW_KEY/);
    expect(() => parseIndexNowKey("has space 1234")).toThrow(/INDEXNOW_KEY/);
  });

  it("sends the pages that changed in the window, in both languages, once", () => {
    const window = { from: new Date("2026-12-07T00:00:00Z"), to: new Date("2026-12-08T00:00:00Z") };
    const lastModified = new Map([
      ["1", new Date("2026-12-07T05:00:00Z")], // in the window
      ["2", new Date("2026-12-06T05:00:00Z")], // before: sent last round
      ["3", new Date("2026-12-08T00:00:00Z")], // the end itself counts
    ]);
    const urls = changedProductUrls({ nl: [product("1", "mand-1"), product("2", "kist-2"), product("3", "rek-3")], en: [product("1", "basket-1")] }, lastModified, window, base);
    expect(urls).toEqual(["https://wonzo.nl/product/mand-1", "https://wonzo.nl/product/rek-3", "https://wonzo.nl/en/product/basket-1"]);
    expect(changedProductUrls({ nl: [product("1", "mand-1")] }, lastModified, { from: null, to: window.to }, base)).toEqual([]);
  });

  it("posts host, key, key location and only our own URLs", async () => {
    const calls: { url: string; body: unknown }[] = [];
    const fetcher = (async (url: string, init: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init.body)) });
      return new Response(null, { status: 202 });
    }) as unknown as typeof fetch;
    const r = await submitToIndexNow(["https://wonzo.nl/product/a-1", "https://wonzo.nl/product/a-1", "https://evil.example/x"], { key: "abcd1234", base, fetcher });
    expect(r).toEqual({ status: "sent", urls: 1, httpStatus: [202] });
    expect(calls).toEqual([{ url: INDEXNOW_ENDPOINT, body: { host: "wonzo.nl", key: "abcd1234", keyLocation: "https://wonzo.nl/indexnow.txt", urlList: ["https://wonzo.nl/product/a-1"] } }]);
  });

  it("sends nothing without a key, and reports a network failure instead of throwing", async () => {
    expect(await submitToIndexNow(["https://wonzo.nl/x"], { key: null, base })).toEqual({ status: "off" });
    const failing = (async () => { throw new TypeError("fetch failed"); }) as unknown as typeof fetch;
    expect(await submitToIndexNow(["https://wonzo.nl/x"], { key: "abcd1234", base, fetcher: failing })).toEqual({ status: "failed", urls: 1, error: "TypeError" });
  });
});
