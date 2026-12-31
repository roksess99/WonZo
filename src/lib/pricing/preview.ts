// What the price screen shows before anything is saved (WZ-8): per article what
// a rule does to the price, how many get cheaper or dearer, a typical article
// to show it on, and a price taken apart. Every amount comes from
// priceProduct, the same function the shop prices with; nothing here prices on
// its own. Without promotions: these are list prices. Pure.

import { money, type Money } from "@/lib/money";
import { parseEuro, parsePercent } from "./input";
import { MAX_MARKUP_BP, priceProduct, type PriceOutcome, type PriceRules } from "./rules";
import { exclusive } from "./vat";

/** One article, as compact as priceProduct allows: purchase and advised price (cents, excl. VAT) and the VAT rate. */
export type Article = readonly [cost: number, advised: number, vatRateBp: number];

export type ArticleGroup = { key: string; articles: readonly Article[] };

const NOW = new Date(0);

export function priceArticle(groupKey: string, [cost, advised, vatRateBp]: Article, rules: PriceRules): PriceOutcome {
  const [categoryKey, subcategoryKey] = groupKey.split("/");
  return priceProduct({ productId: "", categoryKey, subcategoryKey, costExcl: money(cost), advisedExcl: money(advised), vatRateBp }, rules, [], NOW);
}

/** The markup inside the advised price. Unknown for an article that costs nothing: there is nothing to divide by. */
export const advisedMarkupBp = ([cost, advised]: Article): number | null => (cost > 0 ? Math.round(((advised - cost) * 10_000) / cost) : null);

export function medianMarkupBp(articles: readonly Article[]): number | null {
  const sorted = articles.map(advisedMarkupBp).filter((x) => x !== null).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const half = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[half] : Math.round((sorted[half - 1] + sorted[half]) / 2);
}

/** The article closest to the median of its list; on a tie the lowest id, so the same list always shows the same one. */
export function typicalArticle(list: readonly { id: string; article: Article }[]): number | null {
  const median = medianMarkupBp(list.map((x) => x.article));
  const distance = (a: Article) => {
    const bp = advisedMarkupBp(a);
    return bp === null || median === null ? Number.MAX_SAFE_INTEGER : Math.abs(bp - median);
  };
  let best: number | null = null;
  list.forEach((x, i) => {
    if (best === null) return void (best = i);
    const d = distance(x.article) - distance(list[best].article);
    if (d < 0 || (d === 0 && x.id < list[best].id)) best = i;
  });
  return best;
}

/** What typed text means: null is "empty", undefined is not a value the server would take. */
export function typedMarkup(text: string): number | null | undefined {
  const bp = parsePercent(text);
  return typeof bp === "number" && bp > MAX_MARKUP_BP ? undefined : bp;
}

export function typedPaymentCost(text: string): number | undefined {
  const cents = parseEuro(text);
  return cents !== undefined && cents > 10_000 ? undefined : cents;
}

export type Typed = { def: string; pay: string; per: Record<string, string> };

// By value, not by text: "30", "30,0" and "30 %" are one markup. Text that is not a value only equals itself.
function sameValue(a: string, b: string, read: (text: string) => number | null | undefined): boolean {
  const value = read(a);
  return value === undefined ? a.trim() === b.trim() : value === read(b);
}
export const sameMarkup = (a: string, b: string) => sameValue(a, b, typedMarkup);
export const samePaymentCost = (a: string, b: string) => sameValue(a, b, typedPaymentCost);

/** The rules for one group as typed, or null while a field that counts for it is not valid. */
export function rulesForGroup({ def, pay, per }: Typed, key: string): PriceRules | null {
  const own = typedMarkup(per[key] ?? "");
  const fallback = typedMarkup(def);
  const paymentCostCents = typedPaymentCost(pay);
  if (own === undefined || paymentCostCents === undefined || (own === null && fallback === undefined)) return null;
  return { defaultMarkupBp: fallback ?? null, paymentCostCents, markups: new Map(own === null ? [] : [[key, own]]) };
}

export type Effect = { total: number; cheaper: number; dearer: number; same: number };

/** For the whole shop; null as long as any field is not valid. */
export function priceEffect(groups: readonly ArticleGroup[], before: Typed, after: Typed): Effect | null {
  if (typedMarkup(after.def) === undefined) return null;
  const effect = { total: 0, cheaper: 0, dearer: 0, same: 0 };
  for (const g of groups) {
    const from = rulesForGroup(before, g.key);
    const to = rulesForGroup(after, g.key);
    if (!from || !to) return null;
    for (const article of g.articles) {
      const difference = priceArticle(g.key, article, to).listPrice.amount - priceArticle(g.key, article, from).listPrice.amount;
      effect.total++;
      effect[difference < 0 ? "cheaper" : difference > 0 ? "dearer" : "same"]++;
    }
  }
  return effect;
}

/** Purchase + markup + VAT = what the customer pays, to the cent. */
export function breakdown([cost, , vatRateBp]: Article, outcome: PriceOutcome): { cost: Money; markup: Money; vat: Money; price: Money } {
  const price = outcome.listPrice.amount;
  const excl = exclusive(price, vatRateBp);
  return { cost: money(cost), markup: money(excl - cost), vat: money(price - excl), price: money(price) };
}

/** The largest discount on this article before the floor stops it: in money and in whole percent, rounded down. */
export function discountRoom({ listPrice, floor }: PriceOutcome): { amount: Money; percent: number } {
  const room = Math.max(listPrice.amount - floor.amount, 0);
  return { amount: money(room), percent: listPrice.amount > 0 ? Math.floor((room * 100) / listPrice.amount) : 0 };
}
