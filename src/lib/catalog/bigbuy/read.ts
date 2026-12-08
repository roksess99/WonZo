// The shop's view of the catalog copy: the sellable products, mapped to the
// canonical Product with the same code as the mock (D-31), in ../provider.ts.

import { fromDbTime, getPool, selectRows, type Queryable } from "@/lib/db";
import type { SupplierRecord } from "./map";
import { toSupplierRecord } from "./records";
import { NO_STOCK } from "../selection";
import { loadCatalogRows, loadTaxonomyTree, SOURCE } from "./store";

/** The id of the last finished refresh; changes when the copy changes. null = no refresh finished yet. */
export async function catalogVersion(): Promise<number | null> {
  const [row] = await selectRows<{ id: number | null }>(getPool(), "SELECT MAX(id) AS id FROM catalog_sync_runs WHERE status = 'ok'");
  return row?.id === null || row?.id === undefined ? null : Number(row.id);
}

/**
 * Every product the last refresh marked sellable, as supplier records in both
 * languages. The selection rule and the price rule run again on them
 * (./map.ts): a product the rule refuses never reaches a page, whatever the
 * flag says.
 */
export async function loadDatabaseRecords(): Promise<SupplierRecord[]> {
  const pool = getPool();
  const ids = (await selectRows<{ product_id: number }>(pool, "SELECT product_id FROM catalog_products WHERE source = ? AND sellable = 1 ORDER BY product_id", [SOURCE])).map(
    (r) => Number(r.product_id),
  );
  const rows = await loadCatalogRows(pool, ids, { descriptions: true, images: true, tree: await loadTaxonomyTree(pool) });
  return rows.map(toSupplierRecord);
}

/** How long a product that ran out of stock keeps its page as "sold out" (user 2026-12-08). After that: 404. */
export const SOLD_OUT_DAYS = 30;

/**
 * One product that the last refresh refused for lack of stock alone, and that
 * was still sellable within SOLD_OUT_DAYS, as a supplier record. null: none
 * such. ./map.ts (toSoldOutProduct) checks the rule again: the stored reasons
 * decide nothing on their own.
 */
export async function loadSoldOutRecord(productId: number, db: Queryable = getPool()): Promise<SupplierRecord | null> {
  const found = await selectRows<{ product_id: number }>(
    db,
    `SELECT product_id FROM catalog_products
      WHERE source = ? AND product_id = ? AND sellable = 0
        AND JSON_LENGTH(exclusion_reasons) = 1 AND JSON_UNQUOTE(JSON_EXTRACT(exclusion_reasons, '$[0]')) = ?
        AND last_sellable_at >= NOW(3) - INTERVAL ? DAY`,
    [SOURCE, productId, NO_STOCK, SOLD_OUT_DAYS],
  );
  if (!found.length) return null;
  const [rows] = await loadCatalogRows(db, [productId], { descriptions: true, images: true, tree: await loadTaxonomyTree(db) });
  return rows ? toSupplierRecord(rows) : null;
}

/**
 * When each sellable product's page last changed in a way a visitor sees,
 * keyed by product id: its name or description, its shipping costs, its
 * selling price (price_history, a row per change, also the first one) and our
 * own introduction. Not catalog_products.updated_at: every refresh writes
 * seen_run_id there, so it moves every night for every product. Not the stock
 * count either: the page shows only "in stock". A product without any of
 * these dates is left out (its sitemap entry gets no lastmod). Photos have no
 * date of their own and are not counted.
 */
export async function loadLastModified(db: Queryable = getPool()): Promise<Map<string, Date>> {
  const rows = await selectRows<{ product_id: number | string; t: string | null }>(
    db,
    `SELECT p.product_id,
            NULLIF(GREATEST(
              COALESCE((SELECT MAX(t.updated_at) FROM catalog_texts t WHERE t.source = p.source AND t.product_id = p.product_id), '1970-01-01'),
              COALESCE((SELECT s.updated_at FROM catalog_shipping s WHERE s.source = p.source AND s.sku = p.sku), '1970-01-01'),
              COALESCE((SELECT MAX(h.from_at) FROM price_history h WHERE h.source = p.source AND h.product_id = CAST(p.product_id AS CHAR)), '1970-01-01'),
              COALESCE((SELECT x.updated_at FROM product_texts x WHERE x.source = p.source AND x.product_id = CAST(p.product_id AS CHAR)), '1970-01-01')
            ), '1970-01-01') AS t
       FROM catalog_products p
      WHERE p.source = ? AND p.sellable = 1`,
    [SOURCE],
  );
  const out = new Map<string, Date>();
  for (const r of rows) {
    if (!r.t) continue;
    const at = fromDbTime(r.t);
    if (!Number.isNaN(at.getTime())) out.set(String(r.product_id), at);
  }
  return out;
}

/**
 * The window a finished round covers, for IndexNow: from the end of the
 * previous successful round to the end of this one. `from` is null when this
 * was the first.
 */
export async function runWindow(runId: number, db: Queryable = getPool()): Promise<{ from: Date | null; to: Date } | null> {
  const [row] = await selectRows<{ to_t: string | null; from_t: string | null }>(
    db,
    `SELECT r.finished_at AS to_t,
            (SELECT MAX(p.finished_at) FROM catalog_sync_runs p WHERE p.status = 'ok' AND p.id < r.id) AS from_t
       FROM catalog_sync_runs r WHERE r.id = ? AND r.status = 'ok'`,
    [runId],
  );
  if (!row?.to_t) return null;
  return { from: row.from_t ? fromDbTime(row.from_t) : null, to: fromDbTime(row.to_t) };
}
