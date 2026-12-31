"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { receiveReturnAction, refundReturnAction, rejectReturnAction, type ReturnActionState } from "@/app/beheer/retouren/actions";
import type { AdminMessages } from "@/lib/admin/messages";
import { formatMoney, money, type Money } from "@/lib/money";
import { parseEuroInput } from "@/lib/returns/amount";
import { interpolate } from "@/lib/text";
import { useBeginOutcome } from "./outcome";
import { actionRow, Button, confirmClass, ConfirmText, controlClass, FieldError, focusOnMount, hintClass, inputClass, returnFocus } from "./ui";

type Labels = AdminMessages["returns"];
type Common = { returnId: number; orderId: number; number: string; status: string };

function errorText(state: ReturnActionState, m: Labels, max: Money): string | null {
  if (state.ok !== false) return null;
  switch (state.error) {
    case "reason-required":
      return m.errorDeduction;
    case "amount-format":
      return m.errorAmountFormat;
    case "amount-range":
      return interpolate(m.errorRange, { max: formatMoney(max) });
    case "amount-changed":
      return m.errorAmountChanged;
    case "changed":
      return m.errorChanged;
    case "not-allowed":
      return m.errorNotAllowed;
    case "not-found":
      return m.errorNotFound;
    case "access":
      return m.errorAccess;
  }
}

const doneText = (state: ReturnActionState, done: { done: string; doneSent: string; doneQueued: string }) =>
  state.ok !== true ? null : state.refund === "sent" ? done.doneSent : state.refund === "queued" ? done.doneQueued : done.done;

/** A mistake in what was typed stays next to the field; anything else goes to the page. */
const inputError = (state: ReturnActionState) => state.ok === false && (state.error === "reason-required" || state.error === "amount-format" || state.error === "amount-range");

/**
 * Received → approve (all or part back, with a reason when less) or refuse
 * (with a reason the customer will read). Each step behind a confirmation
 * that states the exact amount (.claude/rules/beveiliging.md § Destructieve
 * en financiële handelingen); the server computes the maximum itself and
 * refuses anything above it.
 */
