import { notFound } from "next/navigation";
import { CategoryPage } from "@/components/catalog/CategoryPage";
import { findCategoryBySlug, findSubcategoryBySlug } from "@/lib/catalog/assortment";
import { categoryMetaDescription, categoryPageCount } from "@/lib/catalog/category-meta";
import { listingQueryProblems, parseListingQuery } from "@/lib/catalog/query";
import { getCatalogOrUnavailable } from "@/lib/catalog/provider";
import { isLocale } from "@/lib/i18n/config";
import { getMessages, t } from "@/lib/i18n/messages";
import { localizePath } from "@/lib/i18n/paths";
import { listingMetadata } from "@/lib/seo";

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/[category]/[sub]">) {
  const { lang, category: cslug, sub: sslug } = await params;
  if (!isLocale(lang)) return {};
  const category = findCategoryBySlug(lang, cslug);
  const sub = category && findSubcategoryBySlug(category, lang, sslug);
  if (!category || !sub) return {};
  const m = getMessages(lang);
  const query = parseListingQuery(await searchParams);
  return listingMetadata(
    lang,
    {
      nl: localizePath("nl", `/${category.slug.nl}/${sub.slug.nl}`),
      en: localizePath("en", `/${category.slug.en}/${sub.slug.en}`),
    },
    m.subcategories[sub.key as keyof typeof m.subcategories],
    // Its own description: the four subcategories of Wonen all had that of /wonen (SEO audit 2026-11-27).
    categoryMetaDescription(m, lang, category, sub),
    query,
    (page) => t(m.listing.pageSuffix, { page }),
    categoryPageCount(query.page ? await getCatalogOrUnavailable(lang) : null, category, sub, query),
  );
}

export default async function Page({ params, searchParams }: PageProps<"/[lang]/[category]/[sub]">) {
  const { lang, category: cslug, sub: sslug } = await params;
  if (!isLocale(lang)) notFound();
  const category = findCategoryBySlug(lang, cslug);
  const sub = category && findSubcategoryBySlug(category, lang, sslug);
  if (!category || !sub) notFound();
  const sp = await searchParams;
  return <CategoryPage locale={lang} m={getMessages(lang)} category={category} sub={sub} query={parseListingQuery(sp)} problems={listingQueryProblems(sp)} />;
}
