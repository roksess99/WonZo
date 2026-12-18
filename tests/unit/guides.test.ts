// Buying guides (src/lib/guides, D-38): which products a section shows, the
// public addresses in both languages, and markup without ratings.

import { describe, expect, it } from "vitest";
import type { Product } from "@/lib/catalog/types";
import { dimensionsOf, findGuideBySlug, guideForSubcategory, guidePath, guides, guidesForCategory, guideSections, itemListJsonLd, MIN_SECTION_PRODUCTS, type Guide } from "@/lib/guides";
import { localizePath, resolvePublicPath } from "@/lib/i18n/paths";
import { getMessages } from "@/lib/i18n/messages";
import { money } from "@/lib/money";
import { llmsText } from "@/lib/llms";
import { sitemapEntries } from "@/lib/sitemap";
import { articleJsonLd, organizationJsonLd } from "@/lib/structured-data";

function product(id: string, subcategoryKey = "opslag", specs: Product["specs"] = []): Product {
  return {
    id, source: "bigbuy", slug: `p-${id}`, name: `P ${id}`, brand: null, sku: `S${id}`, ean: null, price: money(1000), promotion: null,
    vatRateBasisPoints: 2100, availability: "in_stock", stock: 5, offerId: `${id}-1`,
    delivery: { minWorkingDays: 3, maxWorkingDays: 6, shipsFrom: "ES" }, shippingAlone: money(858), imageUrls: [],
    categoryKey: "wonen", subcategoryKey, specs, description: [], safety: { manufacturer: null, warnings: [] }, addedAt: "2026-01-01",
  };
}

const guide: Guide = {
  key: "storage", slug: { nl: "x", en: "y" }, categoryKey: "wonen", subcategoryKey: "opslag", updated: "2026-12-08",
  sections: [
    { key: "wardrobe", productIds: ["3", "1", "2"] },
    { key: "kitchen", productIds: ["4", "9"] },
    { key: "baskets", productIds: ["5", "6"] },
  ],
};

describe("guide sections", () => {
  const sections = guideSections(guide, [product("1"), product("2"), product("3"), product("4"), product("5"), product("6", "decoratie")]);

  it("keep the editor's order and only products in the catalogue", () => {
    expect(sections[0]!.products.map((p) => p.id)).toEqual(["3", "1", "2"]);
    expect(sections[0]!.compared).toBe(true);
  });

  it(`compare nothing with fewer than ${MIN_SECTION_PRODUCTS} products left`, () => {
    expect(sections[1]!.products.map((p) => p.id)).toEqual(["4"]);
    expect(sections[1]!.compared).toBe(false);
  });

  it("ignore a product outside the guide's subcategory", () => {
    expect(sections[2]!.products.map((p) => p.id)).toEqual(["5"]);
  });

  it("with the mock catalogue (no token) every section is simply empty", () => {
    expect(guideSections(guides[0]!, []).every((s) => !s.compared && s.products.length === 0)).toBe(true);
  });
});

