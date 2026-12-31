"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { savePriceRulesAction, type PriceRulesState } from "@/app/beheer/prijzen/actions";
import type { AdminMessages } from "@/lib/admin/messages";
import { formatMoney, money, type Money } from "@/lib/money";
import { euroText, percentText } from "@/lib/pricing/input";
import { breakdown, discountRoom, medianMarkupBp, priceArticle, priceEffect, rulesForGroup, sameMarkup, samePaymentCost, typedMarkup, typedPaymentCost, type Article, type Effect, type Typed } from "@/lib/pricing/preview";
import { interpolate } from "@/lib/text";
import { actionRow, Button, Card, confirmClass, ConfirmText, controlClass, FormStatus, hintClass, Notice, returnFocus } from "./ui";

type Labels = AdminMessages["prices"];
/** The articles carry purchase prices: only for whoever may see this screen. `example` names the typical one. */
export type PriceGroup = { key: string; label: string; markup: string; articles: Article[]; example: { index: number; name: string } | null };

const whole = (bp: number) => new Intl.NumberFormat("nl-NL", { maximumFractionDigits: 0 }).format(bp / 100);
const rate = (bp: number) => new Intl.NumberFormat("nl-NL", { maximumFractionDigits: 2 }).format(bp / 100);

function errorText(s: PriceRulesState, m: Labels, groups: PriceGroup[]): string | null {
  if (s.ok !== false) return null;
  switch (s.error) {
    case "markup":
      return m.errorMarkup;
    case "subcategory-markup":
      return interpolate(m.errorSubMarkup, { group: groups.find((g) => g.key === ("key" in s ? s.key : ""))?.label ?? "" });
    case "payment-cost":
      return m.errorPaymentCost;
    case "changed":
      return m.errorChanged;
    case "access":
      return m.errorAccess;
  }
}

type Example = { name: string; from: Money; to: Money; room: { amount: Money; percent: number } };

/** The example article of a group: its price now, and what it becomes. */
function exampleOf(g: PriceGroup, saved: Typed, typed: Typed): Example | null {
  const before = rulesForGroup(saved, g.key);
  const after = rulesForGroup(typed, g.key);
  if (!g.example || !before || !after) return null;
  const article = g.articles[g.example.index];
  const outcome = priceArticle(g.key, article, after);
  return { name: g.example.name, from: priceArticle(g.key, article, before).listPrice, to: outcome.listPrice, room: discountRoom(outcome) };
}

/** Name small, price large: "old → new" for the eye, a whole sentence for a screen reader. Cheaper or dearer is always said in words. */
function ExamplePrice({ example: { name, from, to }, m }: { example: Example; m: Labels }) {
  const difference = to.amount - from.amount;
  const word = difference ? interpolate(difference < 0 ? m.cheaper : m.dearer, { difference: formatMoney(money(Math.abs(difference))) }) : "";
  return (
    <>
      <p className="line-clamp-2 text-body-sm text-muted">{name}</p>
      {difference ? (
        <p className="tabular-nums">
          <span className="sr-only">{interpolate(m.priceSentence, { from: formatMoney(from), to: formatMoney(to), difference: word })}</span>
          <span aria-hidden="true">
            <span className="text-body-lg font-bold whitespace-nowrap">
              {formatMoney(from)} → {formatMoney(to)}
            </span>{" "}
            <span className="whitespace-nowrap">{word}</span>
          </span>
        </p>
      ) : (
        <p className="text-body-lg font-bold tabular-nums">{formatMoney(to)}</p>
      )}
    </>
  );
}

/** How many articles get cheaper or dearer, without the zeroes. */
function effectSentence({ total, cheaper, dearer, same }: Effect, m: Labels): string {
  if (same === total) return m.effectSame;
  const parts = [
    [cheaper, m.countCheaper],
    [dearer, m.countDearer],
    [same, m.countSame],
  ] as const;
  const said = parts.filter(([count]) => count > 0).map(([count, text]) => interpolate(text, { count }));
  const list = said.length > 1 ? `${said.slice(0, -1).join(", ")} ${m.and} ${said.at(-1)}` : said[0];
  return interpolate(m.effect, { articles: total === 1 ? m.productsOne : interpolate(m.products, { count: total }), parts: list });
}