export function ReturnActions({ r, max, canAct, canRefund, m, done }: { r: Common; max: Money; canAct: boolean; canRefund: boolean; m: Labels; done: { done: string; doneSent: string; doneQueued: string; reasonLabel: string; back: string; busy: string } }) {
  const [open, setOpen] = useState<"receive" | "approve" | "reject" | null>(null);
  // Controlled, so React's reset after a form action does not empty them (docs/BEHEER.md: a failed form keeps its values).
  const fullAmount = formatMoney(max).replace(/[^\d,]/g, "");
  const [amount, setAmount] = useState(fullAmount);
  const [deduction, setDeduction] = useState("");
  const [reason, setReason] = useState("");
  const [checked, setChecked] = useState(false);
  const [formatError, setFormatError] = useState(false);
  const begin = useBeginOutcome();
  // The outcome is handed to the page: after the refresh these buttons, or this whole card, can be gone.
  const reported = (action: (s: ReturnActionState, f: FormData) => Promise<ReturnActionState>) => async (previous: ReturnActionState, form: FormData) => {
    const report = begin(r.number);
    const next = await action(previous, form);
    const good = doneText(next, done);
    const bad = next.ok === false && !inputError(next) ? errorText(next, m, max) : null;
    if (good) report({ tone: "good", text: good });
    else if (bad) report({ tone: "danger", text: bad });
    return next;
  };
  const [receiveState, receive, receiving] = useActionState<ReturnActionState, FormData>(reported(receiveReturnAction), { ok: null });
  const [refundState, refund, refunding] = useActionState<ReturnActionState, FormData>(reported(refundReturnAction), { ok: null });
  const [rejectState, reject, rejecting] = useActionState<ReturnActionState, FormData>(reported(rejectReturnAction), { ok: null });
  const id = useId();
  // A new status or maximum: the next step starts closed and unchecked, with the new amount.
  const version = `${r.status}:${max.amount}`;
  const [seen, setSeen] = useState(version);
  if (seen !== version) {
    setSeen(version);
    setOpen(null);
    setAmount(fullAmount);
    setDeduction("");
    setReason("");
    setChecked(false);
    setFormatError(false);
  }
  const fieldError = (state: ReturnActionState) => (inputError(state) ? errorText(state, m, max) : null);
  // After "check" that button is gone: the focus goes to the sentence with the amount, never to the button that pays.
  const confirmRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (checked) confirmRef.current?.focus();
  }, [checked]);
  const hidden = (
    <>
      <input type="hidden" name="returnId" value={r.returnId} />
      <input type="hidden" name="orderId" value={r.orderId} />
      <input type="hidden" name="expectedStatus" value={r.status} />
    </>
  );
  const missingReason = refundState.ok === false && refundState.error === "reason-required";
  const cents = parseEuroInput(amount);
  const lower = cents !== null && cents < max.amount;
  const shown = cents === null ? null : money(cents);
  const check = () => (shown ? setChecked(true) : setFormatError(true));
  const canReceive = canAct && r.status === "REQUESTED";
  const canApprove = canRefund && r.status === "RECEIVED";
  const canReject = canAct && (r.status === "REQUESTED" || r.status === "RECEIVED");
  if (!canReceive && !canApprove && !canReject) return null;
  const cancel = (step: string) => returnFocus(`${id}-${step}`, () => setOpen(null));

  return (
    <div className="flex flex-col items-stretch gap-3 sm:items-start">
      {open === null ? (
        <div className={actionRow}>
          {canReceive ? (
            <Button id={`${id}-receive`} type="button" variant="petrol" onClick={() => setOpen("receive")}>
              {m.receive}
            </Button>
          ) : null}
          {canApprove ? (
            <Button
              id={`${id}-approve`}
              type="button"
              variant="petrol"
              onClick={() => {
                setChecked(false);
                setOpen("approve");
              }}
            >
              {m.approve}
            </Button>
          ) : null}
          {canReject ? (
            <Button id={`${id}-reject`} type="button" variant="danger" onClick={() => setOpen("reject")}>
              {m.reject}
            </Button>
          ) : null}
        </div>
      ) : null}

      {open === "receive" ? (
        <form action={receive} className={confirmClass}>
          {hidden}
          <ConfirmText>{interpolate(m.receiveText, { number: r.number })}</ConfirmText>
          <FieldError text={fieldError(receiveState)} id={`${id}-recv-error`} />
          <div className={actionRow}>
            <Button type="submit" variant="primary" aria-disabled={receiving} onClick={(e) => receiving && e.preventDefault()}>
              {receiving ? done.busy : m.receiveConfirm}
            </Button>
            <Button type="button" variant="link" onClick={() => cancel("receive")}>
              {done.back}
            </Button>
          </div>
        </form>
      ) : null}

      {open === "approve" ? (
        <form
          action={refund}
          // Whatever submits this form: no refund before the exact amount was shown.
          onSubmit={(e) => {
            if (checked && shown) return;
            e.preventDefault();
            check();
          }}
          className={`${confirmClass} w-full max-w-xl`}
        >
          {hidden}
          <input type="hidden" name="expectedMaxCents" value={max.amount} />
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-amount`} className="font-medium">
              {m.amountLabel}
            </label>
            <input
              ref={focusOnMount}
              id={`${id}-amount`}
              name="amount"
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setChecked(false);
                setFormatError(false);
              }}
              // Enter only checks, also when it is held down: paying back takes the button itself.
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                check();
              }}
              aria-invalid={formatError || undefined}
              aria-describedby={`${id}-amount-hint${formatError ? ` ${id}-format-error` : ""}`}
              className={`${controlClass} w-40 tabular-nums`}
            />
            <p id={`${id}-amount-hint`} className={hintClass}>
              {interpolate(m.amountHint, { max: formatMoney(max) })}
            </p>
          </div>
          {lower ? (
            <div className="flex flex-col gap-1">
              <label htmlFor={`${id}-deduction`} className="font-medium">
                {m.deductionLabel}
              </label>
              <textarea
                id={`${id}-deduction`}
                name="deduction"
                value={deduction}
                onChange={(e) => setDeduction(e.target.value)}
                rows={2}
                maxLength={200}
                aria-invalid={missingReason || undefined}
                aria-describedby={`${id}-deduction-hint${missingReason ? ` ${id}-refund-error` : ""}`}
                className={inputClass}
              />
              <p id={`${id}-deduction-hint`} className={hintClass}>
                {m.deductionHint}
              </p>
            </div>
          ) : null}
          <FieldError text={formatError ? m.errorAmountFormat : null} id={`${id}-format-error`} />
          <FieldError text={fieldError(refundState)} id={`${id}-refund-error`} />
          {checked && shown ? (
            <p ref={confirmRef} tabIndex={-1} className="font-medium">
              {interpolate(m.approveText, { amount: formatMoney(shown), number: r.number })}
            </p>
          ) : null}
          <div className={actionRow}>
            {/* The keys matter: without them React turns "check" into the submit button during the click, and that same click pays back. */}
            {checked && shown ? (
              <Button key="confirm" type="submit" variant="dangerSolid" aria-disabled={refunding} onClick={(e) => refunding && e.preventDefault()}>
                {refunding ? done.busy : interpolate(m.approveConfirm, { amount: formatMoney(shown) })}
              </Button>
            ) : (
              // First the exact amount in words, then the button that moves money.
              <Button key="check" type="button" variant="primary" onClick={check}>
                {m.approveCheck}
              </Button>
            )}
            <Button type="button" variant="link" onClick={() => cancel("approve")}>
              {done.back}
            </Button>
          </div>
        </form>
      ) : null}

      {open === "reject" ? (
        <form action={reject} className={`${confirmClass} w-full max-w-xl`}>
          {hidden}
          <ConfirmText>{interpolate(m.rejectText, { number: r.number })}</ConfirmText>
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-reason`} className="font-medium">
              {done.reasonLabel}
            </label>
            <textarea
              id={`${id}-reason`}
              name="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              minLength={3}
              maxLength={200}
              rows={3}
              className={inputClass}
            />
          </div>
          <FieldError text={fieldError(rejectState)} id={`${id}-reject-error`} />
          <div className={actionRow}>
            <Button type="submit" variant="dangerSolid" aria-disabled={rejecting} onClick={(e) => rejecting && e.preventDefault()}>
              {rejecting ? done.busy : m.rejectConfirm}
            </Button>
            <Button type="button" variant="link" onClick={() => cancel("reject")}>
              {done.back}
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
