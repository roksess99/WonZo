"use client";

import { createContext, useActionState, useContext, useId, useState } from "react";
import { acceptPriceAction, cancelAndRefundAction, lookupPurchaseAction, markDeliveredAction, refundPaymentAction, releaseHoldAction, resendMailAction, retryPurchaseFormAction, type OrderActionState } from "@/app/beheer/bestellingen/actions";
import type { AdminMessages } from "@/lib/admin/messages";
import type { AdminOptions } from "@/lib/admin/order-actions";
import { formatMoney } from "@/lib/money";
import { interpolate } from "@/lib/text";
import { useBeginOutcome } from "./outcome";
import { refundText } from "./refund-text";
import { actionRow, Button, confirmClass, ConfirmText, FieldError, hintClass, inputClass, returnFocus } from "./ui";

type Labels = AdminMessages["actions"];

function errorText(state: OrderActionState, m: Labels): string | null {
  if (state.ok !== false) return null;
  switch (state.error) {
    case "reason-required":
      return m.errorReason;
    case "changed":
      return m.errorChanged;
    case "not-allowed":
      return m.errorNotAllowed;
    case "amount-changed":
      return m.errorAmount;
    case "not-found":
      return m.errorNotFound;
    case "access":
      return m.errorAccess;
    case "at-supplier":
      return m.errorAtSupplier;
    case "ordering-off":
      return m.errorOrderingOff;
  }
}

type Action = (state: OrderActionState, form: FormData) => Promise<OrderActionState>;

/** The order's number, so every outcome says which order it is about. */
const Reference = createContext("");

/**
 * The action, with its outcome handed to the page: the refresh can take these
 * buttons away. Only a missing reason stays in the form, next to the field.
 */
function useReported(action: Action, m: Labels, lookup = false) {
  const begin = useBeginOutcome();
  const reference = useContext(Reference);
  return useActionState<OrderActionState, FormData>(async (previous, form) => {
    const report = begin(reference);
    const next = await action(previous, form);
    const bad = next.ok === false && next.error !== "reason-required" ? errorText(next, m) : null;
    if (next.ok) report(lookup ? { tone: "good", text: m.lookupDone } : refundText(next.refund, m));
    else if (bad) report({ tone: "danger", text: bad });
    return next;
  }, { ok: null });
}

/** A harmless action without a confirmation or a reason: it asks, it changes nothing at the supplier. */
function PlainAction({ label, action, fields, m }: { label: string; action: (state: OrderActionState, form: FormData) => Promise<OrderActionState>; fields: Record<string, string>; m: Labels }) {
  const [, formAction, pending] = useReported(action, m, true);
  return (
    <form action={formAction} className="flex flex-col gap-2">
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <Button type="submit" aria-disabled={pending} onClick={(e) => pending && e.preventDefault()}>
        {pending ? m.busy : label}
      </Button>
    </form>
  );
}

/**
 * One action behind a confirmation that states what will happen, with the
 * exact amount (.claude/rules/beveiliging.md § Destructieve en financiële
 * handelingen). The amount comes from the server; the action computes it
 * again and refuses when it differs.
 */
