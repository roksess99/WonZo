// WZ-2: SEO, AEO and GEO. Pure functions only: no network, no database, the
// mock catalogue where products are needed. Amounts come from the shop's own
// rules (shippingPolicy, WITHDRAWAL_DAYS); a test that retyped "5,95" would
// pass when the rule changed and the text did not.

import { describe, expect, it } from "vitest";
import { assortment } from "@/lib/catalog/assortment";
import { categoryMetaDescription, categoryPageCount, META_DESCRIPTION_MAX, META_DESCRIPTION_MIN } from "@/lib/catalog/category-meta";
import { getCatalog } from "@/lib/catalog/provider";
import { applyQuery, hasListingFilters, PAGE_SIZE, pageWindow, paginate, parseListingQuery } from "@/lib/catalog/query";
import { company } from "@/lib/company";
import { companyDefinition, companyFacts } from "@/lib/company-facts";
import { locales } from "@/lib/i18n/config";
import { getMessages, t } from "@/lib/i18n/messages";
import { formatMoneyShort } from "@/lib/money";
import { shippingPolicy } from "@/lib/pricing/shipping";
import { WITHDRAWAL_DAYS } from "@/lib/returns/amount";
import { listingMetadata, pageMetadata, pagePath } from "@/lib/seo";
import { llmsText } from "@/lib/llms";
import { sitemapEntries, SITEMAP_PAGES } from "@/lib/sitemap";
import { jsonLd, organizationJsonLd, productJsonLd } from "@/lib/structured-data";

const base = new URL("https://wonzo.nl");
const messages = { nl: getMessages("nl"), en: getMessages("en") };
// The mock catalogue: deterministic, no database, no network.
const mockCatalog = await getCatalog("nl");
const mockCatalogEn = await getCatalog("en");

describe("S-01: the 404 has its own title and description", () => {
  it("differ from the home page's, in both languages", () => {
    for (const l of locales) {
      const m = getMessages(l);
      expect(m.notFound.metaTitle).toBeTruthy();
      expect(m.notFound.metaTitle).not.toBe(m.meta.homeTitle);
      expect(m.notFound.metaDescription).not.toBe(m.meta.description);
    }
  });
});

describe("S-03: meta descriptions of categories and subcategories", () => {
  const pages = assortment.flatMap((c) => [{ c, s: undefined }, ...c.subcategories.map((s) => ({ c, s }))]);

  it.each(locales)("every page has 120–155 characters, in %s", (locale) => {
    const m = getMessages(locale);
    for (const { c, s } of pages) {
      const d = categoryMetaDescription(m, locale, c, s);
      expect(d.length, `${locale} ${c.key}/${s?.key ?? ""}: ${d}`).toBeGreaterThanOrEqual(META_DESCRIPTION_MIN);
      expect(d.length, `${locale} ${c.key}/${s?.key ?? ""}: ${d}`).toBeLessThanOrEqual(META_DESCRIPTION_MAX);
    }
  });

  it.each(locales)("is unique per page and never the intro, in %s", (locale) => {
    const m = getMessages(locale);
    const all = pages.map(({ c, s }) => categoryMetaDescription(m, locale, c, s));
    expect(new Set(all).size).toBe(all.length);
    for (const { c, s } of pages) {
      const intro = s ? m.subcategoryIntros[s.key as keyof typeof m.subcategoryIntros] : m.categories[c.key as keyof typeof m.categories].intro;
      expect(categoryMetaDescription(m, locale, c, s)).not.toBe(intro);
    }
  });

  it("names the withdrawal days from the shop's own rule, and promises no free shipping (large items never ship free, D-13)", () => {
    const d = categoryMetaDescription(messages.nl, "nl", assortment[0]!);
    expect(d).toContain(`${WITHDRAWAL_DAYS} dagen`);
    expect(messages.nl.categories.wonen.metaDescription).not.toMatch(/\d/);
    for (const locale of locales) {
      for (const c of assortment) {
        for (const s of [undefined, ...c.subcategories]) {
          const text = categoryMetaDescription(getMessages(locale), locale, c, s);
          expect(text, `${locale} ${c.key}/${s?.key ?? ""}`).not.toMatch(/gratis|free/i);
          expect(text).not.toContain(formatMoneyShort(shippingPolicy.fee));
        }
      }
    }
  });
});

