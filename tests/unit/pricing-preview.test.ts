import { describe, expect, it } from "vitest";
import { advisedMarkupBp, breakdown, discountRoom, medianMarkupBp, priceArticle, priceEffect, rulesForGroup, sameMarkup, samePaymentCost, typicalArticle, type Article, type ArticleGroup, type Typed } from "@/lib/pricing/preview";
import { money } from "@/lib/money";
import { priceProduct } from "@/lib/pricing/rules";

const KEY = "wonen/opslag";
const OTHER = "tuin/meubels";
// cost, advised (excl. VAT, cents), VAT rate
const cheapAdvice: Article = [1000, 1100, 2100];
const typical: Article = [1000, 2000, 2100];
const dearAdvice: Article = [1000, 7000, 2100];
const groups: ArticleGroup[] = [
  { key: KEY, articles: [cheapAdvice, typical, dearAdvice] },
  { key: OTHER, articles: [typical] },
];
const saved: Typed = { def: "", pay: "0,00", per: {} };
const typed = (def: string, per: Record<string, string> = {}, pay = "0,00"): Typed => ({ def, per, pay });

describe("the effect of a price rule", () => {
  it("counts cheaper, dearer and unchanged with the shop's own price function", () => {
    // 30 %: € 13,00 excl. against advised € 11,00 / € 20,00 / € 70,00.
    expect(priceEffect(groups, saved, typed("30"))).toEqual({ total: 4, cheaper: 3, dearer: 1, same: 0 });
    expect(priceEffect(groups, saved, saved)).toEqual({ total: 4, cheaper: 0, dearer: 0, same: 4 });
  });

  it("follows the markup of a subcategory over the default", () => {
    expect(priceEffect(groups, saved, typed("30", { [OTHER]: "100" }))).toEqual({ total: 4, cheaper: 2, dearer: 1, same: 1 });
  });

  it("follows the floor", () => {
    // 0 % plus € 5,00 payment costs: every price is the floor, € 15,00 excl.
    expect(priceEffect(groups, saved, typed("0", {}, "5,00"))).toEqual({ total: 4, cheaper: 3, dearer: 1, same: 0 });
    expect(priceArticle(KEY, typical, rulesForGroup(typed("0", {}, "5,00"), KEY)!).listPrice.amount).toBe(1815);
  });

  it("gives nothing while a field is not valid", () => {
    for (const bad of [typed("12,"), typed("1001"), typed("x"), typed("", { [KEY]: "-5" }), typed("", {}, ""), typed("", {}, "101"), typed("x", { [KEY]: "10", [OTHER]: "10" })]) expect(priceEffect(groups, saved, bad)).toBeNull();
    expect(rulesForGroup(typed("x", { [KEY]: "10" }), KEY)).not.toBeNull();
    expect(rulesForGroup(typed("x"), KEY)).toBeNull();
  });
});

describe("from a saved rule to a typed one", () => {
  const before = typed("50", { [OTHER]: "100" }, "0,32");

  it("counts from what is saved, and a group with its own markup stays put", () => {
    expect(priceEffect(groups, before, typed("30", { [OTHER]: "100" }, "0,32"))).toEqual({ total: 4, cheaper: 3, dearer: 0, same: 1 });
  });

  it("sees the same value in another spelling as no change", () => {
    expect(priceEffect(groups, before, typed("50,0 %", { [OTHER]: " 100 " }, "0.32"))).toEqual({ total: 4, cheaper: 0, dearer: 0, same: 4 });
    for (const [a, b] of [["30", "30 %"], ["30,5", "30.5"], ["1", "1,00"], ["", " "]]) expect(sameMarkup(a, b)).toBe(true);
    expect(samePaymentCost("0.32", "0,32")).toBe(true);
    expect(sameMarkup("", "0")).toBe(false);
    expect(sameMarkup("12,", "12")).toBe(false);
  });
});

describe("a price taken apart", () => {
  it("adds up to the cent, also on the floor and at other rates", () => {
    for (const article of [typical, [1, 3, 2100], [333, 100, 900], [0, 0, 2100], [999, 999, 2100]] as Article[]) {
      for (const rules of [typed(""), typed("33,33"), typed("0", {}, "0,32")]) {
        const outcome = priceArticle(KEY, article, rulesForGroup(rules, KEY)!);
        const p = breakdown(article, outcome);
        expect(p.cost.amount + p.markup.amount + p.vat.amount).toBe(p.price.amount);
        expect(p.price).toEqual(outcome.listPrice);
        expect(p.markup.amount).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("gives the same price as priceProduct", () => {
    const rules = rulesForGroup(typed("30", {}, "0,32"), KEY)!;
    expect(priceArticle(KEY, typical, rules)).toEqual(priceProduct({ productId: "", categoryKey: "wonen", subcategoryKey: "opslag", costExcl: money(1000), advisedExcl: money(2000), vatRateBp: 2100 }, rules, [], new Date(0)));
  });

  it("knows the room for a discount, none on the floor", () => {
    expect(discountRoom(priceArticle(KEY, typical, rulesForGroup(typed("100"), KEY)!))).toEqual({ amount: money(1210), percent: 50 });
    expect(discountRoom(priceArticle(KEY, typical, rulesForGroup(typed("0"), KEY)!))).toEqual({ amount: money(0), percent: 0 });
  });
});

describe("the typical article", () => {
  const list = (articles: Article[]) => articles.map((article, i) => ({ id: `p${i}`, article }));

  it("is the one closest to the median markup, whatever the order", () => {
    expect(typicalArticle(list([cheapAdvice, dearAdvice, typical]))).toBe(2);
    expect(medianMarkupBp([cheapAdvice, typical, dearAdvice])).toBe(10_000);
  });

  it("takes the lowest id on a tie", () => {
    expect(typicalArticle([{ id: "b", article: typical }, { id: "a", article: typical }])).toBe(1);
  });

  it("never divides by a purchase price of zero", () => {
    const free: Article = [0, 500, 2100];
    expect(advisedMarkupBp(free)).toBeNull();
    expect(medianMarkupBp([free])).toBeNull();
    expect(typicalArticle(list([free, typical]))).toBe(1);
    expect(typicalArticle(list([free]))).toBe(0);
    expect(typicalArticle([])).toBeNull();
  });
});