describe("guide addresses", () => {
  const g = guides[0]!;

  it("have their words in the language of the page", () => {
    expect(localizePath("nl", `/gids/${g.slug.nl}`)).toBe("/gids/opbergen-en-organiseren");
    expect(localizePath("en", `/gids/${g.slug.en}`)).toBe("/en/guide/storage-and-organising");
  });

  it("map onto the internal route, and the Dutch word under /en redirects", () => {
    expect(resolvePublicPath("/en/guide/storage-and-organising")).toEqual({ kind: "rewrite", locale: "en", internalPath: "/en/gids/storage-and-organising" });
    expect(resolvePublicPath("/en/gids/storage-and-organising")).toEqual({ kind: "redirect", to: "/en/guide/storage-and-organising" });
  });

  it("are found by slug in their own language only", () => {
    expect(findGuideBySlug("nl", g.slug.nl)).toBe(g);
    expect(findGuideBySlug("nl", g.slug.en)).toBeUndefined();
    expect(guideForSubcategory("opslag")).toBe(g);
    expect(guideForSubcategory("meubels")).toBeUndefined();
    expect(guidesForCategory("wonen")).toEqual([g]);
    expect(guidesForCategory("tuin")).toEqual([]);
    expect(guidePath(g, "en")).toBe("/gids/storage-and-organising");
  });

  it("are in llms.txt in both languages", () => {
    const text = llmsText(new URL("https://wonzo.nl"), { nl: getMessages("nl"), en: getMessages("en") });
    expect(text).toContain("](https://wonzo.nl/gids/opbergen-en-organiseren)");
    expect(text).toContain("](https://wonzo.nl/en/guide/storage-and-organising)");
  });

  it("are in the sitemap with both languages, also without a catalogue", () => {
    const e = sitemapEntries(new URL("https://wonzo.nl"), {}).find((x) => x.url === "https://wonzo.nl/gids/opbergen-en-organiseren");
    expect(e?.alternates?.languages).toMatchObject({ en: "https://wonzo.nl/en/guide/storage-and-organising", "x-default": "https://wonzo.nl/gids/opbergen-en-organiseren" });
  });

  it("have a text for every section in both languages", () => {
    for (const l of ["nl", "en"] as const) {
      const texts = getMessages(l).guides[g.key];
      for (const s of g.sections) expect(texts.sections[s.key].title).toBeTruthy();
      // Title tag gets " | WonZo" (8) appended; keep it within ~60.
      expect(texts.metaTitle.length).toBeLessThanOrEqual(52);
      expect(texts.metaDescription.length).toBeLessThanOrEqual(155);
    }
  });
});

describe("guide markup", () => {
  it("lists the products with absolute urls and no rating (D-12)", () => {
    const data = itemListJsonLd("Kast", [{ name: "A", href: "/product/a-1" }], new URL("https://wonzo.nl"));
    expect(data.itemListElement).toEqual([{ "@type": "ListItem", position: 1, name: "A", url: "https://wonzo.nl/product/a-1" }]);
    expect(JSON.stringify(data)).not.toMatch(/rating/i);
  });

  it("describes the guide as an Article by the shop, with the dates the page shows and no rating (WZ-5 S-2)", () => {
    const base = new URL("https://wonzo.nl");
    const g = guides[0]!;
    const data = articleJsonLd({ headline: "Opbergen", description: "Kies.", url: "https://wonzo.nl/gids/x", inLanguage: "nl-NL", published: g.published ?? g.updated, modified: g.updated }, base);
    expect(data).toMatchObject({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: "Opbergen",
      datePublished: "2026-12-08",
      dateModified: "2026-12-08",
      inLanguage: "nl-NL",
      mainEntityOfPage: "https://wonzo.nl/gids/x",
      author: { "@id": "https://wonzo.nl/#organization" },
      publisher: { "@id": "https://wonzo.nl/#organization" },
    });
    expect(JSON.stringify(data)).not.toMatch(/rating|review/i);
  });

  it("names author and publisher inline as the organisation, from the same source as organizationJsonLd (WZ-5 S-2a)", () => {
    const base = new URL("https://wonzo.nl");
    const org = organizationJsonLd(base);
    const data = articleJsonLd({ headline: "H", description: "D", url: "https://wonzo.nl/gids/x", inLanguage: "nl-NL", published: "2026-12-08", modified: "2026-12-08" }, base);
    for (const who of [data.author, data.publisher]) {
      expect(who).toEqual({ "@type": "Organization", "@id": org["@id"], name: org.name, url: org.url });
    }
  });

  it("the guide's published date is set, and never after the visible update date", () => {
    for (const g of guides) {
      expect(g.published, g.key).toBe("2026-12-08");
      expect(g.published! <= g.updated).toBe(true);
    }
  });

  it("shows the supplier's dimensions, or nothing", () => {
    expect(dimensionsOf(product("1", "opslag", [{ label: "dimensions", value: "5 × 24 × 11 cm" }]))).toBe("5 × 24 × 11 cm");
    expect(dimensionsOf(product("1"))).toBeNull();
  });
});
