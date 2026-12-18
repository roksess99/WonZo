import { notFound } from "next/navigation";
import { GuidePage } from "@/components/catalog/GuidePage";
import { getCatalogOrUnavailable } from "@/lib/catalog/provider";
import { findGuideBySlug, guidePath } from "@/lib/guides";
import { isLocale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import { localizePath } from "@/lib/i18n/paths";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/gids/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const guide = findGuideBySlug(lang, slug);
  if (!guide) return {};
  const texts = getMessages(lang).guides[guide.key];
  return pageMetadata(
    lang,
    { nl: localizePath("nl", guidePath(guide, "nl")), en: localizePath("en", guidePath(guide, "en")) },
    texts.metaTitle,
    texts.metaDescription,
    undefined,
    { ogType: "article" },
  );
}

/** A buying guide (D-38). The slug is in the language of the page; a guide in the other language's words is not found. */
export default async function Page({ params }: PageProps<"/[lang]/gids/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const guide = findGuideBySlug(lang, slug);
  if (!guide) notFound();
  // Not awaited here: each section waits in its own loading boundary.
  return <GuidePage locale={lang} m={getMessages(lang)} guide={guide} catalog={getCatalogOrUnavailable(lang)} />;
}
