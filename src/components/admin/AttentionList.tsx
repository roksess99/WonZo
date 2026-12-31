import Link from "next/link";
import type { AdminMessages } from "@/lib/admin/messages";
import type { AttentionItem } from "@/lib/admin/orders";
import { formatMoney } from "@/lib/money";
import { shortDate } from "./format";
import { purchaseNoticeText, retryUntil, waitingFor, type PurchaseNotice } from "./purchase-notice";
import { buttonClass, EmptyState } from "./ui";
import { refundClock, refundDeadline } from "@/lib/returns/amount";
import { interpolate } from "@/lib/text";

export function holdText(m: AdminMessages, reason: string): { what: string; todo?: string } {
  const known = m.holds as Record<string, string>;
  return { what: known[reason] ?? interpolate(m.holds.unknown, { reason }), todo: known[`${reason}Action`] };
}

type Purchase = Extract<AttentionItem, { kind: "purchase-blocked" | "purchase-failing" | "purchase-gave-up" | "purchase-unknown" }>;

/** The same words as on the order page, so the overview never promises what that page denies. */
function purchase(item: Purchase, held: boolean, orderingOff: boolean, now: Date): PurchaseNotice {
  switch (item.kind) {
    case "purchase-blocked":
      return { kind: "blocked", expected: item.expected, checked: item.checked, waiting: waitingFor(held, orderingOff) };
    case "purchase-failing":
      return orderingOff ? { kind: "failing-off", error: item.error } : { kind: "failing", error: item.error, until: retryUntil(item.until, now) };
    case "purchase-gave-up":
      return { kind: "gave-up", error: item.error, waiting: waitingFor(held, orderingOff) };
    case "purchase-unknown":
      return { kind: "unknown", off: orderingOff };
  }
}

function describe(item: AttentionItem, m: AdminMessages, now: Date, held: boolean, orderingOff: boolean): { title: string; todo?: string; detail?: string; deadline?: { text: string; late: boolean } } {
  const prefixed = (text: string) => interpolate(m.attention.withReference, { reference: item.reference, text });
  switch (item.kind) {
    case "hold": {
      const h = holdText(m, item.holdReason);
      return { title: interpolate(m.attention.hold, { reference: item.reference, reason: h.what }), todo: h.todo };
    }
    case "paid-not-accepted":
      return { title: prefixed(interpolate(m.attention.paidNotAccepted, { amount: formatMoney(item.open), status: m.status[item.status].toLowerCase() })), todo: m.attention.paidNotAcceptedAction };
    case "return-waiting": {
      // The same words as on the return's card: an expired term is said as expired.
      const late = refundClock(item.requestedAt, now) === "late";
      return {
        title: interpolate(item.returnStatus === "REQUESTED" ? m.attention.returnRequested : m.attention.returnReceived, { number: item.returnNumber, reference: item.reference, amount: formatMoney(item.max) }),
        todo: item.returnStatus === "REQUESTED" ? m.attention.returnRequestedAction : m.attention.returnReceivedAction,
        deadline: { text: interpolate(late ? m.returns.refundByLate : m.returns.refundBy, { date: shortDate(refundDeadline(item.requestedAt)) }), late },
      };
    }
    case "return-credit-missing":
      return { title: interpolate(m.attention.returnCreditMissing, { number: item.returnNumber, reference: item.reference }), todo: m.attention.returnCreditMissingAction };
    case "refund-failed":
      return { title: prefixed(interpolate(m.attention.refundFailed, { amount: formatMoney(item.amount) })), todo: m.attention.refundFailedAction };
    case "purchase-blocked":
    case "purchase-failing":
    case "purchase-gave-up":
    case "purchase-unknown": {
      const notice = purchase(item, held, orderingOff, now);
      const { title, text, detail } = purchaseNoticeText(notice, item.reference, m);
      // The titles about a failure carry no order number; the others do.
      return { title: notice.kind === "blocked" || notice.kind === "unknown" ? title : prefixed(title), todo: text, detail };
    }
    case "mail-failed":
      return {
        title: prefixed(interpolate(m.attention.mailFailed, { kind: (m.attention.mailKinds as Record<string, string>)[item.mailKind] ?? item.mailKind })),
        todo: m.attention.mailFailedAction,
        detail: item.error ? interpolate(m.attention.mailError, { error: item.error }) : undefined,
      };
    case "invoice-failed":
      return { title: prefixed(m.attention.invoiceFailed), todo: m.attention.invoiceFailedAction, detail: item.error ? interpolate(m.attention.invoiceError, { error: item.error }) : undefined };
    case "refund-unknown":
      return { title: prefixed(interpolate(m.attention.refundUnknown, { amount: formatMoney(item.amount) })), todo: m.attention.refundUnknownAction };
  }
}

/** Every line says what is wrong and what to do (docs/BEHEER.md § Dashboard). Empty in a healthy shop. */
export function AttentionList({ items, m, now, orderingOff }: { items: AttentionItem[]; m: AdminMessages; now: Date; orderingOff: boolean }) {
  if (!items.length) return <EmptyState>{m.dashboard.attentionEmpty}</EmptyState>;
  // Only on the screen: what is past its term comes first, the rest keeps its order.
  const late = (item: AttentionItem) => item.kind === "return-waiting" && refundClock(item.requestedAt, now) === "late";
  const shown = [...items].sort((a, b) => Number(late(b)) - Number(late(a)));
  return (
    <ul className="flex flex-col divide-y divide-line">
      {shown.map((item, i) => {
        // A held order has its own line in this list.
        const held = items.some((x) => x.kind === "hold" && x.orderId === item.orderId);
        const d = describe(item, m, now, held, orderingOff);
        const onReturns = item.kind === "return-waiting" || item.kind === "return-credit-missing";
        return (
          <li key={`${item.kind}-${item.orderId}-${i}`} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex min-w-0 flex-col gap-1 break-words">
              <p className="font-medium">{d.title}</p>
              {d.todo ? <p className="text-body-sm text-muted">{d.todo}</p> : null}
              {d.detail ? <p className="text-body-sm text-muted">{d.detail}</p> : null}
              {d.deadline ? <p className={`text-body-sm ${d.deadline.late ? "font-medium text-danger" : "text-muted"}`}>{d.deadline.text}</p> : null}
            </div>
            <Link href={`/beheer/bestellingen/${item.orderId}${onReturns ? "#returns" : ""}`} className={`${buttonClass("secondary")} sm:shrink-0`}>
              {interpolate(m.dashboard.openOrder, { reference: item.reference })}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
