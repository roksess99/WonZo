"use client";

import { useActionState, useState } from "react";
import { saveProductTextsAction, type ProductTextsState } from "@/app/beheer/productteksten/actions";
import type { AdminMessages } from "@/lib/admin/messages";
import { interpolate } from "@/lib/text";

type Labels = AdminMessages["texts"];

function errorText(s: ProductTextsState, m: Labels, max: number, nameMax: number): string | null {
  if (s.ok !== false) return null;
  switch (s.error) {
    case "too-long":
      return interpolate(m.errorTooLong, { max });
    case "name":
      return interpolate(m.errorName, { max: nameMax });
    case "changed":
      return m.errorChanged;
    case "product":
      return m.errorProduct;
    case "access":
      return m.errorAccess;
  }
}

/**
 * Both languages in one form, saved together on the version the page showed
 * (src/lib/catalog/texts.ts). The counter is a help; the server checks the
 * length again. After a "changed" refusal the typed text stays in the fields.
 */
export function ProductTextForm({
  productId,
  version,
  nl,
  en,
  ownNames,
  supplierNames,
  max,
  nameMax,
  m,
  busy,
}: {
  productId: string;
  version: number;
  nl: string;
  en: string;
  ownNames: { nl: string; en: string };
  supplierNames: { nl: string; en: string };
  max: number;
  nameMax: number;
  m: Labels;
  busy: string;
}) {
  const [texts, setTexts] = useState({ nl, en });
  const [names, setNames] = useState(ownNames);
  const [state, save, saving] = useActionState<ProductTextsState, FormData>(saveProductTextsAction, { ok: null });
  const current = state.ok === true ? state.version : version;
  const error = errorText(state, m, max, nameMax);

  return (
    // While saving, a second click does nothing: it would arrive on the old version and read as "changed elsewhere".
    <form action={save} onSubmit={(e) => saving && e.preventDefault()} className="flex flex-col gap-5">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="version" value={current} />
      {(["nl", "en"] as const).map((lang) => {
        const id = `intro-${lang}`;
        const nameId = `name-${lang}`;
        const nameField = lang === "nl" ? "nameNl" : "nameEn";
        const length = [...texts[lang]].length;
        const nameLength = [...names[lang]].length;
        return (
          <fieldset key={lang} className="flex flex-col gap-3">
            <legend className="font-display text-body font-bold">{lang === "nl" ? m.nlLegend : m.enLegend}</legend>
            <div className="flex flex-col gap-1">
              <label htmlFor={nameId} className="font-medium">
                {m.nameLabel}
              </label>
              <input
                id={nameId}
                name={nameField}
                lang={lang}
                value={names[lang]}
                onChange={(e) => setNames((n) => ({ ...n, [lang]: e.target.value }))}
                aria-describedby={`${nameId}-hint ${nameId}-count`}
                aria-invalid={nameLength > nameMax || undefined}
                className="min-h-11 w-full max-w-prose rounded-sm border border-border bg-background px-3 text-foreground"
              />
              <span id={`${nameId}-hint`} className="text-body-sm text-muted">
                {m.nameHint}{" "}
                <span lang={lang}>{supplierNames[lang]}</span>
              </span>
              <span id={`${nameId}-count`} className={`text-body-sm tabular-nums ${nameLength > nameMax ? "font-medium text-danger" : "text-muted"}`}>
                {interpolate(m.counter, { count: nameLength, max: nameMax })}
              </span>
            </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={id} className="font-medium">
              {lang === "nl" ? m.nlLabel : m.enLabel}
            </label>
            <textarea
              id={id}
              name={lang}
              lang={lang}
              rows={5}
              value={texts[lang]}
              onChange={(e) => setTexts((t) => ({ ...t, [lang]: e.target.value }))}
              aria-describedby={`${id}-hint ${id}-count`}
              aria-invalid={length > max || undefined}
              className="w-full max-w-prose rounded-sm border border-border bg-background px-3 py-2 text-foreground"
            />
            <span id={`${id}-hint`} className="text-body-sm text-muted">
              {interpolate(m.fieldHint, { max })}
            </span>
            <span id={`${id}-count`} className={`text-body-sm tabular-nums ${length > max ? "font-medium text-danger" : "text-muted"}`}>
              {interpolate(m.counter, { count: length, max })}
            </span>
          </div>
          </fieldset>
        );
      })}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" aria-disabled={saving || undefined} className="min-h-11 rounded-md bg-petrol px-4 font-medium text-on-petrol">
          {saving ? busy : m.save}
        </button>
      </div>
      <p role="status" aria-live="polite" className={error ? "font-medium text-danger" : "text-in-stock"}>
        {error ?? (state.ok === true ? (state.changed ? m.done : m.unchanged) : "")}
      </p>
    </form>
  );
}
