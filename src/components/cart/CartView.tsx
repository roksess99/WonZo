"use client";

import Link from "next/link";
import { MAX_QUANTITY, type CartLine } from "@/lib/cart/cart";
import type { QuoteLine } from "@/lib/cart/quote";
import type { Locale } from "@/lib/i18n/config";
import { localizePath } from "@/lib/i18n/paths";
import { formatMoney } from "@/lib/money";
import { interpolate } from "@/lib/text";
import { ProductImage } from "../catalog/ProductImage";
import { AlertIcon, InfoIcon, TrashIcon, TruckIcon } from "../icons";
import { PaymentMethods, type PaymentLabels } from "../layout/PaymentMethods";
import { StateMessage } from "../ui";
import { CodeField, type CodeLabels } from "./CodeField";
import { QuantityStepper, type StepperLabels } from "./QuantityStepper";
import { cartActions, useCart, useCode } from "./store";
import { useQuote } from "./useQuote";

export type CartLabels = StepperLabels & CodeLabels & {
  /** How long price and items are held from the checkout (D-22), with the minutes filled in. */
  holdNote: string;
  loading: string;
  updating: string;
  itemsLabel: string;
  emptyTitle: string;
  emptyText: string;
  emptyAction: string;
  errorTitle: string;
  errorText: string;
  retry: string;
  unavailableTitle: string;
  unavailableText: string;
  sku: string;
  perPiece: string;
  removeNamed: string;
  limited: string;
  limitedOne: string;
  fixQuantity: string;
  gone: string;
  goneName: string;
  summaryTitle: string;
  subtotal: string;
  subtotalOne: string;
  shipping: string;
  shippingLarge: string;
  shippingFree: string;
  remainingForFree: string;
  largeItem: string;
  total: string;
  inclVat: string;
  delivery: string;
  checkout: string;
  checkoutNotYet: string;
  resolveFirst: string;
  continueShopping: string;
  noImage: string;
  payment: PaymentLabels;
};

const sameRef = (a: Pick<CartLine, "source" | "productId">, b: Pick<CartLine, "source" | "productId">) =>
  a.source === b.source && a.productId === b.productId;

/**
 * The cart: confirm that it is right (docs/SCHERMEN.md § Winkelwagen). The
 * browser knows only references; every price on this screen comes from the
 * quote endpoint, recalculated on each change. `checkoutOn`: whether the shop
 * takes orders yet (CHECKOUT_ENABLED).
 */
