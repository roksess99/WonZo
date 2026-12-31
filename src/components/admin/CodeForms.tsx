"use client";

import { useActionState, useId, useState } from "react";
import { createCodeAction, stopCodeAction, type CodeState } from "@/app/beheer/kortingen/actions";
import type { AdminMessages } from "@/lib/admin/messages";
import { interpolate } from "@/lib/text";
import { useBeginOutcome } from "./outcome";
import { actionRow, Button, confirmClass, ConfirmText, controlClass, FormStatus, hintClass, inputClass, returnFocus } from "./ui";

type Labels = AdminMessages["codes"];

function errorText(s: CodeState, m: Labels): string | null {
  if (s.ok !== false) return null;
  switch (s.error) {
    case "code":
      return m.errorCode;
    case "taken":
      return m.errorTaken;
    case "percent":
      return m.errorPercent;
    case "min":
      return m.errorMin;
    case "max-uses":
      return m.errorMaxUses;
    case "dates":
      return m.errorDates;
    case "not-found":
      return m.errorNotFound;
    case "ended":
      return m.errorEnded;
    case "access":
      return m.errorAccess;
  }
}

const local = (v: string) => v.replace("T", " ");

/**
 * A new discount code: the text, percentage, minimum, how often and the
 * period; then "Controleren", which spells it out, then the save
 * (.claude/rules/beveiliging.md § Destructieve en financiële handelingen).
 * The server checks it all again.
 */
export function NewCodeForm({ start, end, m, busy }: { start: string; end: string; m: Labels; busy: string }) {
  const id = useId();
  const [v, setV] = useState({ code: "", percent: "", minSubtotal: "", maxUses: "", startsAt: start, endsAt: end });
  const [step, setStep] = useState<"edit" | "review">("edit");
  const [state, create, creating] = useActionState<CodeState, FormData>(async (prev, form) => {
    const next = await createCodeAction(prev, form);
    setStep("edit");
    if (next.ok) setV((cur) => ({ ...cur, code: "", percent: "", minSubtotal: "", maxUses: "" }));
    return next;
  }, { ok: null });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  const message = errorText(state, m);
  const min = v.minSubtotal.trim() ? interpolate(m.withMin, { amount: v.minSubtotal.trim() }) : m.noMin;
  const max = v.maxUses.trim() ? interpolate(m.withMax, { count: v.maxUses.trim() }) : m.noMax;

  const input = (k: keyof typeof v, label: string, hint: string | null, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={`${id}-${k}`} className="font-medium">
        {label}
      </label>
      <input id={`${id}-${k}`} name={k} value={v[k]} onChange={set(k)} aria-describedby={hint ? `${id}-${k}-hint` : undefined} className={`${inputClass} tabular-nums`} {...extra} />
      {hint ? (
        <p id={`${id}-${k}-hint`} className={hintClass}>
          {hint}
        </p>
      ) : null}
    </div>
  );

  return (
    <form action={create} className="flex flex-col gap-4">
      <fieldset disabled={step === "review"} className="grid min-w-0 gap-4 sm:grid-cols-2">
        {input("code", m.codeLabel, m.codeHint, { required: true, maxLength: 32, autoComplete: "off", spellCheck: false, className: `${inputClass} uppercase tabular-nums` })}
        {input("percent", m.percentLabel, m.percentHint, { required: true, inputMode: "decimal", className: `${controlClass} w-full max-w-40 tabular-nums` })}
        {input("minSubtotal", m.minLabel, m.minHint, { inputMode: "decimal", className: `${controlClass} w-full max-w-40 tabular-nums` })}
        {input("maxUses", m.maxLabel, m.maxHint, { inputMode: "numeric", className: `${controlClass} w-full max-w-40 tabular-nums` })}
        {input("startsAt", m.startsLabel, null, { type: "datetime-local", required: true, "aria-describedby": `${id}-times` })}
        {input("endsAt", m.endsLabel, null, { type: "datetime-local", required: true, "aria-describedby": `${id}-times` })}
        <p id={`${id}-times`} className={`${hintClass} sm:col-span-2`}>
          {m.timesHint}
        </p>
      </fieldset>
      {/* A disabled fieldset sends nothing: during the review the values travel as hidden fields. */}
      {step === "review" ? Object.entries(v).map(([k, value]) => <input key={k} type="hidden" name={k} value={value} />) : null}
      {step === "edit" ? (
        <div key="edit">
          <Button id={`${id}-review`} type="button" variant="petrol" onClick={() => setStep("review")}>
            {m.review}
          </Button>
        </div>
      ) : (
        <div key="review" className={confirmClass}>
          <ConfirmText>{m.reviewTitle}</ConfirmText>
          <p>{interpolate(m.summary, { code: v.code.trim().toUpperCase(), percent: `${v.percent.trim()} %`, min, max, from: local(v.startsAt), to: local(v.endsAt) })}</p>
          <div className={actionRow}>
            <Button type="submit" variant="primary" aria-disabled={creating} onClick={(e) => creating && e.preventDefault()}>
              {creating ? busy : m.create}
            </Button>
            <Button type="button" variant="link" onClick={() => returnFocus(`${id}-review`, () => setStep("edit"))}>
              {m.back}
            </Button>
          </div>
        </div>
      )}
      <FormStatus error={message} done={state.ok ? m.created : ""} />
    </form>
  );
}

/** Stop a running or upcoming code, after a confirmation; the row and its uses stay. */
export function StopCode({ codeId, name, m, busy }: { codeId: string; name: string; m: Labels; busy: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const begin = useBeginOutcome();
  // Once stopped the card moves to "ended" and this button is gone: the page keeps the answer.
  const [state, stop, stopping] = useActionState<CodeState, FormData>(async (previous, form) => {
    const report = begin(name);
    const next = await stopCodeAction(previous, form);
    if (next.ok) report({ tone: "good", text: m.stopped });
    return next;
  }, { ok: null });
  const message = errorText(state, m);
  return (
    <div className="flex flex-col gap-2">
      {open ? (
        <form action={stop} className={confirmClass}>
          <input type="hidden" name="codeId" value={codeId} />
          <ConfirmText className="">{m.stopText}</ConfirmText>
          <div className={actionRow}>
            <Button type="submit" variant="dangerSolid" aria-disabled={stopping} onClick={(e) => stopping && e.preventDefault()}>
              {stopping ? busy : m.stopConfirm}
            </Button>
            <Button type="button" variant="link" onClick={() => returnFocus(`${id}-open`, () => setOpen(false))}>
              {m.back}
            </Button>
          </div>
        </form>
      ) : (
        <div>
          <Button id={`${id}-open`} type="button" variant="danger" onClick={() => setOpen(true)} aria-expanded={open}>
            {m.stop}
          </Button>
        </div>
      )}
      <FormStatus error={message} done="" />
    </div>
  );
}
