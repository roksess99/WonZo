import type { Metadata } from "next";
import Link from "next/link";
import { lang } from "next/root-params";
import { Container } from "@/components/ui";
import { defaultLocale, isLocale, type Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import { localizePath } from "@/lib/i18n/paths";

/** undefined outside the shop's root layout (the admin panel has its own, without [lang]). */
async function currentLocale(): Promise<Locale> {
  const value = await lang();
  return value && isLocale(value) ? value : defaultLocale;
}

// For the first HTML (what a crawler reads before it runs scripts). The <title> in the component below covers
// the browser: after hydration the layout's title replaces this one (GEMETEN 2026-12-12, production build).
export async function generateMetadata(): Promise<Metadata> {
  const m = getMessages(await currentLocale());
  return { title: m.notFound.metaTitle, description: m.notFound.metaDescription };
}

export default async function NotFound() {
  const locale = await currentLocale();
  const m = getMessages(locale);
  return (
    <Container className="flex max-w-3xl flex-col gap-4 py-16">
      {/* Its own title and description (WZ-2 S-01): the 404 carried those of the home page. React hoists both into
          the head, which is what the browser keeps after hydration. Next.js adds noindex to every 404 itself. */}
      <title>{m.notFound.metaTitle}</title>
      <meta name="description" content={m.notFound.metaDescription} />
      <h1 className="font-display text-h1 font-bold">{m.notFound.title}</h1>
      <p>{m.notFound.text}</p>
      <p>
        <Link href={localizePath(locale, "/")} className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">
          {m.notFound.home}
        </Link>
      </p>
    </Container>
  );
}