/** Read aloud after a pause in typing, not at every key. */
function Announce({ text }: { text: string }) {
  const [said, setSaid] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => setSaid(text), 800);
    return () => clearTimeout(timer);
  }, [text]);
  return (
    <p role="status" className="sr-only">
      {said}
    </p>
  );
}

/** How one real price is built, moving along with what is typed. */
function HowPrice({ group, index, name, changed, typed, m }: { group: PriceGroup; index: number; name: string; changed: boolean; typed: Typed; m: Labels }) {
  const article = group.articles[index];
  const rules = rulesForGroup(typed, group.key);
  // Invalid input shows no amount at all, rather than a wrong one.
  if (!rules || typedMarkup(typed.def) === undefined) return <p className={hintClass}>{m.howInvalid}</p>;
  const outcome = priceArticle(group.key, article, rules);
  const parts = breakdown(article, outcome);
  const own = rules.markups.get(group.key) ?? rules.defaultMarkupBp;
  const markupLabel = outcome.raisedToFloor
    ? m.partMarkupFloor
    : own !== null
      ? interpolate(m.partMarkup, { percent: rate(own) })
      : parts.cost.amount > 0
        ? interpolate(m.partMarkupAdvised, { percent: whole((parts.markup.amount * 10_000) / parts.cost.amount) })
        : m.partMarkupPlain;
  const rows = [
    [m.partCost, formatMoney(parts.cost)],
    [markupLabel, formatMoney(parts.markup)],
    [interpolate(m.partVat, { rate: rate(article[2]) }), formatMoney(parts.vat)],
  ];
  return (
    <div className="flex max-w-md flex-col gap-2">
      <p className="font-medium break-words">{interpolate(changed ? m.howExampleNew : m.howExample, { name })}</p>
      <dl className="flex flex-col gap-1 tabular-nums">
        {rows.map(([label, amount]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt>{label}</dt>
            <dd className="whitespace-nowrap">{amount}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-t border-line pt-1 font-bold">
          <dt>{m.partPrice}</dt>
          <dd className="whitespace-nowrap">{formatMoney(parts.price)}</dd>
        </div>
      </dl>
      <p className={hintClass}>{m.noActions}</p>
    </div>
  );
}

/**
 * The price rule in one form (docs/BEHEER.md § Prijzen). It answers, before
 * anything is saved: what is a markup, do prices go up or down, and by how
 * many euros. First "Controleren", only then the save
 * (.claude/rules/beveiliging.md § Destructieve en financiële handelingen).
 * The server checks it all again.
 */
export function PriceRulesForm({
  version,
  defaultMarkup,
  paymentCost,
  groups,
  m,
  busy,
}: {
  version: number;
  defaultMarkup: string;
  paymentCost: string;
  groups: PriceGroup[];
  m: Labels;
  busy: string;
}) {
  const id = useId();
  const [def, setDef] = useState(defaultMarkup);
  const [pay, setPay] = useState(paymentCost);
  const [per, setPer] = useState<Record<string, string>>(Object.fromEntries(groups.map((g) => [g.key, g.markup])));
  const [step, setStep] = useState<"edit" | "review">("edit");
  const [local, setLocal] = useState<string | null>(null);
  const [state, save, saving] = useActionState<PriceRulesState, FormData>(async (prev, form) => {
    const next = await savePriceRulesAction(prev, form);
    if (next.ok) setStep("edit");
    return next;
  }, { ok: null });

  const saved: Typed = { def: defaultMarkup, pay: paymentCost, per: Object.fromEntries(groups.map((g) => [g.key, g.markup])) };
  // What a typed value will be once saved; text that is no value is shown as typed.
  const percent = (text: string, empty: string) => {
    const bp = typedMarkup(text);
    return bp === null ? empty : `${bp === undefined ? text.trim() : percentText(bp)} %`;
  };
  const changes: string[] = [];
  if (!sameMarkup(def, defaultMarkup)) changes.push(interpolate(m.change, { label: m.defaultLabel, from: percent(defaultMarkup, m.advised), to: percent(def, m.advised) }));
  if (!samePaymentCost(pay, paymentCost)) {
    const cents = typedPaymentCost(pay);
    changes.push(interpolate(m.change, { label: m.paymentLabel, from: `€ ${paymentCost}`, to: `€ ${cents === undefined ? pay.trim() : euroText(cents)}` }));
  }
  for (const g of groups) if (!sameMarkup(per[g.key] ?? "", g.markup)) changes.push(interpolate(m.change, { label: g.label, from: percent(g.markup, m.empty), to: percent(per[g.key] ?? "", m.empty) }));

  // Computed from exactly what is in the fields now: a count never lags behind them. A few hundred articles cost a few milliseconds.
  const typed: Typed = { def, pay, per };
  const unchanged = !changes.length;
  const effect: Effect | null = priceEffect(groups, saved, typed);
  const effectText = unchanged ? m.effectUnchanged : effect ? effectSentence(effect, m) : m.effectInvalid;
  // The advised price only holds for the groups without a markup of their own.
  const advisedGroups = groups.filter((g) => g.markup === "");
  const median = medianMarkupBp(advisedGroups.flatMap((g) => g.articles));
  const first = groups.find((g) => g.example);

  function review() {
    if (typedMarkup(def) === undefined) return setLocal(m.errorMarkup);
    if (typedPaymentCost(pay) === undefined) return setLocal(m.errorPaymentCost);
    const bad = groups.find((g) => typedMarkup(per[g.key] ?? "") === undefined);
    if (bad) return setLocal(interpolate(m.errorSubMarkup, { group: bad.label }));
    setLocal(null);
    setStep("review");
  }

  /** What an empty field of this group means right now. */
  const inherited = (g: PriceGroup) => {
    const fallback = typedMarkup(def);
    if (fallback === undefined) return "";
    if (fallback !== null) return interpolate(m.usesDefault, { percent: rate(fallback) });
    const own = medianMarkupBp(g.articles);
    return own === null ? m.usesAdvisedPlain : interpolate(m.usesAdvised, { percent: whole(own) });
  };

  const examples =
    step === "review"
      ? groups.flatMap((g) => {
          const example = exampleOf(g, saved, typed);
          return example && example.from.amount !== example.to.amount ? [{ key: g.key, label: g.label, example }] : [];
        })
      : [];

  const input = `${controlClass} tabular-nums`;
  const bad = "text-body-sm font-medium text-danger";
  const badDef = typedMarkup(def) === undefined;
  const badPay = typedPaymentCost(pay) === undefined;
  const message = local ?? errorText(state, m, groups);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <fieldset disabled={step === "review"} className="flex min-w-0 flex-col gap-6">
        <Card titleId="how" title={m.howTitle}>
          <p className="max-w-prose">{m.howText}</p>
          {first?.example ? <HowPrice group={first} index={first.example.index} name={first.example.name} changed={!unchanged} typed={typed} m={m} /> : <p className={hintClass}>{m.noProducts}</p>}
        </Card>

        <Card titleId="yours" title={m.yourTitle}>
          <p className="max-w-prose">
            {defaultMarkup !== "" ? interpolate(m.nowMarkup, { percent: defaultMarkup }) : advisedGroups.length === groups.length ? m.nowAdvised : advisedGroups.length ? m.nowAdvisedSome : ""}
            {defaultMarkup === "" && median !== null ? ` ${interpolate(m.nowMedian, { percent: whole(median) })}` : ""}
          </p>
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-def`} className="font-medium">
              {m.defaultLabel}
            </label>
            <input id={`${id}-def`} inputMode="decimal" value={def} onChange={(e) => setDef(e.target.value)} aria-invalid={badDef || undefined} aria-describedby={`${id}-def-hint${badDef ? ` ${id}-def-bad` : ""}`} className={`${input} w-full max-w-40`} />
            <p id={`${id}-def-hint`} className={hintClass}>
              {m.defaultHint}
            </p>
            {badDef ? (
              <p id={`${id}-def-bad`} className={bad}>
                {m.errorMarkup}
              </p>
            ) : null}
          </div>
          <p className="font-bold tabular-nums">{effectText}</p>
          <Announce text={effectText} />
        </Card>

        <Card titleId="groups" title={m.groupsTitle}>
          <p className="max-w-prose text-body-sm text-muted">
            {m.groupsHint} {m.roomExplain}
          </p>
          <ul className="flex flex-col divide-y divide-line">
            {groups.map((g) => {
              const value = per[g.key] ?? "";
              const wrong = typedMarkup(value) === undefined;
              const example = exampleOf(g, saved, typed);
              return (
                <li key={g.key} className="grid min-w-0 gap-2 py-4 md:grid-cols-[minmax(0,1fr)_11rem_minmax(0,1.4fr)] md:gap-4">
                  <div className="min-w-0 break-words">
                    <h3 id={`${id}-${g.key}-name`} className="font-medium">
                      {g.label}
                    </h3>
                    <p className="text-body-sm text-muted tabular-nums">{g.articles.length === 1 ? m.productsOne : interpolate(m.products, { count: g.articles.length })}</p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label id={`${id}-${g.key}-label`} htmlFor={`${id}-${g.key}`} className="text-body-sm font-medium">
                      {m.colMarkup}
                    </label>
                    <input
                      id={`${id}-${g.key}`}
                      inputMode="decimal"
                      value={value}
                      onChange={(e) => setPer({ ...per, [g.key]: e.target.value })}
                      aria-labelledby={`${id}-${g.key}-name ${id}-${g.key}-label`}
                      aria-invalid={wrong || undefined}
                      aria-describedby={`${id}-${g.key}-note`}
                      className={`${input} w-full max-w-40`}
                    />
                    <p id={`${id}-${g.key}-note`} className={wrong ? bad : hintClass}>
                      {wrong ? m.errorField : value.trim() === "" ? inherited(g) : ""}
                    </p>
                  </div>
                  <div className="flex min-w-0 flex-col gap-1 break-words tabular-nums">
                    {!g.example ? <p className={hintClass}>{m.noProducts}</p> : null}
                    {example ? (
                      <>
                        <ExamplePrice example={example} m={m} />
                        <p className={hintClass}>{example.room.amount.amount ? interpolate(m.room, { amount: formatMoney(example.room.amount), percent: example.room.percent }) : m.roomNone}</p>
                      </>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card titleId="payment" title={m.payTitle}>
          <p className="max-w-prose">{m.floorExplain}</p>
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-pay`} className="font-medium">
              {m.paymentLabel}
            </label>
            <input id={`${id}-pay`} inputMode="decimal" value={pay} onChange={(e) => setPay(e.target.value)} aria-invalid={badPay || undefined} aria-describedby={`${id}-pay-hint${badPay ? ` ${id}-pay-bad` : ""}`} className={`${input} w-full max-w-40`} />
            <p id={`${id}-pay-hint`} className={hintClass}>
              {m.paymentHint}
            </p>
            {badPay ? (
              <p id={`${id}-pay-bad`} className={bad}>
                {m.errorPaymentCost}
              </p>
            ) : null}
          </div>
        </Card>
      </fieldset>

      {step === "edit" ? (
        <div key="edit">
          <Button id={`${id}-review`} type="button" variant="petrol" onClick={review}>
            {m.review}
          </Button>
        </div>
      ) : (
        <form key="review" action={save} className={`${confirmClass} break-words`}>
          <input type="hidden" name="version" value={version} />
          <input type="hidden" name="defaultMarkup" value={def} />
          <input type="hidden" name="paymentCost" value={pay} />
          {groups.map((g) => (
            <input key={g.key} type="hidden" name={`markup:${g.key}`} value={per[g.key] ?? ""} />
          ))}
          <ConfirmText>{m.reviewTitle}</ConfirmText>
          {changes.length ? (
            <>
              {effect?.cheaper ? <Notice tone="warn" title={`${m.warning} ${effectSentence(effect, m)}`} /> : effect ? <p className="font-bold tabular-nums">{effectSentence(effect, m)}</p> : null}
              <p>{m.reviewText}</p>
              <ul className="list-disc ps-6">
                {changes.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
              {examples.length ? (
                <>
                  <p>{m.examplesTitle}</p>
                  <ul className="flex flex-col divide-y divide-line">
                    {examples.map((x) => (
                      <li key={x.key} className="py-2">
                        <p className="font-medium">{x.label}</p>
                        <ExamplePrice example={x.example} m={m} />
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </>
          ) : (
            <p>{m.noChanges}</p>
          )}
          <div className={actionRow}>
            {changes.length ? (
              <Button type="submit" variant="primary" aria-disabled={saving} onClick={(e) => saving && e.preventDefault()}>
                {saving ? busy : m.save}
              </Button>
            ) : null}
            <Button type="button" variant="link" onClick={() => returnFocus(`${id}-review`, () => setStep("edit"))}>
              {m.back}
            </Button>
          </div>
        </form>
      )}
      <FormStatus error={message} done={state.ok ? (state.changed ? m.done : m.unchanged) : ""} />
    </div>
  );
}
