// The other reasons an order stands in "Vraagt aandacht" (mail, invoice,
// refunds, a payment the order did not take), said at the top of the order page
// too (WZ-7). The same cases as `attentionItems`, from the order that is
// already loaded — except a credit note missing for a return: the order does
// not say which return a credit note belongs to. Pure.

import type { AdminMessages } from "@/lib/admin/messages";
import type { AdminOrder } from "@/lib/admin/orders";
import { formatMoney, money } from "@/lib/money";
import { interpolate } from "@/lib/text";

export type Problem = { key: string; title: string; text: string; detail?: string };

/** As long as the overview waits before an unanswered refund counts. */
const UNANSWERED_AFTER_MS = 10 * 60_000;

type Facts = Pick<AdminOrder, "status" | "holdReason" | "payments" | "refunds" | "failedMails">;

export function orderProblems(order: Facts, now: Date, m: AdminMessages): Problem[] {
  const a = m.attention;
  const kinds = a.mailKinds as Record<string, string>;
  const problems: Problem[] = order.failedMails.map((x) => {
    const invoice = x.kind === "invoice";
    return {
      key: `mail-${x.id}`,
      title: invoice ? a.invoiceFailed : interpolate(a.mailFailed, { kind: kinds[x.kind] ?? x.kind }),
      text: invoice ? a.invoiceFailedAction : a.mailFailedAction,
      detail: x.error ? interpolate(invoice ? a.invoiceError : a.mailError, { error: x.error }) : undefined,
    };
  });

  // A held order is explained by its hold.
  if (order.holdReason === null) {
    const unpaid = ["CANCELLED", "PENDING_PAYMENT", "PAYMENT_FAILED"].includes(order.status);
    order.payments.forEach((p, i) => {
      if (p.status !== "PAID") return;
      // Payments come oldest first: the first paid one is the one the order took.
      if (!unpaid && !order.payments.slice(0, i).some((x) => x.status === "PAID" || x.status === "CHARGED_BACK")) return;
      const open = order.refunds.filter((r) => r.paymentId === p.id && r.status !== "FAILED").reduce((left, r) => left - r.amount.amount, p.amount.amount);
      if (open <= 0) return;
      problems.push({ key: `paid-${p.id}`, title: interpolate(a.paidNotAccepted, { amount: formatMoney(money(open)), status: m.status[order.status].toLowerCase() }), text: a.paidNotAcceptedAction });
    });
  }

  for (const r of order.refunds) {
    const amount = formatMoney(r.amount);
    // A failed refund stays work until a newer one on the same payment replaces it.
    if (r.status === "FAILED" && !order.refunds.some((x) => x.paymentId === r.paymentId && x.createdAt > r.createdAt)) {
      problems.push({ key: `refund-${r.id}`, title: interpolate(a.refundFailed, { amount }), text: a.refundFailedAction });
    } else if (r.status === "UNKNOWN" && now.getTime() - r.createdAt.getTime() > UNANSWERED_AFTER_MS) {
      problems.push({ key: `refund-${r.id}`, title: interpolate(a.refundUnknown, { amount }), text: a.refundUnknownAction });
    }
  }
  return problems;
}
