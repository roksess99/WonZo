// A product that ran out of stock keeps its page as "sold out" for 30 days
// after it was last sellable (D-02 rule 5, user 2026-12-08), against the test
// database: which rows the lookup finds. Whether the rule still holds is
// toSoldOutProduct's job (tests/unit/catalog-sync.test.ts).

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPool } from "@/lib/db";
import { loadSoldOutRecord, SOLD_OUT_DAYS } from "@/lib/catalog/bigbuy/read";

const base = 990_000_000 + (Date.now() % 100_000) * 10;
const ids = { recent: base + 1, old: base + 2, otherReason: base + 3, sellable: base + 4, never: base + 5 };

async function insert(id: number, sellable: 0 | 1, reasons: string[], lastSellableDaysAgo: number | null) {
  await getPool().query(
    `INSERT INTO catalog_products (source, product_id, sku, taxonomy_id, cost_cents, advised_cents, tax_rate, condition_code, active, added_at,
                                   sellable, exclusion_reasons, evaluated_at, last_sellable_at)
     VALUES ('bigbuy', ?, ?, 1, 100, 200, 21, 'NEW', 1, '2026-01-01', ?, ?, NOW(3), ${lastSellableDaysAgo === null ? "NULL" : "NOW(3) - INTERVAL ? DAY"})`,
    [id, `T${id}`, sellable, JSON.stringify(reasons), ...(lastSellableDaysAgo === null ? [] : [lastSellableDaysAgo])],
  );
}

beforeAll(async () => {
  await insert(ids.recent, 0, ["geen voorraad"], 3);
  await insert(ids.old, 0, ["geen voorraad"], SOLD_OUT_DAYS + 1);
  await insert(ids.otherReason, 0, ["geen voorraad", "geen GPSR-gegevens"], 3);
  await insert(ids.sellable, 1, [], 0);
  await insert(ids.never, 0, ["geen voorraad"], null);
});

afterAll(async () => {
  await getPool().query("DELETE FROM catalog_products WHERE source = 'bigbuy' AND product_id IN (?)", [Object.values(ids)]);
  await getPool().end();
});

describe("the sold-out lookup", () => {
  it("finds a product refused for stock alone, sellable within the last 30 days", async () => {
    expect((await loadSoldOutRecord(ids.recent))?.product.id).toBe(ids.recent);
  });

  it("not after 30 days, not for another reason as well, not when it is sellable, and not without a known date", async () => {
    for (const id of [ids.old, ids.otherReason, ids.sellable, ids.never]) expect(await loadSoldOutRecord(id)).toBeNull();
  });
});
