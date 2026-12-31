"use client";

import { useActionState, useRef, useState } from "react";
import { saveProductTextsAction, type ProductTextsState } from "@/app/beheer/productteksten/actions";
import type { AdminMessages } from "@/lib/admin/messages";
import { interpolate } from "@/lib/text";
import { Button, Disclosure, FormStatus, hintClass, inputClass } from "./ui";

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
  // "Engels" starts closed when there is nothing English; the fields are sent either way. After that the
  // browser owns it: we only ever open it, so it never closes by itself while typing.
  const [enInitiallyOpen] = useState(() => Boolean(en || ownNames.en));
  const enBlock = useRef<HTMLDetailsElement>(null);
  const openEnglish = () => {
    if (enBlock.current) enBlock.current.open = true;
  };
  const [state, save, saving] = useActionState<ProductTextsState, FormData>(async (previous, form) => {
    const next = await saveProductTextsAction(previous, form);
    // A refusal can be about an English field: then it must be in sight.
    if (next.ok === false && (form.get("en") || form.get("nameEn"))) openEnglish();
    return next;
  }, { ok: null });
  const current = state.ok === true ? state.version : version;
  const error = errorText(state, m, max, nameMax);

  return (
    // While saving, a second click does nothing: it would arrive on the old version and read as "changed elsewhere".
    <form
      action={save}
      onSubmit={(e) => {
        if (saving) e.preventDefault();
        else if (texts.en || names.en) openEnglish();
      }}
      className="flex flex-col gap-5"
    >
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="version" value={current} />
      {(["nl", "en"] as const).map((lang) => {
        const id = `intro-${lang}`;
        const nameId = `name-${lang}`;
        const nameField = lang === "nl" ? "nameNl" : "nameEn";
        const length = [...texts[lang]].length;
        const nameLength = [...names[lang]].length;
        const fields = (
          <fieldset className="flex min-w-0 flex-col gap-3">
            <legend className={lang === "nl" ? "font-display text-body font-bold" : "sr-only"}>{lang === "nl" ? m.nlLegend : m.enLegend}</legend>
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
                className={`${inputClass} max-w-prose`}
              />
              <span id={`${nameId}-hint`} className={`${hintClass} break-words`}>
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
              className={`${inputClass} max-w-prose`}
            />
            <span id={`${id}-count`} className={`text-body-sm tabular-nums ${length > max ? "font-medium text-danger" : "text-muted"}`}>
              {interpolate(m.counter, { count: length, max })}
            </span>
            <span id={`${id}-hint`} className={hintClass}>
              {m.fieldHint}
            </span>
            {lang === "nl" ? (
              <div className={hintClass}>
                <Disclosure summary={m.explain}>
                  <p className="max-w-prose">{m.fieldHintMore}</p>
                </Disclosure>
              </div>
            ) : null}
          </div>
          </fieldset>
        );
        return lang === "nl" ? (
          <div key={lang}>{fields}</div>
        ) : (
          <details key={lang} ref={enBlock} open={enInitiallyOpen}>
            <summary className="min-h-11 cursor-pointer py-2.5 font-display text-body font-bold">{m.enLegend}</summary>
            {fields}
          </details>
        );
      })}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="petrol" aria-disabled={saving || undefined}>
          {saving ? busy : m.save}
        </Button>
      </div>
      <FormStatus error={error} done={state.ok === true ? (state.changed ? m.done : m.unchanged) : ""} />
    </form>
  );
}