function ConfirmAction({
  label,
  text,
  confirmLabel,
  action,
  fields,
  m,
  money: moves,
  danger = false,
}: {
  label: string;
  text: string;
  confirmLabel: string;
  action: (state: OrderActionState, form: FormData) => Promise<OrderActionState>;
  fields: Record<string, string>;
  m: Labels;
  /** This one moves money: the confirm button looks like it. */
  money: boolean;
  /** Hard to undo: the button that opens the confirmation says so too. */
  danger?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // Controlled, so React's reset after a form action does not empty it (docs/BEHEER.md: a failed form keeps its values).
  const [reason, setReason] = useState("");
  const [state, formAction, pending] = useReported(action, m);
  const id = useId();
  const error = state.ok === false && state.error === "reason-required" ? m.errorReason : null;
  // The provider refused the refund: closed, but the button stays, to pay back again.
  const refused = state.ok === true && state.refund === "failed";
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    if (refused) setOpen(false);
  }
  // Done: the answer is on the page, and the button does not come back.
  if (state.ok && !refused) return null;
  if (!open) {
    return (
      // Hard to undo: set apart from the everyday buttons.
      <Button id={`${id}-open`} type="button" variant={danger ? "danger" : "secondary"} className={danger ? "mt-2" : ""} onClick={() => setOpen(true)}>
        {label}
      </Button>
    );
  }
  return (
    <form action={formAction} className={`${confirmClass} w-full`}>
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <ConfirmText>{text}</ConfirmText>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-reason`} className="font-medium">
          {m.reasonLabel}
        </label>
        <textarea
          id={`${id}-reason`}
          name="reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
          minLength={3}
          maxLength={200}
          rows={2}
          aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
          aria-invalid={state.ok === false && state.error === "reason-required" ? true : undefined}
          className={inputClass}
        />
        <p id={`${id}-hint`} className={hintClass}>
          {m.reasonHint}
        </p>
      </div>
      <FieldError id={`${id}-error`} text={error} />
      <div className={actionRow}>
        <Button type="submit" variant={moves ? "dangerSolid" : "primary"} aria-disabled={pending} onClick={(e) => pending && e.preventDefault()}>
          {pending ? m.busy : confirmLabel}
        </Button>
        <Button type="button" variant="link" onClick={() => returnFocus(`${id}-open`, () => setOpen(false))}>
          {m.back}
        </Button>
      </div>
    </form>
  );
}

export function OrderActionsPanel({
  orderId,
  reference,
  holdReason,
  options,
  canManage,
  canRefund,
  mailKinds,
  paidVsTotal,
  heldTodo,
  m,
}: {
  orderId: number;
  reference: string;
  holdReason: string | null;
  options: AdminOptions;
  canManage: boolean;
  canRefund: boolean;
  mailKinds: Record<string, string>;
  /** Held for a different amount: what came in against what was asked. */
  paidVsTotal: string | null;
  /** Held for a different amount: what to check, said here instead of above. */
  heldTodo: string | null;
  m: Labels;
}) {
  const base = { orderId: String(orderId) };
  const cancel = options.cancel;
  return (
    <Reference.Provider value={reference}>
      <div className="flex flex-col gap-3">
        {paidVsTotal ? <p className="font-bold tabular-nums">{paidVsTotal}</p> : null}
        {options.heldUnpaid ? <p className="max-w-prose">{m.heldUnpaid}</p> : null}
        {heldTodo ? <p className="max-w-prose">{heldTodo}</p> : null}
        <div className="flex flex-col items-stretch gap-3 sm:items-start">
          {canManage && options.releaseHold && holdReason ? (
            <ConfirmAction label={m.release} text={m.releaseText} confirmLabel={m.releaseConfirm} action={releaseHoldAction} fields={{ ...base, expectedHold: holdReason }} m={m} money={false} />
          ) : null}
          {canManage && options.acceptPrice ? (
            <ConfirmAction
              label={interpolate(m.acceptPrice, { checked: formatMoney(options.acceptPrice.checked) })}
              text={interpolate(m.acceptPriceText, { checked: formatMoney(options.acceptPrice.checked), expected: formatMoney(options.acceptPrice.expected) })}
              confirmLabel={interpolate(m.acceptPriceConfirm, { checked: formatMoney(options.acceptPrice.checked) })}
              action={acceptPriceAction}
              fields={{ ...base, supplierOrderId: options.acceptPrice.supplierOrderId, expectedCheckedCents: String(options.acceptPrice.checked.amount) }}
              m={m}
              money
            />
          ) : null}
          {canManage && options.retryPurchase ? (
            <ConfirmAction
              label={m.retryPurchase}
              text={m.retryPurchaseText}
              confirmLabel={m.retryPurchaseConfirm}
              action={retryPurchaseFormAction}
              fields={{ ...base, supplierOrderId: options.retryPurchase.supplierOrderId }}
              m={m}
              money={false}
            />
          ) : null}
          {canManage
            ? options.resendMails.map((x) => (
                <ConfirmAction
                  key={x.outboxId}
                  label={`${m.resendMail} (${mailKinds[x.kind] ?? x.kind})`}
                  text={m.resendMailText}
                  confirmLabel={m.resendMailConfirm}
                  action={resendMailAction}
                  fields={{ ...base, outboxId: String(x.outboxId) }}
                  m={m}
                  money={false}
                />
              ))
            : null}
          {canManage && options.lookupPurchase ? (
            <PlainAction label={m.lookupPurchase} action={lookupPurchaseAction} fields={{ ...base, supplierOrderId: options.lookupPurchase.supplierOrderId }} m={m} />
          ) : null}
          {canManage && options.markDelivered ? (
            <ConfirmAction label={m.markDelivered} text={m.markDeliveredText} confirmLabel={m.markDeliveredConfirm} action={markDeliveredAction} fields={base} m={m} money={false} />
          ) : null}
          {canRefund && cancel ? (
            <ConfirmAction
              label={cancel.refund.amount > 0 ? m.cancel : m.cancelNoRefund}
              text={cancel.refund.amount > 0 ? interpolate(m.cancelText, { amount: formatMoney(cancel.refund) }) : m.cancelTextNoRefund}
              confirmLabel={cancel.refund.amount > 0 ? interpolate(m.cancelConfirm, { amount: formatMoney(cancel.refund) }) : m.cancelConfirmNoRefund}
              action={cancelAndRefundAction}
              fields={{ ...base, expectedRefundCents: String(cancel.refund.amount) }}
              m={{ ...m, refundRefused: m.cancelRefundRefused, refundNoAnswer: m.cancelRefundNoAnswer }}
              money={cancel.refund.amount > 0}
              danger
            />
          ) : null}
          {canRefund
            ? options.refundPayments.map((p) => (
                <ConfirmAction
                  key={p.paymentId}
                  label={`${m.refundPayment} (${formatMoney(p.open)})`}
                  text={interpolate(m.refundPaymentText, { amount: formatMoney(p.open) })}
                  confirmLabel={interpolate(m.refundPaymentConfirm, { amount: formatMoney(p.open) })}
                  action={refundPaymentAction}
                  fields={{ ...base, paymentId: p.paymentId, expectedRefundCents: String(p.open.amount) }}
                  m={m}
                  money
                  danger
                />
              ))
            : null}
        </div>
      </div>
    </Reference.Provider>
  );
}
