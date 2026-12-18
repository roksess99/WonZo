// The sitemap (/sitemap.xml): every page a search engine should find, in both
// languages, each with its language variants — the same pairs the pages
// themselves give as hreflang (src/lib/seo.ts: nl, en, x-default = nl). Pure:
// the route (src/app/sitemap.ts) hands in the catalogue.
//
// Not in it, on purpose: search, cart, checkout, order and review links
// (noindex, and personal), /beheer and /api (robots.txt).

import type { MetadataRoute } from "next";
import { assortment } from "@/lib/catalog/assortment";
import type { Product } from "@/lib/catalog/types";
import { guidePath, guides } from "@/lib/guides";
import { locales, type Locale } from "@/lib/i18n/config";
import { LEGAL_UPDATED, PRIVACY_UPDATED } from "@/lib/i18n/legal";
import { localizePath } from "@/lib/i18n/paths";

/**
 * The date a page without catalogue data last changed, where we know it. Only
 * real dates (a search engine ignores lastmod that is not reliably right):
 * the legal texts carry theirs, the others have none and get no lastmod.
 */
const PAGE_UPDATED: Partial<Record<(typeof SITEMAP_PAGES)[number], Date>> = {
  "/algemene-voorwaarden": LEGAL_UPDATED,
  "/privacy": PRIVACY_UPDATED,
  "/herroepingsformulier": LEGAL_UPDATED,
};

/** Pages without catalogue data, as internal (Dutch) paths. */
export const SITEMAP_PAGES = ["/", "/zo-werkt-wonzo", "/contact", "/beoordelingen", "/retour", "/algemene-voorwaarden", "/privacy", "/herroepingsformulier"] as const;

type Paths = Partial<Record<Locale, string>>;

function entries(base: URL, paths: Paths, lastModified?: Date): MetadataRoute.Sitemap {
  const abs = (p: string) => new URL(p, base).toString();
  const languages: Record<string, string> = {};
  for (const l of locales) if (paths[l]) languages[l] = abs(paths[l]);
  if (paths.nl) languages["x-default"] = abs(paths.nl);
  return locales.filter((l) => paths[l]).map((l) => ({ url: abs(paths[l]!), ...(lastModified ? { lastModified } : {}), alternates: { languages } }));
}

/**
 * One entry per page per language. A product's slug differs per language
 * (the name is in the URL); a product that exists in one language only is
 * listed in that one, without a partner.
 */
export function sitemapEntries(base: URL, catalogs: Partial<Record<Locale, Product[]>>, lastModified: ReadonlyMap<string, Date> = new Map()): MetadataRoute.Sitemap {
  const out: MetadataRoute.Sitemap = [];
  for (const page of SITEMAP_PAGES) out.push(...entries(base, { nl: localizePath("nl", page), en: localizePath("en", page) }, PAGE_UPDATED[page]));
  for (const c of assortment) {
    out.push(...entries(base, { nl: localizePath("nl", `/${c.slug.nl}`), en: localizePath("en", `/${c.slug.en}`) }));
    for (const s of c.subcategories) {
      out.push(...entries(base, { nl: localizePath("nl", `/${c.slug.nl}/${s.slug.nl}`), en: localizePath("en", `/${c.slug.en}/${s.slug.en}`) }));
    }
  }
  // Buying guides (D-38): their text is ours, so they are listed even without a catalogue.
  for (const g of guides) out.push(...entries(base, { nl: localizePath("nl", guidePath(g, "nl")), en: localizePath("en", guidePath(g, "en")) }, new Date(`${g.updated}T12:00:00Z`)));
  const products = new Map<string, { id: string; paths: Paths }>();
  for (const l of locales) {
    for (const p of catalogs[l] ?? []) {
      const key = `${p.source}:${p.id}`;
      const prev = products.get(key);
      products.set(key, { id: p.id, paths: { ...prev?.paths, [l]: localizePath(l, `/product/${p.slug}`) } });
    }
  }
  for (const { id, paths } of products.values()) out.push(...entries(base, paths, lastModified.get(id)));
  return out;
}
