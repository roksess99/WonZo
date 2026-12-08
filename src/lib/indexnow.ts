// IndexNow (indexnow.org): tells Bing, Yandex, Naver and Seznam which pages
// changed, so they fetch them sooner. Google does not use it; for Google the
// sitemap's lastmod does that work (technical audit 2026-12-08).
//
// What leaves the shop: our host, the key (public by design: it is served at
// /indexnow.txt so the engine can check we own the host) and public page
// URLs. No personal data. Off unless INDEXNOW_KEY is set, and only sent in
// production (D-39).

import type { Product } from "@/lib/catalog/types";
import { locales, type Locale } from "@/lib/i18n/config";
import { localizePath } from "@/lib/i18n/paths";

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

/** Where the key file is served (src/app/indexnow.txt/route.ts); IndexNow allows any path on the host via keyLocation. */
export const KEY_PATH = "/indexnow.txt";

/** At most this many URLs in one request (IndexNow: 10 000). */
const BATCH = 10_000;

/**
 * INDEXNOW_KEY, checked when the code loads (.claude/rules/beveiliging.md §
 * Secrets: validate at start-up). Empty: IndexNow is off. IndexNow asks for
 * 8 to 128 characters: letters, digits and dashes.
 */
export function parseIndexNowKey(value: string | undefined): string | null {
  const key = (value ?? "").trim();
  if (!key) return null;
  if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) throw new Error("INDEXNOW_KEY must be 8 to 128 letters, digits or dashes (indexnow.org). Leave it empty to turn IndexNow off.");
  return key;
}

export const indexNowKey = parseIndexNowKey(process.env.INDEXNOW_KEY);

export type IndexNowResult = { status: "off" } | { status: "nothing" } | { status: "sent"; urls: number; httpStatus: number[] } | { status: "failed"; urls: number; error: string };

/**
 * Sends the URLs in batches. A failure is reported, never thrown: IndexNow
 * only speeds up crawling, and the next round or the sitemap catches up.
 * `fetcher` is injectable for tests; the real one has a 10 s timeout.
 */
export async function submitToIndexNow(
  urls: string[],
  opts: { key: string | null; base: URL; fetcher?: typeof fetch },
): Promise<IndexNowResult> {
  if (!opts.key) return { status: "off" };
  // Only our own host: IndexNow refuses a list with another host anyway.
  const own = [...new Set(urls)].filter((u) => new URL(u).host === opts.base.host);
  if (!own.length) return { status: "nothing" };
  const fetcher = opts.fetcher ?? fetch;
  const httpStatus: number[] = [];
  try {
    for (let i = 0; i < own.length; i += BATCH) {
      const res = await fetcher(INDEXNOW_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ host: opts.base.host, key: opts.key, keyLocation: new URL(KEY_PATH, opts.base).toString(), urlList: own.slice(i, i + BATCH) }),
        signal: AbortSignal.timeout(10_000),
      });
      httpStatus.push(res.status);
    }
    return { status: "sent", urls: own.length, httpStatus };
  } catch (err) {
    return { status: "failed", urls: own.length, error: err instanceof Error ? err.name : "unknown" };
  }
}

/**
 * The product pages, in both languages, whose visible content changed in the
 * window (from, to] (lastmod, src/lib/catalog/bigbuy/read.ts). The windows of
 * two rounds touch, so every change is sent once. No `from` (the first round
 * ever): nothing; the sitemap introduces the shop.
 */
export function changedProductUrls(
  catalogs: Partial<Record<Locale, Product[]>>,
  lastModified: ReadonlyMap<string, Date>,
  window: { from: Date | null; to: Date },
  base: URL,
): string[] {
  const { from, to } = window;
  if (!from) return [];
  const urls: string[] = [];
  for (const l of locales) {
    for (const p of catalogs[l] ?? []) {
      const at = lastModified.get(p.id);
      if (at && at > from && at <= to) urls.push(new URL(localizePath(l, `/product/${p.slug}`), base).toString());
    }
  }
  return urls;
}
