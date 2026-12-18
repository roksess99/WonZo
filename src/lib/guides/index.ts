// Buying guides (D-38): editorial pages that compare products of the shop's
// own assortment, never other shops (comparative advertising, BW 6:194a).
// Pure: the page hands in the catalogue. The text lives in messages/; prices,
// stock and dimensions always come from the catalogue of now, never from
// the text, so a guide cannot show a price the checkout will not charge.

import type { Product } from "@/lib/catalog/types";
import type { Locale } from "@/lib/i18n/config";

export type GuideSectionKey = "wardrobe" | "kitchen" | "baskets";

export type Guide = {
  /** Key of the texts in messages/*.json → guides.<key>. */
  key: "storage";
  slug: Record<Locale, string>;
  categoryKey: string;
  subcategoryKey: string;
  /** ISO date the guide first appeared (Article datePublished); missing: the update date. */
  published?: string;
  /** ISO date the text was last checked against the assortment; shown on the page. */
  updated: string;
  /**
   * Product ids per section, in the order the editor chose. Chosen from the
   * live subcategory on 2026-12-08; a product that leaves the assortment
   * simply drops out (guideSections), so the list can be older than the shop.
   */
  sections: { key: GuideSectionKey; productIds: string[] }[];
};

/**
 * Fewer than this many products left in a section: no comparison is shown,
 * only a link to the subcategory. One product next to nothing compares nothing.
 */
export const MIN_SECTION_PRODUCTS = 2;

export const guides: Guide[] = [
  {
    key: "storage",
    slug: { nl: "opbergen-en-organiseren", en: "storage-and-organising" },
    categoryKey: "wonen",
    subcategoryKey: "opslag",
    published: "2026-12-08",
    updated: "2026-12-08",
    sections: [
      { key: "wardrobe", productIds: ["43496", "354305", "358403", "118320", "39775", "965037", "1141687"] },
      { key: "kitchen", productIds: ["442320", "460725", "254959", "1263649", "303808", "358404", "725437"] },
      { key: "baskets", productIds: ["245517", "340427", "532407", "383346", "713495"] },
    ],
  },
];

export function findGuideBySlug(locale: Locale, slug: string): Guide | undefined {
  return guides.find((g) => g.slug[locale] === slug);
}

export function guideForSubcategory(subcategoryKey: string): Guide | undefined {
  return guides.find((g) => g.subcategoryKey === subcategoryKey);
}

/** The guides of a main category: shown on its page, which lists all its subcategories' products. */
export function guidesForCategory(categoryKey: string): Guide[] {
  return guides.filter((g) => g.categoryKey === categoryKey);
}

/** Public path of a guide in one language. Kept here so every link to a guide is the same. */
export function guidePath(guide: Guide, locale: Locale): string {
  return `/gids/${guide.slug[locale]}`;
}

/**
 * Each section with the products that are in the catalogue now, in the
 * guide's order. Products outside the guide's own subcategory are ignored,
 * so an id that was reused or moved cannot pull in something unrelated.
 */
export function guideSections(guide: Guide, catalog: Product[]): { key: GuideSectionKey; products: Product[]; compared: boolean }[] {
  const byId = new Map(catalog.filter((p) => p.subcategoryKey === guide.subcategoryKey).map((p) => [p.id, p]));
  return guide.sections.map((s) => {
    const products = s.productIds.map((id) => byId.get(id)).filter((p): p is Product => p !== undefined);
    return { key: s.key, products, compared: products.length >= MIN_SECTION_PRODUCTS };
  });
}

/** The dimensions the supplier gives, or null when it gave none (map.ts drops placeholders). */
export function dimensionsOf(p: Product): string | null {
  return p.specs.find((s) => s.label === "dimensions")?.value ?? null;
}

/**
 * The products a section shows, as an ItemList: the same products in the
 * same order as the page (.claude/rules/frontend.md § SEO: markup describes
 * the page). No ratings: no stars in markup without real reviews (D-12).
 */
export function itemListJsonLd(name: string, items: { name: string; href: string }[], base: URL) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      url: new URL(item.href, base).toString(),
    })),
  };
}
