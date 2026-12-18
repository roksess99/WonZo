// "More in {subcategory}" on a product page (WZ-5 I-1): which products sit next to this one.
// Pure, so the choice is tested here with our own catalogue; the mock has 1 to 3 products per subcategory.

import { describe, expect, it } from "vitest";
import { RELATED_COUNT, relatedProducts } from "@/lib/catalog/related";
import type { Product } from "@/lib/catalog/types";
import { money } from "@/lib/money";

function product(id: string, cents: number, over: Partial<Product> = {}): Product {
  return {
    id, source: "bigbuy", slug: `p-${id}`, name: `P ${id}`, brand: null, sku: `S${id}`, ean: null, price: money(cents), promotion: null,
    vatRateBasisPoints: 2100, availability: "in_stock", stock: 5, offerId: `${id}-1`,
    delivery: { minWorkingDays: 3, maxWorkingDays: 6, shipsFrom: "ES" }, shippingAlone: money(858), imageUrls: [],
    categoryKey: "wonen", subcategoryKey: "opslag", specs: [], description: [], safety: { manufacturer: null, warnings: [] }, addedAt: "2026-01-01",
    ...over,
  };
}

describe("relatedProducts", () => {
  const me = product("100", 2000);

  it("shows at most four, the closest in price first", () => {
    const catalog = [me, product("1", 9000), product("2", 2100), product("3", 1500), product("4", 2500), product("5", 1900), product("6", 100)];
    const out = relatedProducts(catalog, me);
    expect(RELATED_COUNT).toBe(4);
    // differences from € 20,00: 5 → 100, 2 → 100, 3 → 500, 4 → 500; id breaks both ties.
    expect(out.map((p) => p.id)).toEqual(["2", "5", "3", "4"]);
  });

  it("never contains the product itself", () => {
    expect(relatedProducts([me, product("1", 2000)], me).map((p) => p.id)).toEqual(["1"]);
  });

  it("only takes the same subcategory", () => {
    const catalog = [me, product("1", 2000, { subcategoryKey: "meubels" }), product("2", 2000)];
    expect(relatedProducts(catalog, me).map((p) => p.id)).toEqual(["2"]);
  });

  it("only takes products that are in stock", () => {
    const catalog = [me, product("1", 2000, { availability: "out_of_stock", stock: 0 }), product("2", 2000, { availability: "backorder" }), product("3", 2000)];
    expect(relatedProducts(catalog, me).map((p) => p.id)).toEqual(["3"]);
  });

  it("gives nothing without candidates, so the page shows no block", () => {
    expect(relatedProducts([me], me)).toEqual([]);
    expect(relatedProducts([], me)).toEqual([]);
  });

  it("is stable: the same catalogue in another order gives the same list, ties by number not by text", () => {
    const list = [product("9", 2000), product("10", 2000), product("2", 2000)];
    const a = relatedProducts([me, ...list], me).map((p) => p.id);
    const b = relatedProducts([...list].reverse().concat(me), me).map((p) => p.id);
    expect(a).toEqual(["2", "9", "10"]);
    expect(b).toEqual(a);
  });

  it("does not change the catalogue it is given", () => {
    const catalog = [product("3", 100), me, product("1", 2000)];
    const before = catalog.map((p) => p.id);
    relatedProducts(catalog, me);
    expect(catalog.map((p) => p.id)).toEqual(before);
  });
});
