"use client";

import { useActionState, useId, useState } from "react";
import { createPromotionAction, stopPromotionAction, type PromotionState } from "@/app/beheer/kortingen/actions";
import type { AdminMessages } from "@/lib/admin/messages";
import { interpolate } from "@/lib/text";
import { useBeginOutcome } from "./outcome";
import { actionRow, Button, confirmClass, ConfirmText, FormStatus, hintClass, inputClass, returnFocus } from "./ui";

type Labels = AdminMessages["promotions"];
type Option = { key: string; label: string };

function errorText(s: PromotionState, m: Labels): string | null {
  if (s.ok !== false) return null;
  switch (s.error) {
    case "name":
      return m.errorName;
    case "target":
      return m.errorTarget;
    case "product":
      return m.errorProduct;
    case "percent":
      return m.errorPercent;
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
 * A new promotion: name, target, percentage and period, then "Controleren",
 * which spells it out, then the save (.claude/rules/beveiliging.md §
 * Destructieve en financiële handelingen). The server checks it all again.
 */
export function NewPromotionForm({ categories, subcategories, start, end, m, busy }: { categories: Option[]; subcategories: Option[]; start: string; end: string; m: Labels; busy: string }) {
  const id = useId();
  const [v, setV] = useState({ name: "", kind: "category", category: categories[0]?.key ?? "", subcategory: subcategories[0]?.key ?? "", product: "", percent: "", startsAt: start, endsAt: end });
  const [step, setStep] = useState<"edit" | "review">("edit");
  const [state, create, creating] = useActionState<PromotionState, FormData>(async (prev, form) => {
    const next = await createPromotionAction(prev, form);
    setStep("edit");
    if (next.ok) setV((cur) => ({ ...cur, name: "", product: "", percent: "" }));
    return next;
  }, { ok: null });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  const target =
    v.kind === "category"
      ? `${m.kind.category.toLowerCase()} ${categories.find((c) => c.key === v.category)?.label ?? ""}`
      : v.kind === "subcategory"
        ? `${m.kind.subcategory.toLowerCase()} ${subcategories.find((c) => c.key === v.subcategory)?.label ?? ""}`
        : `${m.kind.product.toLowerCase()} ${v.product.trim()}`;
  const message = errorText(state, m);

  return (
    <form action={create} className="flex flex-col gap-4">
      <fieldset disabled={step === "review"} className="grid min-w-0 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label htmlFor={`${id}-name`} className="font-medium">
            {m.nameLabel}
          </label>
          <input id={`${id}-name`} name="name" value={v.name} onChange={set("name")} required minLength={2} maxLength={80} aria-describedby={`${id}-name-hint`} className={`${inputClass} max-w-md`} />
          <p id={`${id}-name-hint`} className={hintClass}>
            {m.nameHint}
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-kind`} className="font-medium">
            {m.targetLabel}
          </label>
          <select id={`${id}-kind`} name="kind" value={v.kind} onChange={set("kind")} className={inputClass}>
            <option value="category">{m.kind.category}</option>
            <option value="subcategory">{m.kind.subcategory}</option>
            <option value="product">{m.kind.product}</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          {v.kind === "product" ? (
            <>
              <label htmlFor={`${id}-product`} className="font-medium">
                {m.productLabel}
              </label>
              <input id={`${id}-product`} name="product" value={v.product} onChange={set("product")} required aria-describedby={`${id}-product-hint`} className={`${inputClass} tabular-nums`} />
              <p id={`${id}-product-hint`} className={hintClass}>
                {m.productHint}
              </p>
            </>
          ) : (
            <>
              <label htmlFor={`${id}-group`} className="font-medium">
                {m.groupLabel}
              </label>
              <select id={`${id}-group`} name={v.kind} value={v.kind === "category" ? v.category : v.subcategory} onChange={set(v.kind === "category" ? "category" : "subcategory")} className={inputClass}>
                {(v.kind === "category" ? categories : subcategories).map((o) => (
                  <option key={o.key} value={o.key}>
                    {o.label}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-percent`} className="font-medium">
            {m.percentLabel}
          </label>
          <input id={`${id}-percent`} name="percent" inputMode="decimal" value={v.percent} onChange={set("percent")} required aria-describedby={`${id}-percent-hint`} className={`${inputClass} max-w-40 tabular-nums`} />
          <p id={`${id}-percent-hint`} className={hintClass}>
            {m.percentHint}
          </p>
        </div>
        <div className="flex flex-col gap-1 sm:col-start-1">
          <label htmlFor={`${id}-start`} className="font-medium">
            {m.startsLabel}
          </label>
          <input id={`${id}-start`} type="datetime-local" name="startsAt" value={v.startsAt} onChange={set("startsAt")} required aria-describedby={`${id}-times`} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-end`} className="font-medium">
            {m.endsLabel}
          </label>
          <input id={`${id}-end`} type="datetime-local" name="endsAt" value={v.endsAt} onChange={set("endsAt")} required aria-describedby={`${id}-times`} className={inputClass} />
        </div>
        <p id={`${id}-times`} className={`${hintClass} sm:col-span-2`}>
          {m.timesHint}
        </p>
      </fieldset>
      {/* A disabled fieldset sends nothing: during the review the values travel as hidden fields. */}
      {step === "review"
        ? Object.entries(v).map(([k, value]) => <input key={k} type="hidden" name={k} value={value} />)
        : null}
      {step === "edit" ? (
        <div key="edit">
          <Button id={`${id}-review`} type="button" variant="petrol" onClick={() => setStep("review")}>
            {m.review}
          </Button>
        </div>
      ) : (
        <div key="review" className={confirmClass}>
          <ConfirmText>{m.reviewTitle}</ConfirmText>
          <p>{interpolate(m.summary, { percent: `${v.percent.trim()} %`, target: target.trim(), from: local(v.startsAt), to: local(v.endsAt) })}</p>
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

/** Stop a running or upcoming promotion, after a confirmation; the row stays. */
export function StopPromotion({ promotionId, name, m, busy }: { promotionId: string; name: string; m: Labels; busy: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const begin = useBeginOutcome();
  // Once stopped the card moves to "ended" and this button is gone: the page keeps the answer.
  const [state, stop, stopping] = useActionState<PromotionState, FormData>(async (previous, form) => {
    const report = begin(name);
    const next = await stopPromotionAction(previous, form);
    if (next.ok) report({ tone: "good", text: m.stopped });
    return next;
  }, { ok: null });
  const message = errorText(state, m);
  return (
    <div className="flex flex-col gap-2">
      {open ? (
        <form action={stop} className={confirmClass}>
          <input type="hidden" name="promotionId" value={promotionId} />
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
