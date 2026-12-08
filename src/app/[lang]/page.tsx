import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CategoryTiles, categoryCovers } from "@/components/catalog/CategoryTiles";
import { ProductGrid, ProductGridSkeleton } from "@/components/catalog/ProductGrid";
import { Hero, PanelSkeleton, ShowcasePanel } from "@/components/home/Hero";
import { Container, StateMessage } from "@/components/ui";
import { applyQuery } from "@/lib/catalog/query";
import { getCatalogOrUnavailable } from "@/lib/catalog/provider";
import { heroShowcase } from "@/lib/catalog/showcase";
import { guidePath, guides } from "@/lib/guides";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getMessages, t, type Messages } from "@/lib/i18n/messages";
import { localizePath } from "@/lib/i18n/paths";
import { formatMoney, formatMoneyShort } from "@/lib/money";
import { shippingPolicy } from "@/lib/pricing/shipping";
import { WITHDRAWAL_DAYS } from "@/lib/returns/amount";
import { pageMetadata, siteUrl } from "@/lib/seo";
import { jsonLd, websiteJsonLd } from "@/lib/structured-data";

export async function generateMetadata({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const m = getMessages(lang);
  // Its own title tag, longer than the h1: "WonZo — Slim spul voor thuis" was 28 characters and named no range (technical audit 2026-12-08).
  return pageMetadata(lang, { nl: "/", en: "/en" }, m.meta.homeTitle, m.meta.description);
}

async function AlwaysAvailable({ locale, m }: { locale: Locale; m: Messages }) {
  // Per request, never prerendered: prices, stock and promotions of now (D-08).
  await connection();
  const catalog = await getCatalogOrUnavailable(locale);
  if (!catalog) return <StateMessage tone="warning" title={m.listing.unavailableTitle} text={m.listing.unavailableText} />;
  // Not the products the hero already shows: the same three twice reads as a mistake.
  const inHero = new Set(heroShowcase(catalog).products.map((p) => `${p.source}:${p.id}`));
  const rest = applyQuery(catalog, { sort: "recommended" }).filter((p) => !inHero.has(`${p.source}:${p.id}`));
  return <ProductGrid products={rest.slice(0, 8)} locale={locale} m={m} />;
}

/**
 * The tiles with a real product photo per category. The catalogue comes later
 * than the page: until then (and when it is unavailable) the tiles show their
 * drawings, in the same size, so nothing jumps.
 */
async function TilesWithPhotos({ locale, m }: { locale: Locale; m: Messages }) {
  const catalog = await getCatalogOrUnavailable(locale);
  return <CategoryTiles locale={locale} m={m} covers={catalog ? categoryCovers(catalog) : {}} />;
}

/** The hero's products (src/components/home/Hero.tsx): per request, like the grid below. Without a catalogue: nothing, the hero stays. */
async function HeroProducts({ locale, m }: { locale: Locale; m: Messages }) {
  await connection();
  const catalog = await getCatalogOrUnavailable(locale);
  return catalog ? <ShowcasePanel showcase={heroShowcase(catalog)} locale={locale} m={m} /> : null;
}

/** Home: one task — bring the visitor to the product (docs/SCHERMEN.md § Home). */
export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const m = getMessages(lang);
  const homePath = localizePath(lang, "/");
  return (
    <>
      {/* The site itself, per language; our own texts, "<" escaped (src/lib/structured-data.ts). */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(websiteJsonLd(siteUrl, homePath, m.meta.siteName, m.meta.description, lang === "nl" ? "nl-NL" : "en-GB")) }}
      />
      <Hero
        locale={lang}
        m={m}
        panel={
          <Suspense fallback={<PanelSkeleton label={m.loading} />}>
            <HeroProducts locale={lang} m={m} />
          </Suspense>
        }
      />
      <Container className="flex flex-col gap-12 py-10">
        <section aria-labelledby="home-categories" className="flex flex-col gap-4">
          <h2 id="home-categories" className="font-display text-h2">
            {m.home.categoriesTitle}
          </h2>
          <Suspense fallback={<CategoryTiles locale={lang} m={m} />}>
            <TilesWithPhotos locale={lang} m={m} />
          </Suspense>
        </section>
        {/* Buying guides (D-38): our own advice, in the first HTML (no catalogue needed). */}
        <section aria-labelledby="home-guides" className="flex flex-col gap-4">
          <h2 id="home-guides" className="font-display text-h2">
            {m.guides.homeTitle}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {guides.map((g) => (
              <li key={g.key}>
                <article className="relative flex h-full flex-col gap-2 rounded-md bg-surface p-6 ring-1 ring-line transition-shadow hover:shadow-md">
                  <p className="text-label uppercase text-muted">{m.guides.label}</p>
                  <h3 className="font-display text-body font-bold">
                    <Link href={localizePath(lang, guidePath(g, lang))} className="after:absolute after:inset-0 after:rounded-md">
                      {m.guides[g.key].title}
                    </Link>
                  </h3>
                  <p className="text-body-sm text-muted">{m.guides[g.key].metaDescription}</p>
                  <p aria-hidden="true" className="mt-auto pt-2 font-medium underline decoration-2 underline-offset-4">
                    {m.guides.readGuide}
                  </p>
                </article>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="home-available" className="flex flex-col gap-4">
          <h2 id="home-available" className="font-display text-h2">
            {m.home.popularTitle}
          </h2>
          <Suspense fallback={<ProductGridSkeleton label={m.loading} />}>
            <AlwaysAvailable locale={lang} m={m} />
          </Suspense>
        </section>
        {/* What the shop is, in running text: without it the home page is only tiles and names. Amounts from the shop's own rules. */}
        <section aria-labelledby="home-about" className="flex max-w-prose flex-col gap-3 border-t border-line pt-8">
          <h2 id="home-about" className="font-display text-h2">
            {m.home.aboutTitle}
          </h2>
          <p>{m.home.aboutP1}</p>
          <p>
            {t(m.home.aboutP2, {
              fee: formatMoney(shippingPolicy.fee),
              freeFrom: formatMoneyShort(shippingPolicy.freeFrom),
              days: WITHDRAWAL_DAYS,
            })}
          </p>
          <nav aria-label={m.home.aboutLinksLabel}>
            <ul className="flex flex-col gap-1">
              {[
                { href: localizePath(lang, "/zo-werkt-wonzo"), label: m.home.aboutHow },
                ...guides.map((g) => ({ href: localizePath(lang, guidePath(g, lang)), label: m.guides[g.key].title })),
                { href: localizePath(lang, "/contact"), label: m.home.aboutContact },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="font-medium underline decoration-2 underline-offset-4">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </section>
      </Container>
    </>
  );
}
