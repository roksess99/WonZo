import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategoryTiles, categoryCovers } from "@/components/catalog/CategoryTiles";
import { Listing } from "@/components/catalog/Listing";
import { ProductGridSkeleton } from "@/components/catalog/ProductGrid";
import { SearchForm } from "@/components/layout/Header";
import { Container, StateMessage } from "@/components/ui";
import { getCatalogOrUnavailable } from "@/lib/catalog/provider";
import { listingQueryProblems, parseListingQuery, search, type ListingQuery, type ListingQueryProblem } from "@/lib/catalog/query";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getMessages, t, type Messages } from "@/lib/i18n/messages";
import { localizePath } from "@/lib/i18n/paths";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/zoeken">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const m = getMessages(lang);
  // Search results are not for indexing: no canonical and no language variants either (WZ-2 S-11).
  return pageMetadata(lang, { nl: "/zoeken", en: "/en/search" }, m.search.title, m.search.metaDescription, undefined, { noindex: true });
}

async function Results({ locale, m, query, problems }: { locale: Locale; m: Messages; query: ListingQuery & { q: string }; problems: ListingQueryProblem[] }) {
  const catalog = await getCatalogOrUnavailable(locale);
  if (!catalog) return <StateMessage tone="warning" title={m.listing.unavailableTitle} text={m.listing.unavailableText} />;
  const hits = search(catalog, query.q);
  if (hits.length === 0) {
    return (
      <StateMessage title={t(m.search.emptyTitle, { q: query.q })} text={m.search.emptyText}>
        <CategoryTiles locale={locale} m={m} covers={categoryCovers(catalog)} />
      </StateMessage>
    );
  }
  return <Listing locale={locale} m={m} path={localizePath(locale, "/zoeken")} products={hits} query={query} problems={problems} emptyBaseText={m.search.emptyText} />;
}

/** The tiles with a product photo per category; the drawings until the catalogue is there. */
async function TilesWithPhotos({ locale, m }: { locale: Locale; m: Messages }) {
  const catalog = await getCatalogOrUnavailable(locale);
  return <CategoryTiles locale={locale} m={m} covers={catalog ? categoryCovers(catalog) : {}} />;
}

export default async function SearchPage({ params, searchParams }: PageProps<"/[lang]/zoeken">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const m = getMessages(lang);
  const sp = await searchParams;
  const query = parseListingQuery(sp);
  return (
    <Container className="flex flex-col gap-6 py-8">
      <h1 className="font-display text-h1 font-bold">{query.q ? t(m.search.resultsFor, { q: query.q }) : m.search.title}</h1>
      <div className="max-w-2xl">
        <SearchForm locale={lang} m={m} big defaultValue={query.q} />
      </div>
      {query.q ? (
        <>
          {/* Outside the Suspense, like the category pages: h1 > h2 > the cards' h3. */}
          <h2 className="font-display text-h2">{m.search.resultsHeading}</h2>
          <Suspense key={query.q} fallback={<ProductGridSkeleton label={m.loading} />}>
            <Results locale={lang} m={m} query={{ ...query, q: query.q }} problems={listingQueryProblems(sp)} />
          </Suspense>
        </>
      ) : (
        <StateMessage title={m.search.noQueryTitle} text={m.search.noQueryText}>
          <Suspense fallback={<CategoryTiles locale={lang} m={m} />}>
            <TilesWithPhotos locale={lang} m={m} />
          </Suspense>
        </StateMessage>
      )}
    </Container>
  );
}