describe("S-05 and S-06: the company facts have one source", () => {
  const org = organizationJsonLd(base);

  it("the Organization carries the return window, a contact point and the shared definition", () => {
    expect(org.hasMerchantReturnPolicy.merchantReturnDays).toBe(WITHDRAWAL_DAYS);
    expect(org.contactPoint).toMatchObject({ "@type": "ContactPoint", contactType: "customer service", email: company.email, availableLanguage: ["nl", "en"] });
    expect(org.description).toBe(companyDefinition("nl"));
  });

  it("has no sameAs and no telephone: the owner has none to give", () => {
    expect(org).not.toHaveProperty("sameAs");
    expect(JSON.stringify(org)).not.toMatch(/telephone/);
    expect("phone" in company || "telephone" in company).toBe(false);
  });

  it("the product offer uses the same return policy as the shop", () => {
    const p = mockCatalog[0]!;
    const offers = productJsonLd(p, "https://wonzo.nl/product/x", base).offers;
    expect(offers.hasMerchantReturnPolicy).toEqual(org.hasMerchantReturnPolicy);
  });

  it("llms.txt, the markup and the page text state the same amounts", () => {
    const facts = companyFacts("nl");
    const llms = llmsText(base, messages);
    const page = [companyDefinition("nl"), t(messages.nl.howItWorks.shippingText, facts), t(messages.nl.howItWorks.returnsText, facts)].join(" ");
    const markup = jsonLd(org);
    for (const amount of [String(facts.fee), String(facts.freeFrom)]) {
      expect(llms, amount).toContain(amount);
      expect(page, amount).toContain(amount);
    }
    for (const text of [llms, page, markup]) expect(text).toContain(`${WITHDRAWAL_DAYS}`);
    expect(markup).toContain(`"merchantReturnDays":${WITHDRAWAL_DAYS}`);
  });

  it("the definition names the company, the legal form, the city and the KvK number", () => {
    const d = companyDefinition("nl");
    for (const part of [company.legalName, "eenmanszaak", "Arnhem", company.kvk]) expect(d).toContain(part);
    expect(companyDefinition("en")).toContain("sole proprietorship");
  });
});

describe("S-07: llms.txt maps the whole assortment and the questions", () => {
  const llms = llmsText(base, messages);

  it("lists every category and subcategory in both languages", () => {
    for (const c of assortment) {
      expect(llms).toContain(`(https://wonzo.nl/${c.slug.nl})`);
      expect(llms).toContain(`(https://wonzo.nl/en/${c.slug.en})`);
      for (const s of c.subcategories) {
        expect(llms).toContain(`(https://wonzo.nl/${c.slug.nl}/${s.slug.nl})`);
        expect(llms).toContain(`(https://wonzo.nl/en/${c.slug.en}/${s.slug.en})`);
      }
    }
  });

  it("every URL in it is a page the sitemap lists", () => {
    const sitemap = new Set(sitemapEntries(base, {}).map((e) => e.url));
    const urls = [...llms.matchAll(/\((https:\/\/wonzo\.nl[^)]*)\)/g)].map((x) => x[1]!);
    expect(urls.length).toBeGreaterThan(20);
    for (const u of urls) expect(sitemap.has(u) || u === "https://wonzo.nl/sitemap.xml", u).toBe(true);
  });

  it("has a block of questions with the answers of the page, and stays small", () => {
    expect(llms).toContain(messages.nl.llms.questions);
    expect(llms).toContain(messages.nl.howItWorks.shippingTitle);
    expect(Buffer.byteLength(llms)).toBeLessThan(8000);
  });
});

describe("S-09: question headings", () => {
  it.each(locales)("the headings of /zo-werkt-wonzo and /retour are questions, in %s", (locale) => {
    const m = getMessages(locale);
    const h = m.howItWorks;
    for (const title of [h.aboutTitle, h.sourceTitle, h.deliveryTitle, h.shippingTitle, h.stockTitle, h.returnsTitle, m.returns.howTitle, m.returns.addressTitle]) {
      expect(title.endsWith("?"), title).toBe(true);
    }
  });
});

