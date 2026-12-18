// The shop's own introduction to a product, per language (user 2026-11-27,
// after the SEO audit: the product texts are the supplier's word for word,
// the same as in every other shop that sells them). Written by the owner in
// the panel (/beheer/productteksten), shown under the product name, and put
// first in the meta description and the markup. Kept apart from the
// catalogue tables: those are refilled every night (D-31), this is not.
// Since 2026-12-08 also the shop's own product name per language (user,
// after the content audit: some supplier names say nothing, such as
// "Koffer"). The catalogue puts it on the canonical Product
// (../catalog/provider.ts), so title, h1, cards, search, address, markup and
// the frozen order line all carry the same name. Server-side only.

import { appendAudit } from "@/lib/admin/audit";
import { getPool, hasDatabase, selectRows, toDbTime, withTransaction, type Queryable } from "@/lib/db";
import type { Locale } from "@/lib/i18n/config";
import { slugify } from "@/lib/text";
import type { Product } from "./types";

/** The column width (db/migrations/0014_product_texts.sql): long enough for a few sentences, short enough to stay an introduction. */
export const INTRO_MAX = 600;

/**
 * A text from the form: trimmed, line ends as \n, at most two newlines in a
 * row, no control characters. Empty is allowed: no introduction. undefined:
 * not acceptable (too long, or not text).
 */
export function parseIntro(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (/[\u0000-\u0009\u000b-\u001f\u007f]/.test(text)) return undefined;
  return [...text].length <= INTRO_MAX ? text : undefined;
}

/** The column width (db/migrations/0015_product_names.sql): a name, not a sentence. */
export const NAME_MAX = 120;

/**
 * A name from the form: one line, spaces collapsed, no control characters.
 * Empty is allowed: the supplier's name. undefined: not acceptable (too long,
 * not text, or nothing an address can be made of).
 */
export function parseName(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) return undefined;
  const name = value.replace(/\s+/g, " ").trim();
  if (!name) return "";
  // The name becomes the address (slug); one without letters or digits would give none.
  if (!slugify(name)) return undefined;
  return [...name].length <= NAME_MAX ? name : undefined;
}

/** The product under the shop's own name: the address follows the name, as for a supplier name (./bigbuy/map.ts). */
export function withOwnName<P extends Pick<Product, "id" | "name" | "slug">>(product: P, name: string | undefined): P {
  if (!name || name === product.name) return product;
  return { ...product, name, slug: `${slugify(name)}-${product.id}` };
}

/** A product id as the catalogue knows it: digits only (src/app/[lang]/product/[slug]/page.tsx). */
export const isProductId = (id: unknown): id is string => typeof id === "string" && /^\d{1,12}$/.test(id);

export type ProductTexts = { nl: string; en: string; nameNl: string; nameEn: string; version: number };

type Row = { intro_nl: string; intro_en: string; name_nl: string; name_en: string; version: number | string };

const COLUMNS = "intro_nl, intro_en, name_nl, name_en, version";

/** The texts of one product; no row is version 0 with empty texts. */
export async function loadProductTexts(db: Queryable, source: string, productId: string): Promise<ProductTexts> {
  const [r] = await selectRows<Row>(db, `SELECT ${COLUMNS} FROM product_texts WHERE source = ? AND product_id = ?`, [source, productId]);
  return r
    ? { nl: r.intro_nl, en: r.intro_en, nameNl: r.name_nl, nameEn: r.name_en, version: Number(r.version) }
    : { nl: "", en: "", nameNl: "", nameEn: "", version: 0 };
}

export type TextsPresent = { intro: Locale[]; name: boolean };

/** Which products have a text or an own name, for the list in the panel ("source:id" → what there is). */
export async function productsWithText(db: Queryable): Promise<Map<string, TextsPresent>> {
  const rows = await selectRows<{ source: string; product_id: string; intro_nl: string; intro_en: string; name_nl: string; name_en: string }>(
    db,
    "SELECT source, product_id, intro_nl, intro_en, name_nl, name_en FROM product_texts WHERE intro_nl <> '' OR intro_en <> '' OR name_nl <> '' OR name_en <> ''",
  );
  return new Map(
    rows.map((r) => [
      `${r.source}:${r.product_id}`,
      { intro: [...(r.intro_nl ? (["nl"] as const) : []), ...(r.intro_en ? (["en"] as const) : [])], name: Boolean(r.name_nl || r.name_en) },
    ]),
  );
}

export type OwnNames = { key: string; names: Map<string, { nl: string; en: string }> };

/** A key that changes with every save (each save raises a row's version), to know when to load the names again. */
export async function ownNamesKey(db: Queryable): Promise<string> {
  const [r] = await selectRows<{ n: number | string; v: number | string | null }>(db, "SELECT COUNT(*) AS n, SUM(version) AS v FROM product_texts");
  return `${Number(r?.n ?? 0)}:${Number(r?.v ?? 0)}`;
}

