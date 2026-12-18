import Link from "next/link";
import { applyQuery, brandFacet, paginate, type ListingQuery, type ListingQueryProblem, type SortOption } from "@/lib/catalog/query";
import type { Product } from "@/lib/catalog/types";
import type { Locale } from "@/lib/i18n/config";
import { t, type Messages } from "@/lib/i18n/messages";
import { formatMoneyShort, money } from "@/lib/money";
import { localizePath } from "@/lib/i18n/paths";
import { CloseIcon } from "../icons";
import { StateMessage } from "../ui";
import { Pagination } from "./Pagination";
import { ProductGrid } from "./ProductGrid";

type Props = {
  locale: Locale;
  m: Messages;
  /** Public path of this page; the filter form submits to it. */
  path: string;
  /** Products before filtering (this category, or the search hits). */
  products: Product[];
  query: ListingQuery;
  /** Text when the unfiltered list itself is empty. */
  emptyBaseText: string;
  /** What the price fields of the address got wrong and was ignored (WZ-4 UX-14). */
  problems?: ListingQueryProblem[];
};

/** Brands the filter shows before the rest folds away (WZ-4 S-8). */
const BRANDS_SHOWN = 8;

function urlWith(path: string, query: ListingQuery, change: Partial<ListingQuery>): string {
  // Changing a filter or the sort starts again at page 1: only an explicit `page` in `change` keeps one.
  const q = { ...query, page: undefined, ...change };
  const params = new URLSearchParams();
  if (q.q) params.set("q", q.q);
  for (const b of q.brands ?? []) params.append("brand", b);
  if (q.minPrice !== undefined) params.set("min", String(q.minPrice));
  if (q.maxPrice !== undefined) params.set("max", String(q.maxPrice));
  if (q.sort && q.sort !== "recommended") params.set("sort", q.sort);
  if (q.page !== undefined && q.page > 1) params.set("pagina", String(q.page));
  const s = params.toString();
  return s ? `${path}?${s}` : path;
}

/**
 * Filters, sorting and results. A plain GET form: works without JavaScript,
 * and the URL describes the result, so it can be shared and bookmarked.
 */
