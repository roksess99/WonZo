import type { AdminMessages } from "@/lib/admin/messages";
import type { SupplierHealth } from "@/lib/catalog/supplier-status";
import type { MailHealth } from "@/lib/mail";
import type { PaymentHealth } from "@/lib/payments/health";
import { refundClock, refundDeadline } from "@/lib/returns/amount";
import { interpolate } from "@/lib/text";
import Link from "next/link";
import { shortDate } from "./format";
import { linkClass, Notice as NoticeBox } from "./ui";

type Notice = { tone: "danger" | "info"; title: string; text?: string; returns?: boolean };

/** How purchasing at the supplier stands (SUPPLIER_ORDERING), with the purchase orders that wait. */
export type OrderingStatus = { mode: "off" | "sandbox" | "live" | "bad-config"; waiting: number };

function mailNotices(h: MailHealth, m: AdminMessages["health"]): Notice[] {
  switch (h.state) {
    case "not-configured":
      return [{ tone: "danger", title: m.mailNotConfigured }];
    case "bad-config":
      return [{ tone: "danger", title: m.mailBadConfig, text: m.mailBadConfigText }];
    case "held":
      return [{ tone: "info", title: m.mailHeld }];
    case "redirect":
      return [{ tone: "info", title: interpolate(m.mailRedirect, { to: h.to }) }];
    case "login-failed":
      return [{ tone: "danger", title: m.mailLoginFailed, text: m.mailLoginFailedText }];
    case "ok":
      return [];
  }
}

function orderingNotices(o: OrderingStatus, m: AdminMessages["health"]): Notice[] {
  switch (o.mode) {
    case "bad-config":
      return [{ tone: "danger", title: m.orderingBadConfig, text: m.orderingBadConfigText }];
    case "off":
      return [{ tone: "info", title: o.waiting === 1 ? m.orderingOffOne : interpolate(m.orderingOff, { count: o.waiting }), text: m.orderingOffText }];
    case "sandbox":
      return [{ tone: "info", title: m.orderingSandbox }];
    case "live":
      return [];
  }
}

function paymentNotices(h: PaymentHealth, m: AdminMessages["health"]): Notice[] {
  switch (h.state) {
    case "no-key":
      return [{ tone: "danger", title: m.mollieNoKey, text: m.mollieNoKeyText }];
    case "bad-config":
      return [{ tone: "danger", title: m.mollieBadConfig, text: m.mollieBadConfigText }];
    case "refused":
      return [{ tone: "danger", title: interpolate(m.mollieRefused, { status: h.status }), text: m.mollieRefusedText }];
    case "unreachable":
      return [{ tone: "danger", title: m.mollieUnreachable, text: m.mollieUnreachableText }];
    case "methods-inactive":
      return [
        { tone: "danger", title: h.active.length ? interpolate(m.mollieInactive, { methods: h.inactive.join(", ") }) : m.mollieNoneActive, text: m.mollieInactiveText },
        ...(h.testMode ? [{ tone: "info" as const, title: m.mollieTestMode }] : []),
      ];
    case "ok":
      return h.testMode ? [{ tone: "info", title: m.mollieTestMode }] : [];
  }
}

function supplierNotices(h: SupplierHealth, m: AdminMessages["health"]): Notice[] {
  switch (h.state) {
    case "no-key":
      return [{ tone: "info", title: m.bigbuyNoKey }];
    case "refused":
      return [{ tone: "danger", title: interpolate(m.bigbuyRefused, { since: shortDate(h.since) }), text: m.bigbuyRefusedText }];
    case "unreachable":
      return [{ tone: "danger", title: interpolate(m.bigbuyUnreachable, { since: shortDate(h.since) }), text: m.bigbuyUnreachableText }];
    case "quiet":
      return [{ tone: "danger", title: m.bigbuyQuiet, text: m.bigbuyQuietText }];
    case "ok":
      return [];
  }
}

/**
 * Returns that wait, for everyone (the law has a clock on them, docs/RETOUREN.md):
 * red once the first deadline is near or past.
 */
function returnNotices(r: { count: number; earliestRequestedAt: Date | null } | null, now: Date, m: AdminMessages["health"]): Notice[] {
  if (!r || !r.count || !r.earliestRequestedAt) return [];
  const clock = refundClock(r.earliestRequestedAt, now);
  const one = r.count === 1;
  const title = interpolate(clock === "late" ? (one ? m.returnsLateOne : m.returnsLate) : one ? m.returnsWaitingOne : m.returnsWaiting, { count: r.count, date: shortDate(refundDeadline(r.earliestRequestedAt)) });
  return [{ tone: clock === "ok" ? "info" : "danger", title, text: m.returnsWaitingText, returns: true }];
}

/**
 * Red at the top for everyone, whatever their role: a shop where nobody can
 * pay is not a question of permissions (docs/BEHEER.md § Een werkende
 * sleutel is geen werkende kassa).
 */
export function HealthAlerts({
  payment,
  supplier,
  ordering,
  mail,
  returns,
  now,
  m,
  tone,
  returnsLink,
}: {
  payment: PaymentHealth;
  supplier: SupplierHealth;
  ordering: OrderingStatus;
  mail: MailHealth;
  returns: { count: number; earliestRequestedAt: Date | null } | null;
  now: Date;
  m: AdminMessages["health"];
  /** The overview shows the red ones above the work and the rest below it. */
  tone: Notice["tone"];
  /** Only for whoever may open the returns. */
  returnsLink: { href: string; label: string } | null;
}) {
  const notices = [...paymentNotices(payment, m), ...supplierNotices(supplier, m), ...returnNotices(returns, now, m), ...mailNotices(mail, m), ...orderingNotices(ordering, m)].filter((n) => n.tone === tone);
  if (!notices.length) return null;
  return (
    <ul className="flex flex-col gap-3">
      {notices.map((n) => (
        <li key={n.title}>
          <NoticeBox tone={n.tone} title={n.title}>
            {n.text ? <p className="text-body-sm">{n.text}</p> : null}
            {n.returns && returnsLink ? (
              <p>
                <Link href={returnsLink.href} className={`${linkClass} font-medium decoration-2`}>
                  {returnsLink.label}
                </Link>
              </p>
            ) : null}
          </NoticeBox>
        </li>
      ))}
    </ul>
  );
}
