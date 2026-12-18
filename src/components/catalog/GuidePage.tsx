import Link from "next/link";
import { Suspense } from "react";
import { assortment } from "@/lib/catalog/assortment";
import type { Product } from "@/lib/catalog/types";
import { dimensionsOf, guidePath, guideSections, itemListJsonLd, type Guide, type GuideSectionKey } from "@/lib/guides";
import type { Locale } from "@/lib/i18n/config";
import { t, type Messages } from "@/lib/i18n/messages";
import { localizePath } from "@/lib/i18n/paths";
import { formatMoney, formatMoneyShort } from "@/lib/money";
import { shippingPolicy } from "@/lib/pricing/shipping";
import { WITHDRAWAL_DAYS } from "@/lib/returns/amount";
import { siteUrl } from "@/lib/seo";
import { articleJsonLd, breadcrumbJsonLd, jsonLd } from "@/lib/structured-data";
import { Breadcrumb, Container, StateMessage } from "../ui";
import { ProductGrid, ProductGridSkeleton } from "./ProductGrid";

type GuideTexts = Messages["guides"]["storage"];
/**
 * `catalog`: started by the route and awaited only inside each section's
 * loading boundary, so the advice streams first (components do not load
 * data themselves, eslint.config.mjs). null: the supplier is unavailable.
 */
type Props = { locale: Locale; m: Messages; guide: Guide; catalog: Promise<Product[] | null> };

/** Where "see everything" leads: the guide's own subcategory. */
export function guideCategory(locale: Locale, m: Messages, guide: Guide) {
  const category = assortment.find((c) => c.key === guide.categoryKey)!;
  const sub = category.subcategories.find((s) => s.key === guide.subcategoryKey)!;
  const categoryPath = localizePath(locale, `/${category.slug[locale]}`);
  return {
    categoryName: m.categories[category.key as keyof Messages["categories"]].name,
    categoryPath,
    subName: m.subcategories[sub.key as keyof Messages["subcategories"]],
    subPath: `${categoryPath}/${sub.slug[locale]}`,
  };
}

/**
 * The products of one section: a table to compare, then the cards to buy.
 * In its own loading boundary: the advice above it is ours and is in the
 * first HTML; only this part waits for the catalogue (.claude/rules/frontend.md).
 */
async function SectionProducts({ locale, m, guide, catalog: pending, sectionKey, title }: Props & { sectionKey: GuideSectionKey; title: string }) {
  const g = m.guides;
  const { subName, subPath } = guideCategory(locale, m, guide);
  const catalog = await pending;
  // docs/SUPPLIER_RESILIENCE.md: a broken supplier gives an honest state, never an error page.
  if (!catalog) return <StateMessage tone="warning" title={m.listing.unavailableTitle} text={m.listing.unavailableText} />;
  const section = guideSections(guide, catalog).find((s) => s.key === sectionKey)!;
  if (!section.compared) {
    return <StateMessage title={g.fewInStock} action={{ href: subPath, label: t(g.toCategory, { name: subName }) }} />;
  }
  const rows = section.products.map((p) => ({ p, href: localizePath(locale, `/product/${p.slug}`) }));
  const caption = t(g.compareCaption, { title });
  return (
    <div className="flex flex-col gap-6">
      {/* Our own names and paths; "<" escaped (src/lib/structured-data.ts). */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(itemListJsonLd(title, rows.map(({ p, href }) => ({ name: p.name, href })), siteUrl)) }}
      />
      {/* The hint is for the widths where the table scrolls; from md it fits and the line would only be noise. */}
      <p className="text-body-sm text-muted md:hidden">{g.scrollHint}</p>
      {/* Scrolls sideways on a phone; focusable so a keyboard can scroll it too (WCAG 2.1.1). The first column
          stays in view (sticky, start-0) with a line on its edge, so the rest visibly runs on beneath it. */}
      <div role="region" aria-label={caption} tabIndex={0} className="overflow-x-auto rounded-md ring-1 ring-line">
        <table className="w-full min-w-xl text-start text-body-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-surface">
            <tr>
              <th scope="col" className="sticky start-0 z-10 w-32 min-w-32 max-w-32 break-words bg-surface p-3 text-start font-medium shadow-[inset_-1px_0_0_var(--border)] sm:w-auto sm:min-w-0 sm:max-w-56">{g.colProduct}</th>
              <th scope="col" className="p-3 text-start font-medium">{g.colDimensions}</th>
              <th scope="col" className="p-3 text-end font-medium">{g.colPrice}</th>
              <th scope="col" className="p-3 text-start font-medium">{g.colDelivery}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ p, href }) => (
              <tr key={p.id} className="border-t border-line">
                <th scope="row" className="sticky start-0 z-10 w-32 min-w-32 max-w-32 break-words bg-background p-3 text-start font-normal shadow-[inset_-1px_0_0_var(--border)] sm:w-auto sm:min-w-0 sm:max-w-56">
                  <Link href={href} className="inline-flex min-h-6 items-center underline decoration-1 underline-offset-4 hover:decoration-2">
                    {p.name}
                  </Link>
                </th>
                <td className="p-3 tabular-nums">{dimensionsOf(p) ?? <span className="text-muted">{g.notGiven}</span>}</td>
                <td className="p-3 text-end tabular-nums">{formatMoney(p.price)}</td>
                <td className="p-3 tabular-nums">{t(g.deliveryDays, { min: p.delivery.minWorkingDays, max: p.delivery.maxWorkingDays })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ProductGrid products={section.products} locale={locale} m={m} />
    </div>
  );
}

