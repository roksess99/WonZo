// Search, filter and sort over canonical Products. Pure, so it runs the same
// in tests and on the server; the supplier has no search (GEDOCUMENTEERD),
// so search works on WonZo's own copy.

import { normalizeForSearch } from "@/lib/text";
import type { Product } from "./types";

export const sortOptions = ["recommended", "price-asc", "price-desc", "newest"] as const;
export type SortOption = (typeof sortOptions)[number];

export type ListingQuery = {
  q?: string;
  brands?: string[];
  /** Euros, whole numbers, as typed in the filter. */
  minPrice?: number;
  maxPrice?: number;
  sort?: SortOption;
  /** Page of the list, from 1; absent means page 1. */
  page?: number;
};

/** Products per page (D-40): divisible by 2, 3 and 4, so the grid never ends on a half row. */
export const PAGE_SIZE = 48;

/** True when the query narrows or reorders the list: such a variant is not for the search index (src/lib/seo.ts). */
export function hasListingFilters(query: ListingQuery): boolean {
  return !!(query.q || query.brands?.length || query.minPrice !== undefined || query.maxPrice !== undefined || (query.sort && query.sort !== "recommended"));
}

export type Paged<T> = {
  items: T[];
  /** The page asked for (at least 1). */
  page: number;
  pageCount: number;
  total: number;
  /** Beyond the last page: no items, and the page shows a way back instead of an error. */
  outOfRange: boolean;
};

/** The window of page `page`. An empty list has one (empty) page; a page past the end is flagged, not clamped. */
export function paginate<T>(list: T[], page = 1, size = PAGE_SIZE): Paged<T> {
  const current = Number.isInteger(page) && page >= 1 ? page : 1;
  const pageCount = Math.max(1, Math.ceil(list.length / size));
  return { items: list.slice((current - 1) * size, current * size), page: current, pageCount, total: list.length, outOfRange: current > pageCount };
}

/**
 * The page numbers to link to: first, last and the neighbours of the current page, with
 * a gap marker where numbers are left out. Pure, so it is tested without a browser.
 */
export function pageWindow(page: number, pageCount: number): (number | "gap")[] {
  const wanted = new Set([1, pageCount, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pageCount));
  const sorted = [...wanted].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  for (const n of sorted) {
    const last = out[out.length - 1];
    if (typeof last === "number" && n - last > 1) out.push("gap");
    out.push(n);
  }
  return out;
}

export function search(products: Product[], q: string): Product[] {
  const terms = normalizeForSearch(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return products.filter((p) => {
    const haystack = normalizeForSearch([p.name, p.brand ?? "", p.sku].join(" "));
    return terms.every((t) => haystack.includes(t));
  });
}

export function applyQuery(products: Product[], query: ListingQuery): Product[] {
  let list = query.q ? search(products, query.q) : [...products];
  if (query.brands?.length) {
    const wanted = new Set(query.brands);
    list = list.filter((p) => p.brand !== null && wanted.has(p.brand));
  }
  if (query.minPrice !== undefined) list = list.filter((p) => p.price.amount >= query.minPrice! * 100);
  if (query.maxPrice !== undefined) list = list.filter((p) => p.price.amount <= query.maxPrice! * 100);
  switch (query.sort ?? "recommended") {
    case "price-asc":
      return list.sort((a, b) => a.price.amount - b.price.amount || a.id.localeCompare(b.id));
    case "price-desc":
      return list.sort((a, b) => b.price.amount - a.price.amount || a.id.localeCompare(b.id));
    case "newest":
      return list.sort((a, b) => b.addedAt.localeCompare(a.addedAt) || a.id.localeCompare(b.id));
    default:
      // No sales data yet, so "recommended" is the deepest stock first: what is
      // most surely deliverable. Deterministic tie-break on id.
      return list.sort((a, b) => b.stock - a.stock || a.id.localeCompare(b.id));
  }
}

/** Brands with counts, for the filter; counted over the list before the brand filter. */
export function brandFacet(products: Product[]): { brand: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of products) if (p.brand) counts.set(p.brand, (counts.get(p.brand) ?? 0) + 1);
  return [...counts].map(([brand, count]) => ({ brand, count })).sort((a, b) => a.brand.localeCompare(b.brand));
}

/** Reads the listing query from URL search params; invalid values are ignored, not trusted. */
export function parseListingQuery(params: Record<string, string | string[] | undefined>): ListingQuery {
  const one = (k: string) => {
    const v = params[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const many = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v : v ? [v] : []).map((s) => s.slice(0, 80)).slice(0, 20);
  };
  const int = (k: string) => {
    const v = one(k);
    if (v === undefined || !/^\d{1,6}$/.test(v.trim())) return undefined;
    return Number(v);
  };
  const sort = one("sort");
  // "pagina": 0, negative, not a number or absurdly large is ignored (page 1), never trusted.
  const page = int("pagina");
  return {
    q: one("q")?.slice(0, 100).trim() || undefined,
    brands: many("brand"),
    minPrice: int("min"),
    maxPrice: int("max"),
    sort: sortOptions.includes(sort as SortOption) ? (sort as SortOption) : undefined,
    page: page !== undefined && page >= 1 ? page : undefined,
  };
}

export type ListingQueryProblem = "min" | "max" | "range";

/**
 * What `parseListingQuery` quietly ignored in the price fields, so the page can say so (WZ-4 UX-14):
 * "min" or "max" was typed but is not a whole number of euros (the filter then does not apply), and
 * "range" when both are fine but the minimum is above the maximum (nothing can match). An empty field is
 * no problem: the filter form sends every field, also the ones nobody filled in. Separate from
 * `ListingQuery`, which is used everywhere and compared whole in tests.
 */
export function listingQueryProblems(params: Record<string, string | string[] | undefined>): ListingQueryProblem[] {
  const typed = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
  };
  const problems: ListingQueryProblem[] = [];
  const { minPrice, maxPrice } = parseListingQuery(params);
  if (typed("min") !== "" && minPrice === undefined) problems.push("min");
  if (typed("max") !== "" && maxPrice === undefined) problems.push("max");
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) problems.push("range");
  return problems;
}