export function Listing({ locale, m, path, products, query, emptyBaseText, problems = [] }: Props) {
  const results = applyQuery(products, query);
  const paged = paginate(results, query.page);
  // The brand filter shows the BRANDS_SHOWN with the most products (ties alphabetical, as brandFacet gives them)
  // and any brand that is chosen; the rest folds away. brandFacet itself stays as it is: alphabetical.
  const allBrands = brandFacet(products);
  const byCount = [...allBrands].sort((a, b) => b.count - a.count || a.brand.localeCompare(b.brand));
  const top = new Set(byCount.slice(0, BRANDS_SHOWN).map((b) => b.brand));
  const chosen = new Set(query.brands ?? []);
  const shownBrands = byCount.filter((b) => top.has(b.brand) || chosen.has(b.brand));
  const moreBrands = byCount.filter((b) => !top.has(b.brand) && !chosen.has(b.brand));
  const L = m.listing;

  const chips: { label: string; href: string }[] = [
    ...(query.brands ?? []).map((b) => ({ label: b, href: urlWith(path, query, { brands: query.brands?.filter((x) => x !== b) }) })),
    ...(query.minPrice !== undefined ? [{ label: `${L.priceMin} € ${query.minPrice}`, href: urlWith(path, query, { minPrice: undefined }) }] : []),
    ...(query.maxPrice !== undefined ? [{ label: `${L.priceMax} € ${query.maxPrice}`, href: urlWith(path, query, { maxPrice: undefined }) }] : []),
  ];

  const sorts: [SortOption, string][] = [
    ["recommended", L.sortRecommended],
    ["price-asc", L.sortPriceAsc],
    ["price-desc", L.sortPriceDesc],
    ["newest", L.sortNewest],
  ];

  const brandBox = ({ brand, count }: { brand: string; count: number }) => (
    <label key={brand} className="flex min-h-11 cursor-pointer items-center gap-3">
      <input type="checkbox" name="brand" value={brand} defaultChecked={chosen.has(brand)} className="size-5 accent-petrol" />
      <span>
        {brand} <span className="text-muted">({count})</span>
      </span>
    </label>
  );

  const form = (id: string) => (
    <form method="get" action={path} className="flex flex-col gap-6" aria-label={L.filters}>
      {query.q ? <input type="hidden" name="q" value={query.q} /> : null}
      {/* The sort has its own form (below); keeping it through a filter change is this hidden field. */}
      {query.sort && query.sort !== "recommended" ? <input type="hidden" name="sort" value={query.sort} /> : null}
      {allBrands.length > 1 ? (
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-2 text-label uppercase">{L.brand}</legend>
          {shownBrands.map(brandBox)}
          {moreBrands.length ? (
            // No JavaScript needed: a closed <details> still submits its boxes, and the id is per form (two forms share this markup).
            <details id={`${id}-brands`} className="flex flex-col">
              <summary className="flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-4">{t(L.moreBrands, { count: moreBrands.length })}</summary>
              <div className="flex flex-col gap-1">{moreBrands.map(brandBox)}</div>
            </details>
          ) : null}
        </fieldset>
      ) : null}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-label uppercase">{L.price}</legend>
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              ["min", L.priceMin, query.minPrice],
              ["max", L.priceMax, query.maxPrice],
            ] as const
          ).map(([name, label, value]) => (
            <div key={name} className="flex flex-col gap-1">
              <label htmlFor={`${id}-${name}`} className="text-body-sm">
                {label}
              </label>
              <input
                id={`${id}-${name}`}
                name={name}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                // An ignored value says so: the field is marked invalid and points at the message as well as the hint.
                aria-invalid={problems.includes(name) ? true : undefined}
                aria-describedby={problems.includes(name) ? `price-problems ${id}-price-hint` : `${id}-price-hint`}
                defaultValue={value ?? ""}
                className="min-h-11 w-full rounded-sm border border-border bg-surface px-3 tabular-nums"
              />
            </div>
          ))}
        </div>
        <p id={`${id}-price-hint`} className="text-body-sm text-muted">
          {L.priceHint}
        </p>
      </fieldset>
      <button type="submit" className="min-h-11 rounded-md bg-petrol px-4 font-medium text-on-petrol">
        {L.apply}
      </button>
    </form>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[16rem_1fr]">
      {/* Desktop: filters always visible. */}
      <aside className="hidden lg:block">{form("filters-desktop")}</aside>

      <div className="flex flex-col gap-6">
        {/* Mobile: filters in a panel, so the list starts high on the screen. */}
        <details className="rounded-md bg-surface ring-1 ring-line lg:hidden">
          <summary className="flex min-h-11 cursor-pointer items-center px-4 font-medium">{L.filters}</summary>
          <div className="border-t border-line p-4">{form("filters-mobile")}</div>
        </details>

        {problems.length ? (
          // Said on the result page, not only a field that quietly stays empty (WZ-4 UX-14); text, not colour alone.
          // No role="status": it is there on load, not a change to announce; the fields point at it (aria-describedby).
          <div id="price-problems" className="flex flex-col gap-1 rounded-md bg-warning-soft p-3 text-body-sm text-warning">
            {problems.includes("min") ? <p>{L.priceIgnoredMin}</p> : null}
            {problems.includes("max") ? <p>{L.priceIgnoredMax}</p> : null}
            {problems.includes("range") ? <p>{t(L.priceRange, { min: formatMoneyShort(money(query.minPrice! * 100)), max: formatMoneyShort(money(query.maxPrice! * 100)) })}</p> : null}
          </div>
        ) : null}

        {/* Sorting outside the filter block, so it is one tap away on a phone too (WZ-4 S-5). A GET form that
            sends nothing until its button is pressed (WCAG 3.2.2), and carries the filters as hidden fields. */}
        <form method="get" action={path} aria-label={L.sort} className="flex flex-wrap items-end gap-3">
          {query.q ? <input type="hidden" name="q" value={query.q} /> : null}
          {(query.brands ?? []).map((b) => (
            <input key={b} type="hidden" name="brand" value={b} />
          ))}
          {query.minPrice !== undefined ? <input type="hidden" name="min" value={query.minPrice} /> : null}
          {query.maxPrice !== undefined ? <input type="hidden" name="max" value={query.maxPrice} /> : null}
          <div className="flex flex-col gap-1">
            <label htmlFor="listing-sort" className="text-label uppercase">
              {L.sort}
            </label>
            <select
              id="listing-sort"
              name="sort"
              defaultValue={query.sort ?? "recommended"}
              className="min-h-11 rounded-sm border border-border bg-surface px-3 text-foreground"
            >
              {sorts.map(([value, label]) => (
                <option key={value} value={value} className="bg-surface text-foreground">
                  {label}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="min-h-11 rounded-md bg-petrol px-4 font-medium text-on-petrol">
            {L.sortApply}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="font-medium" role="status">
            {results.length === 1 ? L.resultsOne : paged.pageCount > 1 && !paged.outOfRange ? t(L.resultsPaged, { count: results.length, page: paged.page, pages: paged.pageCount }) : t(L.results, { count: results.length })}
          </p>
          {chips.length ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="sr-only">{L.activeFilters}:</span>
              {chips.map((c) => (
                <Link
                  key={c.label}
                  href={c.href}
                  aria-label={t(L.removeFilter, { name: c.label })}
                  className="inline-flex min-h-11 items-center gap-1 rounded-pill bg-brand-soft px-3 text-body-sm"
                >
                  {c.label}
                  <CloseIcon className="size-4" />
                </Link>
              ))}
              <Link href={urlWith(path, query, { brands: [], minPrice: undefined, maxPrice: undefined })} className="min-h-11 content-center text-body-sm underline underline-offset-4">
                {L.reset}
              </Link>
            </div>
          ) : null}
        </div>

        {products.length === 0 ? (
          <StateMessage title={L.emptyTitle} text={emptyBaseText} action={{ href: localizePath(locale, "/"), label: L.emptyAllAction }} />
        ) : results.length === 0 ? (
          <StateMessage title={L.emptyTitle} text={L.emptyText} action={{ href: urlWith(path, { q: query.q }, {}), label: L.reset }} />
        ) : paged.outOfRange ? (
          // Beyond the last page: an invitation back to the list, not an error (a 404 cannot be sent from inside the stream).
          <StateMessage title={L.pageOutTitle} text={L.pageOutText} action={{ href: urlWith(path, query, { page: paged.pageCount }), label: L.pageOutAction }} />
        ) : (
          <>
            {/* The page's h1 and the h2 above this list come first, so the cards are h3 (the ProductGrid default). */}
            <ProductGrid products={paged.items} locale={locale} m={m} />
            {paged.pageCount > 1 ? (
              <Pagination label={L.pagination} page={paged.page} pageCount={paged.pageCount} href={(n) => urlWith(path, query, { page: n })} m={m} />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
