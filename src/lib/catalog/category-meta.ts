// The meta description of a category or subcategory page (WZ-2 S-03): 120–155
// characters, its own per page, with the amounts of the shop's own rules
// filled in from one source (src/lib/company-facts.ts), never typed in the text.

import type { Category, Subcategory } from "@/lib/catalog/assortment";
import { applyQuery, paginate, type ListingQuery } from "@/lib/catalog/query";
import type { Product } from "@/lib/catalog/types";
import { companyFacts } from "@/lib/company-facts";
import type { Locale } from "@/lib/i18n/config";
import { t, type Messages } from "@/lib/i18n/messages";

export const META_DESCRIPTION_MIN = 120;
export const META_DESCRIPTION_MAX = 155;

export function categoryMetaDescription(m: Messages, locale: Locale, category: Category, sub?: Subcategory): string {
  const template = sub
    ? m.subcategoryMetaDescriptions[sub.key as keyof Messages["subcategoryMetaDescriptions"]]
    : m.categories[category.key as keyof Messages["categories"]].metaDescription;
  return t(template, companyFacts(locale));
}

/**
 * How many pages the list of this category has for this query, so that `generateMetadata` can tell a page beyond
 * the last (WZ-2 S-04). Only worked out when a page after the first is asked for: page 1 always exists, and a
 * catalogue that cannot be loaded gives undefined (unknown, not "out of range"). Same list as the page itself.
 */
export function categoryPageCount(catalog: Product[] | null, category: Category, sub: Subcategory | undefined, query: ListingQuery): number | undefined {
  if (!catalog || (query.page ?? 1) <= 1) return undefined;
  const products = catalog.filter((p) => p.categoryKey === category.key && (!sub || p.subcategoryKey === sub.key));
  return paginate(applyQuery(products, query), 1).pageCount;
}
