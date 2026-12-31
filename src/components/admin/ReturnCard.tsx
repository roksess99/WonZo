import Link from "next/link";
import type { AdminMessages } from "@/lib/admin/messages";
import { formatMoney } from "@/lib/money";
import type { ReturnRow } from "@/lib/returns";
import { refundClock, refundDeadline } from "@/lib/returns/amount";
import { interpolate } from "@/lib/text";
import { shortDate } from "./format";
import { ReturnActions } from "./ReturnActions";
import { Disclosure, linkClass, StatusBadge, toneOf } from "./ui";

/** One return: what comes back, why, the maximum, and what the admin can do now (D-09). */
export function ReturnCard({ r, m, canAct, canRefund, showOrder, now }: { r: ReturnRow; m: AdminMessages; canAct: boolean; canRefund: boolean; showOrder: boolean; now: Date }) {
  const rm = m.returns;
  const open = r.status === "REQUESTED" || r.status === "RECEIVED";
  const clock = refundClock(r.requestedAt, now);
  // What the supplier does with it (BigBuy, 2026-10-22, docs/api/VRAGEN.md vraag 16): the admin's part there.
  const supplierText = (
    <ul className="flex flex-col gap-1">
      {[...new Set(r.lines.map((l) => l.reason))].map((reason) => (
        <li key={reason}>{rm.supplier[reason]}</li>
      ))}
    </ul>
  );
  return (
    <article aria-labelledby={`return-${r.id}`} className="flex min-w-0 flex-col gap-2 border-b border-line pb-4 break-words last:border-b-0 last:pb-0">
      <h3 id={`return-${r.id}`} className="flex flex-wrap items-center gap-x-3 font-medium tabular-nums">
        <span className="font-bold">{r.number}</span>
        <StatusBadge tone={toneOf(r.status)}>{rm.status[r.status]}</StatusBadge>
        {showOrder ? (
          <Link href={`/beheer/bestellingen/${r.orderId}`} className={`${linkClass} text-body`}>
            {r.orderReference}
          </Link>
        ) : null}
      </h3>
      <p className="text-body-sm text-muted">
        {interpolate(rm.requestedOn, { date: shortDate(r.requestedAt) })}
        {r.receivedAt ? ` · ${interpolate(rm.receivedOn, { date: shortDate(r.receivedAt) })}` : ""}
      </p>
      {open ? (
        // The law's clock (docs/RETOUREN.md): 14 days from the notice to pay back.
        <p className={`text-body-sm font-medium ${clock === "late" ? "text-danger" : clock === "soon" ? "text-warning" : ""}`}>
          {interpolate(clock === "late" ? rm.refundByLate : rm.refundBy, { date: shortDate(refundDeadline(r.requestedAt)) })}
        </p>
      ) : null}
      <ul className="flex flex-col gap-1">
        {r.lines.map((l) => (
          <li key={l.lineNo}>
            {interpolate(rm.line, { quantity: l.quantity, name: l.name })}
            <span className="block text-body-sm text-muted">{interpolate(rm.lineReason, { reason: rm.reasons[l.reason] })}</span>
          </li>
        ))}
      </ul>
      {r.customerNote ? <p className="max-w-prose text-body-sm">{interpolate(rm.note, { note: r.customerNote })}</p> : null}
      <p className="tabular-nums">
        <span className="font-medium">{interpolate(rm.max, { amount: formatMoney(r.max) })}</span>
        <span className="block text-body-sm text-muted">{interpolate(rm.maxDetail, { lines: formatMoney(r.linesAmount), shipping: formatMoney(r.shipping) })}</span>
      </p>
      {r.refund ? <p className="tabular-nums">{interpolate(rm.refund, { amount: formatMoney(r.refund) })}</p> : null}
      {r.refundStatus ? <p className="text-body-sm text-muted">{interpolate(rm.refundStatus, { status: m.refundStatus[r.refundStatus as keyof typeof m.refundStatus] ?? r.refundStatus })}</p> : null}
      {r.deductionReason ? <p className="text-body-sm">{interpolate(rm.deduction, { reason: r.deductionReason })}</p> : null}
      {r.rejectReason ? <p className="text-body-sm">{interpolate(rm.rejected, { reason: r.rejectReason })}</p> : null}
      {/* Always there for whoever may act: it keeps what was typed and decides itself which buttons fit the status. */}
      {canAct || canRefund ? (
        <ReturnActions
          r={{ returnId: r.id, orderId: r.orderId, number: r.number, status: r.status }}
          max={r.max}
          canAct={canAct}
          canRefund={canRefund}
          m={rm}
          done={{ done: m.actions.done, doneSent: m.actions.doneSent, doneQueued: m.actions.doneQueued, refundRefused: rm.refundRefused, refundNoAnswer: m.actions.refundNoAnswer, reasonLabel: m.actions.reasonLabel, back: m.actions.back, busy: m.actions.busy }}
        />
      ) : null}
      {r.status === "REFUNDED" ? (
        <div className="text-body-sm">
          <Disclosure summary={rm.supplierToggle}>{supplierText}</Disclosure>
        </div>
      ) : r.status !== "REJECTED" && r.status !== "WITHDRAWN" ? (
        <div className="rounded-md bg-background p-3 text-body-sm ring-1 ring-line">
          <p className="font-medium">{rm.supplierTitle}</p>
          {supplierText}
        </div>
      ) : null}
    </article>
  );
}
