"use client";

import { useState } from "react";
import { interpolate } from "@/lib/text";

export type StepperLabels = {
  quantity: string;
  decrease: string;
  increase: string;
  range: string;
  /** Said when "−" is pressed at 1; the cart and the product page word it differently (the bin only exists in the cart). */
  minReached: string;
  maxReached: string;
};

type Props = {
  id: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
  labels: StepperLabels;
  /** Visible label above the field instead of a screen-reader-only one. */
  showLabel?: boolean;
};

/**
 * − [n] + with 44px targets (docs/ONDERZOEK.md § 4). A typed value outside
 * 1–max is refused with a message at the field, never silently changed
 * (.claude/rules/geld.md § Buiten bereik). A button at its limit stays
 * focusable (aria-disabled) and says why when pressed, instead of a silent
 * disabled (.claude/rules/frontend.md § Toegankelijkheid).
 */
export function QuantityStepper({ id, value, max, onChange, labels, showLabel = false }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [limit, setLimit] = useState<"min" | "max" | null>(null);
  const upper = Math.max(1, max);

  function commit(text: string) {
    const n = /^\d+$/.test(text.trim()) ? Number(text.trim()) : NaN;
    setLimit(null);
    if (Number.isSafeInteger(n) && n >= 1 && n <= upper) {
      setError(false);
      setDraft(null);
      if (n !== value) onChange(n);
    } else {
      setError(true);
      setDraft(null);
    }
  }

  const step = (n: number) => {
    setError(false);
    setDraft(null);
    // A press at a limit changes nothing and explains why.
    if (n < 1) return setLimit("min");
    if (n > upper) return setLimit("max");
    setLimit(null);
    onChange(n);
  };

  const button = "inline-flex size-11 items-center justify-center text-h2 leading-none aria-disabled:cursor-not-allowed aria-disabled:text-muted";
  const errorId = `${id}-error`;
  const limitId = `${id}-limit`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className={showLabel ? "text-body-sm font-medium" : "sr-only"}>
        {labels.quantity}
      </label>
      <div className="inline-flex w-fit items-center rounded-md bg-surface ring-1 ring-border">
        <button
          type="button"
          className={`${button} rounded-s-md`}
          onClick={() => step(value - 1)}
          aria-disabled={value <= 1 ? true : undefined}
          aria-describedby={value <= 1 ? limitId : undefined}
          aria-label={labels.decrease}
          aria-controls={id}
        >
          <span aria-hidden="true">−</span>
        </button>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={draft ?? String(value)}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit(e.currentTarget.value);
            }
          }}
          aria-invalid={error || undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-11 w-12 border-x border-line bg-surface text-center tabular-nums"
        />
        <button
          type="button"
          className={`${button} rounded-e-md`}
          onClick={() => step(value + 1)}
          aria-disabled={value >= upper ? true : undefined}
          aria-describedby={value >= upper ? limitId : undefined}
          aria-label={labels.increase}
          aria-controls={id}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
      {/* Always in the page, so the text is announced when it appears; the buttons at a limit point at it. */}
      <p id={limitId} role="status" className="text-body-sm text-muted">
        {limit === "min" ? labels.minReached : limit === "max" ? interpolate(labels.maxReached, { max: upper }) : ""}
      </p>
      {/* role="alert": the field is left (blur) when this appears, so describedby alone is never read. */}
      {error ? (
        <p id={errorId} role="alert" className="text-body-sm text-danger">
          {interpolate(labels.range, { max: upper })}
        </p>
      ) : null}
    </div>
  );
}
