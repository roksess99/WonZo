// What a customer of a cancelled order is told about the money, in the mail
// and on the status page alike. Pure.

import { add, money, type Money } from "@/lib/money";
import type { PaymentStatus, RefundStatus } from "./states";

/**
 * The amount on its way back, "failed" when the provider refused it, or null
 * when the shop has nothing to pay back (after a chargeback the bank already
 * did). Never "€ 0.00 back".
 */
export type CancelledRefund = Money | "failed" | null;

export function cancelledRefund(refunds: readonly { status: RefundStatus; amount: Money }[], payment: PaymentStatus | null): CancelledRefund {
  const sum = refunds.filter((r) => r.status !== "FAILED").reduce((s, r) => add(s, r.amount), money(0));
  if (sum.amount > 0) return sum;
  if (payment === "CHARGED_BACK") return null;
  return refunds.some((r) => r.status === "FAILED") ? "failed" : null;
}
