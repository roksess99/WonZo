// The panel's building blocks (WZ-7): one place for the card, the buttons, the
// fields, the tabs, the status labels and the messages, so every screen looks
// and behaves the same. Only tokens from docs/BRAND.md. Used by server pages
// and client components alike: no hooks and no server code here.

import Link from "next/link";
import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { AlertIcon, CheckIcon, ChevronIcon, InfoIcon } from "../icons";

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

// ── Page and card ──────────────────────────────────────────────────────────

/** A link that stands on its own (not inside a sentence): 44 px high. */
export const linkClass = "inline-flex min-h-11 items-center underline underline-offset-4";

export function PageHeader({ title, intro, back }: { title: ReactNode; intro?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="flex flex-col gap-2">
      {back ? (
        <p>
          <Link href={back.href} className={linkClass}>
            {back.label}
          </Link>
        </p>
      ) : null}
      <h1 className="font-display text-h2 font-bold break-words tabular-nums">{title}</h1>
      {intro ? <p className="max-w-prose text-muted">{intro}</p> : null}
    </div>
  );
}

export const cardClass = "flex min-w-0 flex-col rounded-md bg-surface p-4 ring-1 ring-line sm:p-6";

/** A section; with `title` it gets its heading, and `titleId` names it. */
export function Card({ title, titleId, gap = "gap-3", className, children, ...rest }: { title?: ReactNode; titleId?: string; gap?: "gap-2" | "gap-3" | "gap-4" } & Omit<HTMLAttributes<HTMLElement>, "title">) {
  return (
    <section aria-labelledby={title ? titleId : undefined} className={cx(cardClass, gap, className)} {...rest}>
      {title ? (
        <h2 id={titleId} className="font-display text-h2 font-semibold">
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}

// ── Buttons ────────────────────────────────────────────────────────────────

const VARIANTS = {
  /** The one main action of a screen. */
  primary: "bg-accent font-bold text-accent-contrast hover:brightness-95",
  secondary: "bg-surface font-bold ring-1 ring-border hover:bg-background",
  petrol: "bg-petrol font-bold text-on-petrol hover:brightness-110",
  /** Opens something that is hard to undo. */
  danger: "bg-surface font-bold text-danger ring-1 ring-border hover:bg-background",
  /** Confirms moving money or removing something. */
  dangerSolid: "bg-danger font-bold text-on-petrol hover:brightness-95",
  /** "Back", "not after all". */
  link: "font-medium underline underline-offset-4",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

export const buttonClass = (variant: ButtonVariant) => cx("inline-flex min-h-11 w-full items-center justify-center rounded-md px-4 py-2 text-center sm:w-auto", VARIANTS[variant]);

/**
 * `type` is required on purpose. Where a type="button" can change into a
 * type="submit" in the same place, give both their own `key`: React reuses the
 * element otherwise, and the same click submits the form.
 */
export function Button({ variant = "secondary", className, ...button }: { variant?: ButtonVariant; type: "button" | "submit" } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={cx(buttonClass(variant), className)} {...button} />;
}

/** Buttons side by side; on a phone below each other, over the full width. */
export const actionRow = "flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center";

/** The block around a confirmation. */
export const confirmClass = "flex flex-col gap-3 rounded-md border-l-4 border-warning bg-warning-soft p-4";

/** A part that is closed until asked for. Never for a warning, an error or an amount to confirm. */
export function Disclosure({ summary, children }: { summary: ReactNode; children: ReactNode }) {
  return (
    <details>
      <summary className="min-h-11 cursor-pointer py-2.5 font-medium">{summary}</summary>
      <div className="flex flex-col gap-2">{children}</div>
    </details>
  );
}

/** A form that only shows when asked for, opened by what looks like a button. It stays in the page, so typed values and errors stay. */
export function NewPanel({ summary, children }: { summary: ReactNode; children: ReactNode }) {
  return (
    <details className="group/panel">
      <summary className={cx(buttonClass("secondary"), "cursor-pointer gap-2 [&::-webkit-details-marker]:hidden")}>
        {summary}
        <ChevronIcon className="size-5 shrink-0 group-open/panel:rotate-90" />
      </summary>
      <div className={cx(cardClass, "mt-3 gap-4")}>{children}</div>
    </details>
  );
}

// ── Focus around a confirmation (docs/ACCESSIBILITY.md) ────────────────────
// Without hooks, so this file stays usable from server pages too.

/** A stable ref: React calls it when the element appears, not on every render. */
export const focusOnMount = (el: HTMLElement | null) => el?.focus();

/** The sentence that says what will happen: the focus goes there, never to the button that does it. */
export function ConfirmText({ className = "font-medium", children }: { className?: string; children: ReactNode }) {
  return (
    <p ref={focusOnMount} tabIndex={-1} className={className}>
      {children}
    </p>
  );
}

/** "Not after all": close, and put the focus back on the button that opened it (it exists again after the redraw). */
export function returnFocus(openerId: string, close: () => void) {
  close();
  requestAnimationFrame(() => document.getElementById(openerId)?.focus());
}

// ── Fields ─────────────────────────────────────────────────────────────────

/** Without a width, so a short number field can be narrower. 16 px text: no zoom on a phone. */
export const controlClass = "min-h-11 min-w-0 rounded-sm border border-border bg-surface px-3 py-2 text-body text-foreground";
export const inputClass = `${controlClass} w-full`;
export const hintClass = "text-body-sm text-muted";

/** Label above, hint and error below and linked with aria-describedby (docs/ACCESSIBILITY.md). */
export function TextField({ id, label, hint, error, width = "w-full", className, ...input }: { id: string; label: string; hint?: string; error?: string | null; width?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const described = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input id={id} aria-describedby={described} aria-invalid={error ? true : undefined} className={cx(controlClass, width, className)} {...input} />
      {hint ? (
        <p id={`${id}-hint`} className={hintClass}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-body-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function FieldError({ text, id }: { text: string | null; id?: string }) {
  return text ? (
    <p id={id} role="alert" className="text-body-sm font-medium text-danger">
      {text}
    </p>
  ) : null;
}

/** The answer under a form. Always in the page, so a screen reader hears it arrive. */
export function FormStatus({ error, done, id }: { error: string | null; done: string; id?: string }) {
  return (
    <p id={id} role="status" className={cx("text-body-sm", error ? "font-medium text-danger" : "text-success")}>
      {error ?? done}
    </p>
  );
}

// ── Tabs and paging ────────────────────────────────────────────────────────

export const pillClass = (current: boolean) =>
  cx("inline-flex min-h-11 items-center rounded-md px-4 font-medium ring-1 ring-line", current ? "bg-petrol text-on-petrol" : "bg-surface hover:bg-background");

/** `reload`: a plain link that loads the page anew instead of next/link. */
export function Tabs({ label, items, reload = false }: { label: string; items: { key: string | number; href: string; label: ReactNode; current: boolean }[]; reload?: boolean }) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-2">
        {items.map((t) => (
          <li key={t.key}>
            {reload ? (
              <a href={t.href} aria-current={t.current ? "page" : undefined} className={pillClass(t.current)}>
                {t.label}
              </a>
            ) : (
              <Link href={t.href} aria-current={t.current ? "page" : undefined} className={pillClass(t.current)}>
                {t.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Pagination({ status, previous, next }: { status: string; previous: { href: string; label: string } | null; next: { href: string; label: string } | null }) {
  return (
    <nav aria-label={status} className="flex flex-wrap items-center gap-x-4">
      {previous ? (
        <Link href={previous.href} className={linkClass}>
          {previous.label}
        </Link>
      ) : null}
      <span className={hintClass}>{status}</span>
      {next ? (
        <Link href={next.href} className={linkClass}>
          {next.label}
        </Link>
      ) : null}
    </nav>
  );
}

// ── Status and messages ────────────────────────────────────────────────────

const BADGES = {
  neutral: { icon: InfoIcon, class: "bg-background text-foreground ring-1 ring-line" },
  good: { icon: CheckIcon, class: "bg-success-soft text-success" },
  warn: { icon: AlertIcon, class: "bg-warning-soft text-warning" },
  bad: { icon: AlertIcon, class: "bg-danger-soft text-danger" },
} as const;

export type Tone = keyof typeof BADGES;

/** Every status name of orders, payments, refunds, purchases, returns, admins and promotions that is not neutral. */
const TONES: Record<string, Tone> = {
  PAID: "good",
  DELIVERED: "good",
  COMPLETED: "good",
  REFUNDED: "good",
  SUCCEEDED: "good",
  active: "good",
  running: "good",
  PAYMENT_FAILED: "bad",
  FAILED: "bad",
  REJECTED: "bad",
  CHARGED_BACK: "bad",
  UNKNOWN: "warn",
  PARTIALLY_FULFILLED: "warn",
  PARTIALLY_SHIPPED: "warn",
};

export const toneOf = (status: string): Tone => TONES[status] ?? "neutral";

/** A status is an icon and a word, never a colour alone (WCAG 1.4.1). */
export function StatusBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  const { icon: Icon, class: colours } = BADGES[tone];
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-sm px-2 py-0.5 align-middle text-label font-semibold whitespace-nowrap", colours)}>
      <Icon className="size-4 shrink-0" />
      {children}
    </span>
  );
}

const NOTICES = {
  danger: { icon: AlertIcon, box: "border-danger bg-danger-soft", mark: "text-danger" },
  warn: { icon: AlertIcon, box: "border-warning bg-warning-soft", mark: "text-warning" },
  good: { icon: CheckIcon, box: "border-success bg-success-soft", mark: "text-success" },
  info: { icon: InfoIcon, box: "border-petrol bg-surface ring-1 ring-line", mark: "" },
} as const;

/** A message with a bar and an icon. A problem is announced at once, the rest politely. */
export function Notice({ tone, title, children }: { tone: keyof typeof NOTICES; title?: ReactNode; children?: ReactNode }) {
  const { icon: Icon, box, mark } = NOTICES[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cx("flex gap-3 rounded-md border-l-4 p-4", box)}>
      <Icon className={cx("mt-0.5 size-5 shrink-0", mark)} />
      <div className="flex min-w-0 flex-col gap-1 break-words">
        {title ? <p className="font-bold">{title}</p> : null}
        {children}
      </div>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="text-muted">{children}</p>;
}

// ── Tables that read as blocks on a narrow screen ──────────────────────────
// Changing `display` drops the table meaning in Safari: give table elements
// their role. Inputs are rendered once, only their place changes.

export const stack = {
  table: "block w-full md:table",
  head: "hidden md:table-header-group",
  body: "block md:table-row-group",
  row: "flex flex-col gap-1 border-b border-line py-3 last:border-b-0 md:table-row md:py-0",
  cell: "block md:table-cell md:py-2 md:pe-4 md:align-middle",
  /** The column name before the value, where the header row is hidden. */
  label: "text-body-sm text-muted md:hidden",
} as const;
