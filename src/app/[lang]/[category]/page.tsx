import { notFound } from "next/navigation";
import { CategoryPage } from "@/components/catalog/CategoryPage";
import { findCategoryBySlug } from "@/lib/catalog/assortment";
import { categoryMetaDescription, categoryPageCount } from "@/lib/catalog/category-meta";
import { listingQueryProblems, parseListingQuery } from "@/lib/catalog/query";
import { getCatalogOrUnavailable } from "@/lib/catalog/provider";
import { isLocale } from "@/lib/i18n/config";
import { getMessages, t } from "@/lib/i18n/messages";
import { localizePath } from "@/lib/i18n/paths";
import { listingMetadata } from "@/lib/seo";

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/[category]">) {
  const { lang, category: slug } = await params;
  if (!isLocale(lang)) return {};
  const category = findCategoryBySlug(lang, slug);
  if (!category) return {};
  const m = getMessages(lang);
  const c = m.categories[category.key as keyof typeof m.categories];
  const query = parseListingQuery(await searchParams);
  return listingMetadata(
    lang,
    { nl: localizePath("nl", `/${category.slug.nl}`), en: localizePath("en", `/${category.slug.en}`) },
    c.name,
    categoryMetaDescription(m, lang, category),
    query,
    (page) => t(m.listing.pageSuffix, { page }),
    categoryPageCount(query.page ? await getCatalogOrUnavailable(lang) : null, category, undefined, query),
  );
}

export default async function Page({ params, searchParams }: PageProps<"/[lang]/[category]">) {
  const { lang, category: slug } = await params;
  if (!isLocale(lang)) notFound();
  // Validated before anything streams: an unknown slug is a real 404.
  const category = findCategoryBySlug(lang, slug);
  if (!category) notFound();
  const sp = await searchParams;
  return <CategoryPage locale={lang} m={getMessages(lang)} category={category} query={parseListingQuery(sp)} problems={listingQueryProblems(sp)} />;
}