/** Every own name, keyed "source:id"; a language left empty keeps the supplier's name. */
export async function loadOwnNames(db: Queryable): Promise<OwnNames> {
  const key = await ownNamesKey(db);
  const rows = await selectRows<{ source: string; product_id: string; name_nl: string; name_en: string }>(
    db,
    "SELECT source, product_id, name_nl, name_en FROM product_texts WHERE name_nl <> '' OR name_en <> ''",
  );
  return { key, names: new Map(rows.map((r) => [`${r.source}:${r.product_id}`, { nl: r.name_nl, en: r.name_en }])) };
}

/**
 * The introduction for the product page, or null. Never breaks the page: a
 * database out of reach, or one before migration 0014, means no
 * introduction — the supplier's text is still there.
 */
export async function getProductIntro(locale: Locale, source: string, productId: string): Promise<string | null> {
  if (!hasDatabase) return mockIntro(locale, productId);
  try {
    const texts = await loadProductTexts(getPool(), source, productId);
    return texts[locale] || null;
  } catch (err) {
    const code = (err as { code?: unknown }).code;
    if (code !== "ER_NO_SUCH_TABLE") console.error("[catalog] product text", code ?? (err instanceof Error ? err.name : "unknown"));
    return null;
  }
}

/** The one product of the browser-test scenario "many" that has an own introduction (a copy of the shoe organiser, see provider.ts). */
const MANY_INTRO_ID = "2300103";
const MANY_INTRO: Record<Locale, string> = {
  nl: "Eigen inleiding van de winkel.\n\nTweede alinea van de inleiding.",
  en: "The shop's own introduction.\n\nSecond paragraph of the introduction.",
};

/**
 * Without a database there are no own texts, except in the test scenario "many" (CATALOG_MOCK_SCENARIO, only in the
 * browser tests): there one product has an introduction, so the order of the product page can be tested.
 * The plain mock and the database route are unchanged.
 */
function mockIntro(locale: Locale, productId: string): string | null {
  return process.env.CATALOG_MOCK_SCENARIO === "many" && productId === MANY_INTRO_ID ? MANY_INTRO[locale] : null;
}

export type SaveTextsResult = { ok: true; changed: boolean; version: number } | { ok: false; error: "too-long" | "name" | "changed" };

/**
 * Save both languages at once, only on the version the form showed (two
 * screens at the same time never overwrite each other quietly), with an
 * audit line in the same transaction. The caller checks the permission and
 * that the product exists.
 */
export async function saveProductTexts(input: {
  source: string;
  productId: string;
  nl: unknown;
  en: unknown;
  /** Left out: the names stay as they are (only the introduction is saved). */
  nameNl?: unknown;
  nameEn?: unknown;
  expectedVersion: number;
  actor: string;
  now?: Date;
}): Promise<SaveTextsResult> {
  const nl = parseIntro(input.nl);
  const en = parseIntro(input.en);
  if (nl === undefined || en === undefined) return { ok: false, error: "too-long" };
  const nameNl = input.nameNl === undefined ? undefined : parseName(input.nameNl);
  const nameEn = input.nameEn === undefined ? undefined : parseName(input.nameEn);
  if ((input.nameNl !== undefined && nameNl === undefined) || (input.nameEn !== undefined && nameEn === undefined)) return { ok: false, error: "name" };
  const now = input.now ?? new Date();
  return withTransaction(async (conn): Promise<SaveTextsResult> => {
    const [cur] = await selectRows<Row>(conn, `SELECT ${COLUMNS} FROM product_texts WHERE source = ? AND product_id = ? FOR UPDATE`, [input.source, input.productId]);
    const before = cur ? { nl: cur.intro_nl, en: cur.intro_en, nameNl: cur.name_nl, nameEn: cur.name_en } : { nl: "", en: "", nameNl: "", nameEn: "" };
    const version = cur ? Number(cur.version) : 0;
    if (version !== input.expectedVersion) return { ok: false, error: "changed" };
    const after = { nl, en, nameNl: nameNl ?? before.nameNl, nameEn: nameEn ?? before.nameEn };
    if (before.nl === after.nl && before.en === after.en && before.nameNl === after.nameNl && before.nameEn === after.nameEn) return { ok: true, changed: false, version };
    const next = version + 1;
    await conn.query(
      `INSERT INTO product_texts (source, product_id, intro_nl, intro_en, name_nl, name_en, version, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE intro_nl = VALUES(intro_nl), intro_en = VALUES(intro_en), name_nl = VALUES(name_nl), name_en = VALUES(name_en),
         version = VALUES(version), updated_at = VALUES(updated_at), updated_by = VALUES(updated_by)`,
      [input.source, input.productId, after.nl, after.en, after.nameNl, after.nameEn, next, toDbTime(now), input.actor.slice(0, 60)],
    );
    // The whole text before and after: shop copy, no personal data, and the only way back to an earlier version.
    await appendAudit(conn, { actor: input.actor, action: "product.text-changed", objectType: "product", objectId: `${input.source}:${input.productId}`, before, after }, now);
    return { ok: true, changed: true, version: next };
  });
}
