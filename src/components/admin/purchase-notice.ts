// What the order page says above the buttons about a purchase that needs the
// owner (WZ-7). The same cases and texts as "Vraagt aandacht", but from the
// order that is already loaded. Pure.

import type { AdminMessages } from "@/lib/admin/messages";
import { formatMoney, type Money } from "@/lib/money";
import { increasePercent, RETRY_FOR_MS } from "@/lib/orders/supplier-states";
import { interpolate } from "@/lib/text";
import { shortDate } from "./format";

export type PurchaseFacts = {
  status: string;
  blockedReason: string | null;
  expectedCost: Money;
  checkedProducts: Money | null;
  firstFailedAt: Date | null;
  gaveUpAt: Date | null;
  lastError: string | null;
};

/** Why nothing is ordered right now, whatever the owner is asked to choose. */
export type Waiting = "held" | "off" | null;

export const waitingFor = (held: boolean, orderingOff: boolean): Waiting => (held ? "held" : orderingOff ? "off" : null);

/** The end of the 24 hours, only while it still lies ahead. */
export const retryUntil = (until: Date, now: Date): Date | null => (until > now ? until : null);

export type PurchaseNotice =
  | { kind: "unknown"; off: boolean }
  | { kind: "blocked"; expected: Money; checked: Money; waiting: Waiting }
  | { kind: "gave-up"; error: string; waiting: Waiting }
  /** No `until` once the 24 hours are over: one more attempt is left, whenever it runs. */
  | { kind: "failing"; error: string; until: Date | null }
  | { kind: "failing-off"; error: string };

export function purchaseNotice(p: PurchaseFacts, held: boolean, orderingOff: boolean, now: Date): PurchaseNotice | null {
  // First: an order that may be at the supplier must never be ordered again.
  if (p.status === "UNKNOWN") return { kind: "unknown", off: orderingOff };
  if (p.status !== "DRAFT" && p.status !== "REJECTED") return null;
  if (p.blockedReason === "PRICE_INCREASE" && p.checkedProducts) return { kind: "blocked", expected: p.expectedCost, checked: p.checkedProducts, waiting: waitingFor(held, orderingOff) };
  if (p.gaveUpAt) return { kind: "gave-up", error: p.lastError ?? "", waiting: waitingFor(held, orderingOff) };
  // Held: nothing is tried, so nothing may say that it will be.
  if (!p.firstFailedAt || held) return null;
  const error = p.lastError ?? "";
  return orderingOff ? { kind: "failing-off", error } : { kind: "failing", error, until: retryUntil(new Date(p.firstFailedAt.getTime() + RETRY_FOR_MS), now) };
}

export function purchaseNoticeText(n: PurchaseNotice, reference: string, m: AdminMessages): { title: string; text?: string; detail?: string } {
  const a = m.attention;
  const chosen = (action: string, waiting: Waiting) => (waiting ? `${action} ${waiting === "held" ? m.order.purchaseNothingHeld : m.order.purchaseNothingOff}` : action);
  /** What the supplier said, word for word, under what to do about it. */
  const said = (error: string) => (error ? interpolate(a.purchaseError, { error }) : undefined);
  switch (n.kind) {
    case "unknown":
      return { title: interpolate(a.purchaseUnknown, { reference }), text: n.off ? m.order.purchaseUnknownOff : a.purchaseUnknownAction };
    case "blocked":
      return {
        title: interpolate(a.purchaseBlocked, { reference, checked: formatMoney(n.checked), expected: formatMoney(n.expected), percent: increasePercent(n.expected.amount, n.checked.amount) }),
        text: chosen(a.purchaseBlockedAction, n.waiting),
      };
    case "gave-up":
      return { title: a.purchaseGaveUp, text: chosen(a.purchaseGaveUpAction, n.waiting), detail: said(n.error) };
    case "failing":
      return { title: a.purchaseFailing, text: n.until ? interpolate(a.purchaseFailingAction, { until: shortDate(n.until) }) : a.purchaseFailingPastAction, detail: said(n.error) };
    case "failing-off":
      return { title: m.order.purchaseFailingOff, text: m.order.purchaseFailingOffAction, detail: said(n.error) };
  }
}