describe("S-11: pages that must not be found carry no canonical and no hreflang", () => {
  it("noindex gives title, description and robots only", () => {
    const md = pageMetadata("nl", { nl: "/zoeken", en: "/en/search" }, "Zoeken", "Zoek.", undefined, { noindex: true });
    expect(md.robots).toEqual({ index: false });
    expect(md.alternates).toBeUndefined();
    expect(md.openGraph).toBeUndefined();
    expect(md.title).toBe("Zoeken");
  });

  it("an indexable page keeps both", () => {
    const md = pageMetadata("nl", { nl: "/retour", en: "/en/return" }, "Retour", "Retour.");
    expect(md.alternates?.canonical).toBe("/retour");
    expect(md.alternates?.languages).toMatchObject({ en: "/en/return" });
  });
});

describe("S-12: the sitemap", () => {
  const entries = sitemapEntries(base, { nl: mockCatalog, en: mockCatalogEn }, new Map([[mockCatalog[0]!.id, new Date("2026-12-01T00:00:00Z")]]));
  const urls = entries.map((e) => new URL(e.url).pathname);

  it("lists no page that is noindex or personal", () => {
    for (const p of urls) expect(p, p).not.toMatch(/^\/(en\/)?(zoeken|search|winkelwagen|cart|afrekenen|checkout|bestelling|order|beoordelen|review)(\/|$)|^\/(beheer|api)(\/|$)/);
    for (const page of SITEMAP_PAGES) expect(page).not.toMatch(/zoeken|winkelwagen|afrekenen/);
  });

  it("lists only products that are for sale (D-02: a sold-out page stays reachable but is not offered)", () => {
    expect(mockCatalog.length).toBeGreaterThan(0);
    expect(mockCatalog.every((p) => p.availability === "in_stock")).toBe(true);
    const productUrls = entries.map((e) => e.url).filter((u) => u.includes("/product/"));
    expect(productUrls).toHaveLength(mockCatalog.length + mockCatalogEn.length);
  });

  it("every entry points back at itself in its language variants (reciprocal hreflang)", () => {
    for (const e of entries) {
      const langs = Object.values(e.alternates?.languages ?? {});
      if (langs.length) expect(langs, e.url).toContain(e.url);
    }
    const nl = entries.find((e) => e.url === "https://wonzo.nl/retour")!;
    const en = entries.find((e) => e.url === "https://wonzo.nl/en/return")!;
    expect(nl.alternates?.languages).toEqual(en.alternates?.languages);
  });

  it("has no paginated address and no lastmod in the future", () => {
    expect(entries.every((e) => !e.url.includes("pagina="))).toBe(true);
    for (const e of entries) if (e.lastModified) expect(new Date(e.lastModified).getTime()).toBeLessThanOrEqual(Date.now());
  });
});

describe("S-04 (D-40): pagination", () => {
  const list = Array.from({ length: 285 }, (_, i) => i);

  it("shows 48 per page and counts the pages", () => {
    expect(PAGE_SIZE).toBe(48);
    const p1 = paginate(list, 1);
    expect(p1.items).toHaveLength(48);
    expect(p1.pageCount).toBe(6); // ceil(285 / 48)
    expect(paginate(list, 6).items).toHaveLength(45); // 285 - 5 * 48
    expect(paginate(list, 6).outOfRange).toBe(false);
  });

  it("a page beyond the last is flagged, not clamped, and does not crash", () => {
    const p = paginate(list, 99);
    expect(p.outOfRange).toBe(true);
    expect(p.items).toEqual([]);
    expect(p.pageCount).toBe(6);
  });

  it("an empty list has one empty page and is not out of range", () => {
    expect(paginate([], 1)).toMatchObject({ pageCount: 1, items: [], outOfRange: false });
  });

  it("at most one page of products has no pagination (the mock has 9 on /wonen)", () => {
    expect(paginate(applyQuery(mockCatalog, {}), 1).pageCount).toBe(1);
  });

  it("the page numbers to link to: first, last, neighbours and gaps", () => {
    expect(pageWindow(1, 1)).toEqual([1]);
    expect(pageWindow(1, 3)).toEqual([1, 2, 3]);
    expect(pageWindow(1, 6)).toEqual([1, 2, "gap", 6]);
    expect(pageWindow(4, 9)).toEqual([1, "gap", 3, 4, 5, "gap", 9]);
    expect(pageWindow(6, 6)).toEqual([1, "gap", 5, 6]);
  });

  it("parses ?pagina= and ignores 0, negative, text and huge values", () => {
    const page = (v: string | string[] | undefined) => parseListingQuery({ pagina: v }).page;
    expect(page("2")).toBe(2);
    expect(page(["3", "4"])).toBe(3);
    for (const bad of ["0", "-1", "abc", "1.5", "", "99999999", "2e3", undefined]) expect(page(bad), String(bad)).toBeUndefined();
  });

  it("any page number, also wild, still paginates without throwing", () => {
    for (const n of [0, -5, 1.5, Number.NaN, 1e9]) expect(() => paginate(list, n)).not.toThrow();
    expect(paginate(list, -5).page).toBe(1);
  });
});