export function CartView({ locale, labels, checkoutOn }: { locale: Locale; labels: CartLabels; checkoutOn: boolean }) {
  const lines = useCart();
  const code = useCode();
  const { quote, current, busy, retry } = useQuote(lines, locale, code);

  const shopHref = localizePath(locale, "/");

  // Not known yet (server render, before hydration): a loading state, not "empty".
  if (lines === null) return <Loading label={labels.loading} />;
  if (lines.length === 0) {
    return <StateMessage title={labels.emptyTitle} text={labels.emptyText} action={{ href: shopHref, label: labels.emptyAction }} />;
  }

  if (!quote) {
    if (current?.kind === "unavailable" || current?.kind === "error") {
      const unavailable = current.kind === "unavailable";
      return (
        <StateMessage
          tone="warning"
          title={unavailable ? labels.unavailableTitle : labels.errorTitle}
          text={unavailable ? labels.unavailableText : labels.errorText}
        >
          <p>
            <button type="button" onClick={retry} className="min-h-11 rounded-md bg-petrol px-4 font-medium text-on-petrol">
              {labels.retry}
            </button>
          </p>
        </StateMessage>
      );
    }
    return <Loading label={labels.loading} />;
  }

  // Lines in the order of the cart; a line the quote does not know yet waits for the next answer.
  const shown = lines
    .map((line) => ({ line, quoted: quote.lines.find((q) => sameRef(q, line)) }))
    .filter((x): x is { line: CartLine; quoted: QuoteLine } => x.quoted !== undefined);
  const hasProblems = shown.some(({ quoted }) => quoted.status !== "ok");

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <ul aria-label={labels.itemsLabel} aria-busy={busy} className="flex flex-col divide-y divide-line rounded-md bg-surface ring-1 ring-line">
        {shown.map(({ line, quoted }) => (
          <CartRow key={`${line.source}:${line.productId}`} locale={locale} line={line} quoted={quoted} labels={labels} />
        ))}
      </ul>

      <section aria-labelledby="cart-summary" aria-busy={busy} className="flex flex-col gap-4 rounded-md bg-surface p-6 ring-1 ring-line">
        <h2 id="cart-summary" className="font-display text-h2">
          {labels.summaryTitle}
        </h2>
        <div className={`flex flex-col gap-2 tabular-nums ${busy ? "opacity-60" : ""}`}>
          <dl className="flex flex-col gap-2">
            <div className="flex justify-between gap-4">
              <dt>{quote.itemCount === 1 ? labels.subtotalOne : interpolate(labels.subtotal, { count: quote.itemCount })}</dt>
              <dd>{formatMoney(quote.subtotal)}</dd>
            </div>
            {quote.discount.amount > 0 && quote.code?.kind === "applied" ? (
              <div className="flex justify-between gap-4">
                <dt>{interpolate(labels.discount, { code: quote.code.code })}</dt>
                <dd>−{formatMoney(quote.discount)}</dd>
              </div>
            ) : null}
            {quote.shipping.standard.kind !== "none" ? (
              <div className="flex justify-between gap-4">
                <dt>{labels.shipping}</dt>
                <dd>{quote.shipping.standard.kind === "free" ? labels.shippingFree : formatMoney(quote.shipping.standard.amount)}</dd>
              </div>
            ) : null}
            {quote.shipping.large.amount > 0 ? (
              <div className="flex justify-between gap-4">
                <dt>{labels.shippingLarge}</dt>
                <dd>{formatMoney(quote.shipping.large)}</dd>
              </div>
            ) : null}
            <div className="flex items-baseline justify-between gap-4 border-t border-line pt-2 font-bold">
              <dt>{labels.total}</dt>
              <dd className="text-h2">{formatMoney(quote.total)}</dd>
            </div>
          </dl>
          {quote.shipping.standard.kind === "fee" ? (
            <p className="text-body-sm">{interpolate(labels.remainingForFree, { amount: formatMoney(quote.shipping.standard.remainingForFree) })}</p>
          ) : null}
          <p className="text-body-sm text-muted">{labels.inclVat}</p>
        </div>
        <CodeField code={code ?? ""} quote={quote} busy={busy} labels={labels} />
        {quote.delivery ? (
          <p className="flex items-start gap-2 text-body-sm">
            <TruckIcon className="mt-0.5 size-4 shrink-0" />
            <span>{interpolate(labels.delivery, { min: quote.delivery.minWorkingDays, max: quote.delivery.maxWorkingDays })}</span>
          </p>
        ) : null}
        {checkoutOn && !hasProblems && !busy ? (
          <>
            <Link
              href={localizePath(locale, "/afrekenen")}
              aria-describedby="cart-hold-note"
              className="inline-flex min-h-12 w-full items-center justify-center rounded-md bg-accent px-6 text-body font-bold text-accent-contrast"
            >
              {labels.checkout}
            </Link>
            {/* Before the step, not after: how long the price holds (D-22, owner 2026-11-17). */}
            <p id="cart-hold-note" className="flex items-start gap-2 text-body-sm">
              <InfoIcon className="mt-0.5 size-4 shrink-0" />
              <span>{labels.holdNote}</span>
            </p>
          </>
        ) : (
          <>
            {/* A button that cannot act says why (.claude/rules/frontend.md). */}
            <button
              type="button"
              aria-disabled="true"
              aria-describedby="checkout-status"
              className="min-h-12 w-full cursor-not-allowed rounded-md bg-line px-6 text-body font-bold text-foreground"
            >
              {labels.checkout}
            </button>
            <p id="checkout-status" role="status" className="text-body-sm text-muted">
              {hasProblems ? labels.resolveFirst : checkoutOn ? labels.updating : labels.checkoutNotYet}
            </p>
          </>
        )}
        {checkoutOn ? <PaymentMethods labels={labels.payment} /> : null}
        <Link href={shopHref} className="inline-flex min-h-11 items-center font-medium underline decoration-2 underline-offset-4">
          {labels.continueShopping}
        </Link>
        <span className="sr-only" role="status">
          {busy ? labels.updating : ""}
        </span>
      </section>
    </div>
  );
}

