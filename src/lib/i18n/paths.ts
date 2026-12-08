// URL words in the language of the page (D-32). Routes inside `app/[lang]`
// use the Dutch words; the proxy maps the public English words onto them.
// Category slugs are not here: they live with the assortment.

import { movedSubcategoryPath } from "@/lib/catalog/assortment";
import { defaultLocale, isLocale, type Locale } from "./config";

/** Internal (Dutch) route segment → public segment per language. */
export const staticSegments = {
  zoeken: { nl: "zoeken", en: "search" },
  "zo-werkt-wonzo": { nl: "zo-werkt-wonzo", en: "how-wonzo-works" },
  contact: { nl: "contact", en: "contact" },
  product: { nl: "product", en: "product" },
  winkelwagen: { nl: "winkelwagen", en: "cart" },
  afrekenen: { nl: "afrekenen", en: "checkout" },
  bestelling: { nl: "bestelling", en: "order" },
  retour: { nl: "retour", en: "return" },
  "algemene-voorwaarden": { nl: "algemene-voorwaarden", en: "terms" },
  privacy: { nl: "privacy", en: "privacy" },
  herroepingsformulier: { nl: "herroepingsformulier", en: "withdrawal-form" },
  beoordelen: { nl: "beoordelen", en: "review" },
  beoordelingen: { nl: "beoordelingen", en: "reviews" },
  gids: { nl: "gids", en: "guide" },
} as const satisfies Record<string, Record<Locale, string>>;

export type StaticSegment = keyof typeof staticSegments;

/** Public path for an internal path, e.g. ("en", "/zoeken") → "/en/search". */
export function localizePath(locale: Locale, internalPath: string): string {
  const [first = "", ...rest] = internalPath.replace(/^\/+/, "").split("/");
  const mapped = first in staticSegments ? staticSegments[first as StaticSegment][locale] : first;
  const path = [mapped, ...rest].filter(Boolean).join("/");
  if (locale === defaultLocale) return `/${path}`;
  return path ? `/${locale}/${path}` : `/${locale}`;
}

export type ResolvedPath =
  | { kind: "rewrite"; locale: Locale; internalPath: string }
  | { kind: "redirect"; to: string };

/** A subcategory that moved to another main category: its old path redirects. */
function movedRedirect(locale: Locale, parts: string[]): ResolvedPath | null {
  if (parts.length !== 2) return null;
  const now = movedSubcategoryPath(locale, parts[0]!, parts[1]!);
  return now ? { kind: "redirect", to: localizePath(locale, now) } : null;
}

/**
 * Maps a public path to the internal route (`/<lang>/<dutch words>`), or to a
 * redirect when the URL is not the canonical one (e.g. `/nl/...`).
 */
export function resolvePublicPath(pathname: string): ResolvedPath {
  const parts = pathname.split("/").filter(Boolean);
  const head = parts[0];

  if (head === defaultLocale) {
    // "/nl/tuin" is not a public URL: Dutch has no prefix.
    return { kind: "redirect", to: "/" + parts.slice(1).join("/") };
  }

  if (head && isLocale(head)) {
    const moved = movedRedirect(head, parts.slice(1));
    if (moved) return moved;
    const [first, ...rest] = parts.slice(1);
    let internalFirst = first;
    if (first !== undefined) {
      const hit = (Object.keys(staticSegments) as StaticSegment[]).find((k) => staticSegments[k][head] === first);
      if (hit) internalFirst = hit;
      else if (first in staticSegments) {
        // "/en/winkelwagen": a Dutch word under /en is not a public URL — one address per page.
        return { kind: "redirect", to: localizePath(head, "/" + [first, ...rest].join("/")) };
      }
    }
    const internal = [internalFirst, ...rest].filter((p) => p !== undefined).join("/");
    return { kind: "rewrite", locale: head, internalPath: `/${head}${internal ? `/${internal}` : ""}` };
  }

  const moved = movedRedirect(defaultLocale, parts);
  if (moved) return moved;
  return { kind: "rewrite", locale: defaultLocale, internalPath: `/${defaultLocale}${pathname === "/" ? "" : pathname}` };
}