describe("S-04 (D-40): canonical and noindex of a listing", () => {
  const paths = { nl: "/wonen", en: "/en/home" };
  const label = (n: number) => `pagina ${n}`;
  const md = (query: Parameters<typeof listingMetadata>[4]) => listingMetadata("nl", paths, "Wonen", "Opbergers en meubels voor in huis.", query, label);

  it("page 1 is the path without a parameter", () => {
    expect(md({}).alternates?.canonical).toBe("/wonen");
    expect(md({ page: 1 }).alternates?.canonical).toBe("/wonen");
    expect(md({}).title).toBe("Wonen");
    expect(pagePath("/wonen", 1)).toBe("/wonen");
  });

  it("page N has its own canonical (not page 1), own language variants, and a title and description that say so", () => {
    const m = md({ page: 2 });
    expect(m.alternates?.canonical).toBe("/wonen?pagina=2");
    expect(m.alternates?.languages).toMatchObject({ nl: "/wonen?pagina=2", en: "/en/home?pagina=2" });
    expect(m.title).toBe("Wonen — pagina 2");
    expect(String(m.description)).toContain("pagina 2");
    expect(String(m.description).length).toBeLessThanOrEqual(META_DESCRIPTION_MAX);
    expect(m.robots).toBeUndefined();
  });

  it("a page beyond the last is noindex,follow with the canonical of page 1", () => {
    const m = listingMetadata("nl", paths, "Wonen", "Opbergers en meubels voor in huis.", { page: 999999 }, label, 6);
    expect(m.robots).toEqual({ index: false, follow: true });
    expect(m.alternates?.canonical).toBe("/wonen");
    // The last page itself and an unknown count stay indexable.
    expect(listingMetadata("nl", paths, "Wonen", "Opbergers.", { page: 6 }, label, 6).alternates?.canonical).toBe("/wonen?pagina=6");
    expect(listingMetadata("nl", paths, "Wonen", "Opbergers.", { page: 7 }, label, undefined).alternates?.canonical).toBe("/wonen?pagina=7");
  });

  it("counts the pages of a category only when a later page is asked for", () => {
    const wonen = assortment[0]!;
    expect(categoryPageCount(mockCatalog, wonen, undefined, {})).toBeUndefined();
    expect(categoryPageCount(null, wonen, undefined, { page: 2 })).toBeUndefined();
    expect(categoryPageCount(mockCatalog, wonen, undefined, { page: 999999 })).toBe(1);
  });

  it("a filtered or re-sorted variant is noindex,follow with the plain canonical", () => {
    for (const q of [{ page: 2, brands: ["x"] }, { minPrice: 5 }, { maxPrice: 50 }, { sort: "price-asc" as const }, { q: "stoel" }]) {
      const m = md(q);
      expect(m.robots, JSON.stringify(q)).toEqual({ index: false, follow: true });
      expect(m.alternates?.canonical).toBe("/wonen");
    }
    expect(hasListingFilters({ sort: "recommended" })).toBe(false);
    expect(hasListingFilters({ brands: [] })).toBe(false);
  });
});
