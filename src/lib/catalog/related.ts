// "More in {subcategory}" on a product page (WZ-5 I-1): sideways links between
// products, so a visitor and a crawler can go from one product to its
// neighbours. Pure: the page hands in the catalogue it already has (the
// per-request cache), so this costs no query.

import type { Product } from "@/lib/catalog/types";

/** Cards in the block: enough to choose from, few enough not to push the page down (WZ-3 § 3). */
export const RELATED_COUNT = 4;

/**
 * Products of the same subcategory that can be bought now, the closest in
 * price first. Price, not stock: stock changes every 2 hours and would
 * reshuffle the page with it, and a random price level next to the product
 * helps nobody choose. Equal difference: the lower id first, as a number, so
 * the list is the same for every visitor and every request.
 */
export function relatedProducts(catalog: readonly Product[], of: Pick<Product, "id" | "subcategoryKey" | "price">, count = RELATED_COUNT): Product[] {
  const distance = (p: Product) => Math.abs(p.price.amount - of.price.amount);
  return catalog
    .filter((p) => p.id !== of.id && p.subcategoryKey === of.subcategoryKey && p.availability === "in_stock")
    .sort((a, b) => distance(a) - distance(b) || compareIds(a.id, b.id))
    .slice(0, count);
}

/** Supplier ids are numbers in a string; "9" comes before "10". Anything else falls back to text. */
function compareIds(a: string, b: string): number {
  const x = Number(a);
  const y = Number(b);
  return Number.isFinite(x) && Number.isFinite(y) && x !== y ? x - y : a < b ? -1 : a > b ? 1 : 0;
}
