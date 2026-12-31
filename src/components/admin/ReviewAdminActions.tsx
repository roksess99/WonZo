"use client";

import { useActionState, useId, useState } from "react";
import { hideAction, replyAction, showAction, type ReviewActionState } from "@/app/beheer/beoordelingen/actions";
import type { AdminMessages } from "@/lib/admin/messages";
import { useBeginOutcome } from "./outcome";
import { actionRow, Button, confirmClass, ConfirmText, FormStatus, hintClass, inputClass, returnFocus } from "./ui";

type Labels = AdminMessages["reviews"];

function errorText(s: ReviewActionState, m: Labels): string | null {
  if (s.ok !== false) return null;
  switch (s.error) {
    case "reason-required":
      return m.errorReason;
    case "reply-required":
      return m.errorReply;
    case "changed":
      return m.errorChanged;
    case "not-found":
      return m.errorNotFound;
    case "access":
      return m.errorAccess;
  }
}

/**
 * Answer (the better way, docs/BEHEER.md § Beoordelingen), and hide or show
 * again — never without a reason, which goes into the audit log. Values stay
 * in the form when it fails.
 */
export function ReviewAdminActions({ reviewId, subject, reply, hidden, m, labels }: { reviewId: number; subject: string; reply: string | null; hidden: boolean; m: Labels; labels: { reasonLabel: string; back: string; busy: string } }) {
  const id = useId();
  const [text, setText] = useState(reply ?? "");
  const [reason, setReason] = useState("");
  const [open, setOpen] = useState<"reply" | "visibility" | null>(null);
  const begin = useBeginOutcome();
  // After a success the review can leave this list (and this block with it): the page keeps the answer.
  // A mistake stays here, with what was typed.
  const handle = (action: typeof replyAction, after: () => void) => async (previous: ReviewActionState, form: FormData) => {
    const report = begin(subject);
    const next = await action(previous, form);
    if (next.ok) {
      report({ tone: "good", text: m.done });
      setOpen(null);
      after();
    }
    return next;
  };
  const [replyState, reply$, replying] = useActionState<ReviewActionState, FormData>(handle(replyAction, () => {}), { ok: null });
  const [visState, vis$, switching] = useActionState<ReviewActionState, FormData>(handle(hidden ? showAction : hideAction, () => setReason("")), { ok: null });
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-3">
        <Button type="button" className="flex-1 sm:flex-none" onClick={() => setOpen(open === "reply" ? null : "reply")} aria-expanded={open === "reply"}>
          {reply ? m.replyEdit : m.replyButton}
        </Button>
        <Button id={`${id}-visibility`} type="button" className="flex-1 sm:flex-none" variant={hidden ? "secondary" : "danger"} onClick={() => setOpen(open === "visibility" ? null : "visibility")} aria-expanded={open === "visibility"}>
          {hidden ? m.show : m.hide}
        </Button>
      </div>
      {open === "reply" ? (
        <form action={reply$} className="flex flex-col gap-2">
          <input type="hidden" name="reviewId" value={reviewId} />
          <label htmlFor={`${id}-reply`} className="font-medium">
            {m.replyLabel}
          </label>
          <textarea id={`${id}-reply`} name="reply" value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={2000} aria-describedby={`${id}-reply-hint`} className={inputClass} />
          <p id={`${id}-reply-hint`} className={hintClass}>
            {m.replyHint}
          </p>
          <div>
            <Button type="submit" variant="primary" aria-disabled={replying} onClick={(e) => replying && e.preventDefault()}>
              {replying ? labels.busy : m.replySave}
            </Button>
          </div>
          <FormStatus error={errorText(replyState, m)} done="" />
        </form>
      ) : null}
      {open === "visibility" ? (
        <form action={vis$} className={confirmClass}>
          <input type="hidden" name="reviewId" value={reviewId} />
          <ConfirmText>{hidden ? m.showText : m.hideText}</ConfirmText>
          <label htmlFor={`${id}-reason`} className="font-medium">
            {labels.reasonLabel}
          </label>
          <textarea id={`${id}-reason`} name="reason" value={reason} onChange={(e) => setReason(e.target.value)} aria-describedby={errorText(visState, m) ? `${id}-reason-error` : undefined} aria-invalid={(visState.ok === false && visState.error === "reason-required") || undefined} required minLength={3} maxLength={200} rows={2} className={inputClass} />
          <div className={actionRow}>
            <Button type="submit" variant={hidden ? "primary" : "dangerSolid"} aria-disabled={switching} onClick={(e) => switching && e.preventDefault()}>
              {switching ? labels.busy : hidden ? m.showConfirm : m.hideConfirm}
            </Button>
            <Button type="button" variant="link" onClick={() => returnFocus(`${id}-visibility`, () => setOpen(null))}>
              {labels.back}
            </Button>
          </div>
          <FormStatus id={`${id}-reason-error`} error={errorText(visState, m)} done="" />
        </form>
      ) : null}
    </div>
  );
}