function CartRow({ locale, line, quoted, labels }: { locale: Locale; line: CartLine; quoted: QuoteLine; labels: CartLabels }) {
  const ref = { source: line.source, productId: line.productId };
  // Icon only (user's choice, 2026-12-12); the aria-label names the product
  // for screen readers and the title shows the same text on hover.
  const removeButton = (name: string) => {
    const label = interpolate(labels.removeNamed, { name });
    return (
      <button
        type="button"
        onClick={() => cartActions.remove(ref)}
        aria-label={label}
        title={label}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-background"
      >
        <TrashIcon className="size-5" />
      </button>
    );
  };

  if (quoted.status === "unavailable") {
    return (
      <li className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-warning">
          <AlertIcon className="mt-0.5 size-5 shrink-0" />
          <span>{labels.gone}</span>
        </p>
        {removeButton(labels.goneName)}
      </li>
    );
  }

  const p = quoted.product;
  const href = localizePath(locale, `/product/${p.slug}`);
  return (
    <li className="flex flex-col gap-3 p-4">
      <div className="flex gap-4">
        <Link href={href} className="w-20 shrink-0 sm:w-24" tabIndex={-1} aria-hidden="true">
          <ProductImage src={p.imageUrl ?? undefined} alt="" noImageText={labels.noImage} sizes="96px" />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Link href={href} className="inline-flex min-h-6 items-center font-medium underline decoration-1 underline-offset-4 hover:decoration-2">
            {p.name}
          </Link>
          <p className="text-body-sm text-muted tabular-nums">{interpolate(labels.sku, { sku: p.sku })}</p>
          <p className="text-body-sm tabular-nums">{interpolate(labels.perPiece, { price: formatMoney(quoted.unitPrice) })}</p>
          <p className="flex items-start gap-1.5 text-body-sm">
            <TruckIcon className="mt-0.5 size-4 shrink-0" />
            <span>{interpolate(labels.delivery, { min: p.delivery.minWorkingDays, max: p.delivery.maxWorkingDays })}</span>
          </p>
          {quoted.largeShipping ? (
            <p className="text-body-sm text-muted tabular-nums">{interpolate(labels.largeItem, { cost: formatMoney(quoted.largeShipping) })}</p>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <QuantityStepper
            id={`cart-qty-${line.productId}`}
            value={line.quantity}
            max={Math.min(p.stock, MAX_QUANTITY)}
            onChange={(n) => cartActions.setQuantity(ref, n)}
            labels={labels}
          />
          {removeButton(p.name)}
        </div>
        <p className="text-h2 font-bold tabular-nums">{formatMoney(quoted.lineTotal)}</p>
      </div>
      {quoted.status === "limited" ? (
        <div className="flex flex-wrap items-center gap-3 rounded-md bg-warning-soft p-3 text-body-sm text-warning">
          <InfoIcon className="size-4 shrink-0" />
          <span>{p.stock === 1 ? labels.limitedOne : interpolate(labels.limited, { stock: p.stock })}</span>
          <button
            type="button"
            onClick={() => cartActions.setQuantity(ref, p.stock)}
            className="min-h-11 rounded-md bg-surface px-3 font-medium text-foreground ring-1 ring-border"
          >
            {interpolate(labels.fixQuantity, { stock: p.stock })}
          </button>
        </div>
      ) : null}
    </li>
  );
}

function Loading({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      <span className="sr-only">{label}</span>
      {[0, 1].map((i) => (
        <div key={i} aria-hidden="true" className="h-32 animate-pulse rounded-md bg-surface ring-1 ring-line motion-reduce:animate-none" />
      ))}
    </div>
  );
}