/**
 * A buying guide (D-38): advice per place in the home, each with the shop's
 * own products side by side. Only our own range is compared, and that is said
 * on the page (methodText) — no other shops, so no comparative-advertising claims.
 */
export function GuidePage({ locale, m, guide, catalog }: Props) {
  const g = m.guides;
  const texts: GuideTexts = g[guide.key];
  const { categoryName, categoryPath, subName, subPath } = guideCategory(locale, m, guide);
  const crumbs = [
    { href: localizePath(locale, "/"), label: m.meta.siteName },
    { href: categoryPath, label: categoryName },
    { href: subPath, label: subName },
    { label: g.label },
  ];
  const updated = new Intl.DateTimeFormat(locale === "nl" ? "nl-NL" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Amsterdam" }).format(
    new Date(`${guide.updated}T12:00:00Z`),
  );

  const url = new URL(localizePath(locale, guidePath(guide, locale)), siteUrl).toString();
  const article = articleJsonLd(
    { headline: texts.title, description: texts.metaDescription, url, inLanguage: locale === "nl" ? "nl-NL" : "en-GB", published: guide.published ?? guide.updated, modified: guide.updated },
    siteUrl,
  );

  return (
    <Container className="flex flex-col gap-10 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd(crumbs, siteUrl)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(article) }} />
      <div className="flex flex-col gap-4">
        <Breadcrumb label={m.a11y.breadcrumb} items={crumbs} />
        <p className="text-label uppercase text-muted">{g.label}</p>
        <h1 className="font-display text-h1 font-bold">{texts.title}</h1>
        <p className="text-body-sm text-muted">
          <time dateTime={guide.updated}>{t(g.updated, { date: updated })}</time>
        </p>
        <p className="max-w-prose">{texts.intro}</p>
      </div>

      <nav aria-labelledby="in-short" className="flex max-w-prose flex-col gap-2 rounded-md bg-surface p-6 ring-1 ring-line">
        <h2 id="in-short" className="font-display text-h2">
          {g.inShort}
        </h2>
        <ul className="flex list-disc flex-col gap-2 ps-5">
          {guide.sections.map((s) => (
            <li key={s.key}>
              <a href={`#${s.key}`} className="underline decoration-1 underline-offset-4 hover:decoration-2">
                {texts.summary[s.key]}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {guide.sections.map((s) => {
        const sec = texts.sections[s.key];
        return (
          <section key={s.key} id={s.key} aria-labelledby={`${s.key}-title`} className="flex scroll-mt-8 flex-col gap-4 border-t border-line pt-8">
            <h2 id={`${s.key}-title`} className="font-display text-h2">
              {sec.title}
            </h2>
            <p className="max-w-prose">{sec.p1}</p>
            <p className="max-w-prose">{sec.p2}</p>
            <h3 className="font-display text-body font-bold">{g.tipsTitle}</h3>
            <ul className="flex max-w-prose list-disc flex-col gap-1 ps-5">
              <li>{sec.tip1}</li>
              <li>{sec.tip2}</li>
              <li>{sec.tip3}</li>
            </ul>
            <Suspense fallback={<ProductGridSkeleton count={4} label={m.loading} />}>
              <SectionProducts locale={locale} m={m} guide={guide} catalog={catalog} sectionKey={s.key} title={sec.title} />
            </Suspense>
          </section>
        );
      })}

      <section aria-labelledby="method" className="flex max-w-prose flex-col gap-2 border-t border-line pt-6">
        <h2 id="method" className="font-display text-h2">
          {g.methodTitle}
        </h2>
        <p className="text-muted">{g.methodText}</p>
        <p className="text-muted">
          {t(m.listing.aboutText, { fee: formatMoney(shippingPolicy.fee), freeFrom: formatMoneyShort(shippingPolicy.freeFrom), days: WITHDRAWAL_DAYS })}
        </p>
        <p>
          <Link href={subPath} className="font-medium underline decoration-2 underline-offset-4">
            {t(g.toCategory, { name: subName })}
          </Link>
        </p>
      </section>
    </Container>
  );
}
