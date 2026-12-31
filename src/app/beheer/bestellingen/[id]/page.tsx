import { notFound } from "next/navigation";
import { holdText } from "@/components/admin/AttentionList";
import { auditAction, auditActor, orderEventProvider } from "@/components/admin/audit";
import { dateTime, shortDate, time, vatRate } from "@/components/admin/format";
import { OrderActionsPanel } from "@/components/admin/OrderActionsPanel";
import { orderProblems } from "@/components/admin/order-problems";
import { purchaseNotice, purchaseNoticeText } from "@/components/admin/purchase-notice";
import { ReturnCard } from "@/components/admin/ReturnCard";
import { Card, cardClass, Disclosure, EmptyState, linkClass, Notice, PageHeader, StatusBadge, toneOf } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/access";
import { adminMessages } from "@/lib/admin/messages";
import { adminOptions } from "@/lib/admin/order-actions";
import { readAdminOrder } from "@/lib/admin/orders";
import { can } from "@/lib/admin/permissions";
import { orderingMode } from "@/lib/catalog/ordering";
import { getPool, hasDatabase } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { withdrawalEndsAt } from "@/lib/returns/amount";
import { interpolate } from "@/lib/text";

export async function generateMetadata({ params }: PageProps<"/beheer/bestellingen/[id]">) {
  await requirePage("bestellingen");
  await params;
  // The id in the address is not the order number: a title without it.
  return { title: adminMessages().order.pageTitle };
}

const safeOrderingMode = () => {
  try {
    return orderingMode(process.env);
  } catch {
    return "off";
  }
};

const orderId = (raw: string) => (/^[1-9]\d{0,15}$/.test(raw) ? Number(raw) : null);

/**
 * One order, as a control screen: purchasing is automatic (D-04), so this
 * says at a glance whether everything went right, and if not, what the
 * choices are (docs/BEHEER.md § De bestelling zelf).
 */
export default async function AdminOrderPage({ params }: PageProps<"/beheer/bestellingen/[id]">) {
  const admin = await requirePage("bestellingen");
  const m = adminMessages();
  const { id } = await params;
  const oid = orderId(id);
  const order = oid && hasDatabase ? await readAdminOrder(getPool(), oid) : null;
  // A real 404, also for the admin (docs/CHECKLIST.md § Techniek).
  if (!order) notFound();
  const c = order.customer;
  const orderingOff = safeOrderingMode() === "off";
  const now = new Date();
  const options = adminOptions(order);
  const hold = order.holdReason ? holdText(m, order.holdReason) : null;
  // A different amount came in: the panel says that itself, with both amounts first.
  const amountHeld = options.heldUnpaid && order.holdReason === "AMOUNT_MISMATCH";
  // Why a purchase stands still, above the buttons: the same cases as "Vraagt aandacht".
  // An unknown answer is asked about whatever became of the order.
  const purchaseNotices = order.purchases
    .filter((p) => order.status === "FULFILLMENT_PENDING" || p.status === "UNKNOWN")
    .flatMap((p) => {
      const n = purchaseNotice(p, order.holdReason !== null, orderingOff, now);
      return n ? [{ key: p.id, ...purchaseNoticeText(n, order.reference, m) }] : [];
    });
  const notices = [...purchaseNotices, ...orderProblems(order, now, m)];
  // Cancelling a paid order before purchasing is always offered; the block only turns red when something is wrong.
  const needsAttention = notices.length > 0 || order.holdReason !== null || options.refundPayments.length > 0 || options.heldUnpaid || options.acceptPrice !== null || options.retryPurchase !== null || options.resendMails.length > 0;
  const hasActions = needsAttention || options.cancel !== null || options.markDelivered;
  const withdrawalEnds = withdrawalEndsAt(order.deliveredAt);
  const cancelled = order.status === "CANCELLED";
  // Money still waits on the owner or on Mollie: the returns move up.
  const returnOpen = order.returns.some((r) => r.status === "REQUESTED" || r.status === "RECEIVED" || r.status === "REFUNDING");
  const actorOf = (actor: string, provider?: string) => auditActor(m, actor, provider);

  // Keyed: when the returns change place, React keeps what was typed in them.
  const returnsCard = (
    <Card key="returns" titleId="returns" title={m.order.returnsTitle}>
      {order.returns.length ? (
        order.returns.map((r) => <ReturnCard key={r.id} r={r} m={m} canAct={can(admin.role, "retouren")} canRefund={can(admin.role, "terugbetalen")} now={now} showOrder={false} />)
      ) : (
        <EmptyState>{m.order.returnsNone}</EmptyState>
      )}
    </Card>
  );

  return (
    <>
      <div className="flex flex-col gap-1 break-words">
        <PageHeader title={order.reference} back={{ href: "/beheer/bestellingen", label: m.order.back }} />
        <p className="flex flex-wrap gap-2">
          <StatusBadge tone={toneOf(order.status)}>{m.status[order.status]}</StatusBadge>
          {order.holdReason ? <StatusBadge tone="bad">{m.orders.onHold}</StatusBadge> : null}
        </p>
        <p className="text-muted">
          {interpolate(m.order.placedOn, { date: dateTime(order.createdAt) })}
          {order.paidAt ? ` · ${interpolate(m.order.paidOn, { date: dateTime(order.paidAt) })}` : ""}
        </p>
        {order.status === "PAID" && order.cancelWindowEndsAt && order.cancelWindowEndsAt > new Date() ? (
          <p>{interpolate(m.order.windowUntil, { time: time(order.cancelWindowEndsAt) })}</p>
        ) : null}
        {(order.status === "PENDING_PAYMENT" || order.status === "PAYMENT_FAILED") && !options.heldUnpaid ? <p>{interpolate(m.order.notPaidUntil, { time: shortDate(order.snapshotExpiresAt) })}</p> : null}
        {order.shippedAt || order.deliveredAt ? (
          <p>
            {[
              order.shippedAt ? interpolate(m.order.shippedOn, { date: shortDate(order.shippedAt) }) : null,
              order.deliveredAt ? interpolate(m.order.deliveredOn, { date: shortDate(order.deliveredAt) }) : null,
              withdrawalEnds ? interpolate(m.order.withdrawalUntil, { date: shortDate(withdrawalEnds) }) : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        ) : null}
      </div>

      {hasActions ? (
        <Card titleId="actions" title={hold ? m.actions.holdTitle : m.actions.title} className={needsAttention ? "border-l-4 border-danger" : ""}>
          {notices.map((n) => (
            <Notice key={n.key} tone="warn" title={n.title}>
              {n.text ? <p className="text-body-sm">{n.text}</p> : null}
              {n.detail ? <p className="text-body-sm text-muted">{n.detail}</p> : null}
            </Notice>
          ))}
          {/* Directly above the buttons: who releases a chargeback has read that the money is gone. */}
          {hold && !amountHeld ? (
            <p>
              <span className="font-medium">{hold.what.charAt(0).toUpperCase() + hold.what.slice(1)}.</span> {hold.todo}
            </p>
          ) : null}
          <OrderActionsPanel reference={order.reference}
            orderId={order.id}
            holdReason={order.holdReason}
            options={options}
            canManage={can(admin.role, "bestellingen")}
            canRefund={can(admin.role, "terugbetalen")}
            mailKinds={m.attention.mailKinds}
            paidVsTotal={options.heldUnpaid && options.cancel && options.cancel.refund.amount > 0 ? interpolate(m.order.paidVsTotal, { paid: formatMoney(options.cancel.refund), total: formatMoney(order.total) }) : null}
            heldTodo={amountHeld ? (hold?.todo ?? null) : null}
            m={m.actions}
          />
        </Card>
      ) : null}

      {returnOpen ? returnsCard : null}

      <Card key="purchase" titleId="purchase" title={m.order.purchaseTitle} gap="gap-2" className="break-words">
        {order.purchases.length ? (
          <ul className="flex flex-col gap-4">
            {order.purchases.map((p) => (
              <li key={p.id} className="flex flex-col gap-1 tabular-nums">
                <p className="font-medium">
                  <StatusBadge tone={toneOf(p.status)}>{m.purchaseStatus[p.status]}</StatusBadge>
                  {p.status === "DRAFT" && orderingOff ? <span className="ms-2 text-body-sm font-normal text-muted">{m.order.purchaseWaitingOff}</span> : null}
                </p>
                {p.supplierOrderRef ? <p className="text-body-sm">{interpolate(m.order.purchaseSupplierRef, { ref: p.supplierOrderRef })}</p> : null}
                <p className="text-body-sm text-muted">{interpolate(m.order.purchaseExpected, { amount: formatMoney(p.expectedCost) })}</p>
                {p.checkedProducts && p.checkedTotal ? (
                  <p className="text-body-sm text-muted">{interpolate(m.order.purchaseChecked, { products: formatMoney(p.checkedProducts), total: formatMoney(p.checkedTotal) })}</p>
                ) : null}
                {p.checkedProducts && p.checkedProducts.amount !== p.expectedCost.amount ? (
                  // docs/BEHEER.md § De bestelling zelf: a purchase price other than the frozen one is said, not left to compare.
                  <p className={`text-body-sm font-medium ${p.checkedProducts.amount > p.expectedCost.amount ? "text-warning" : ""}`}>
                    {interpolate(p.checkedProducts.amount > p.expectedCost.amount ? m.order.purchaseDearer : m.order.purchaseCheaper, {
                      // Rounded down: a shown percentage is never more than it is.
                      percent: p.expectedCost.amount > 0 ? Math.floor((Math.abs(p.checkedProducts.amount - p.expectedCost.amount) * 100) / p.expectedCost.amount) : 0,
                      difference: formatMoney({ ...p.checkedProducts, amount: Math.abs(p.checkedProducts.amount - p.expectedCost.amount) }),
                    })}
                  </p>
                ) : null}
                {p.priceAcceptedBy ? <p className="text-body-sm text-muted">{interpolate(m.order.purchaseAccepted, { by: actorOf(p.priceAcceptedBy) })}</p> : null}
                {p.lastError ? <p className="text-body-sm text-danger">{interpolate(m.order.purchaseLastError, { error: p.lastError })}</p> : null}
                {(p.status === "DRAFT" || p.status === "REJECTED" || p.status === "UNKNOWN") && !p.gaveUpAt && !p.blockedReason && !orderingOff &&
                // Held: nothing is ordered until the owner decides; only an unknown answer is still asked about.
                (order.holdReason === null || p.status === "UNKNOWN") ? (
                  <p className="text-body-sm text-muted">{interpolate(m.order.purchaseNext, { time: shortDate(p.nextAttemptAt) })}</p>
                ) : null}
                <Disclosure summary={m.order.purchaseDetails}>
                  <p className="text-body-sm">{interpolate(m.order.purchaseReference, { reference: p.reference })}</p>
                  {p.attempts ? <p className="text-body-sm text-muted">{interpolate(m.order.purchaseAttempts, { count: p.attempts })}</p> : null}
                  <ol className="flex flex-col gap-1 text-body-sm text-muted">
                    {p.events.map((e, i) => (
                      <li key={i}>
                        {shortDate(e.at)} · {m.purchaseStatus[e.to as keyof typeof m.purchaseStatus] ?? e.to} {interpolate(m.order.historyBy, { actor: actorOf(e.actor, "BigBuy") })}
                        {e.reason ? ` — ${e.reason}` : ""}
                      </li>
                    ))}
                  </ol>
                </Disclosure>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>{cancelled ? m.order.purchaseNone : m.order.purchaseNotYet}</EmptyState>
        )}
      </Card>

      <div key="lines" className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Card titleId="lines" title={m.order.linesTitle}>
          {/* On a phone the less urgent columns drop out instead of scrolling sideways (docs/BEHEER.md § Op een telefoon). */}
          <table className="w-full border-collapse text-start text-body-sm tabular-nums sm:text-body">
            <thead className="text-body-sm text-muted">
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pe-2 text-start font-medium sm:pe-4">{m.order.colArticle}</th>
                <th scope="col" className="hidden py-2 pe-4 text-start font-medium sm:table-cell">{m.order.colSupplierSku}</th>
                <th scope="col" className="py-2 pe-2 text-end font-medium sm:pe-4">{m.order.colQuantity}</th>
                <th scope="col" className="hidden py-2 pe-4 text-end font-medium md:table-cell">{m.order.colPrice}</th>
                <th scope="col" className="hidden py-2 pe-4 text-end font-medium md:table-cell">{m.order.colCost}</th>
                <th scope="col" className="py-2 text-end font-medium">{m.order.colTotal}</th>
              </tr>
            </thead>
            <tbody>
              {order.lines.map((l) => (
                <tr key={l.lineNo} className="border-b border-line align-top">
                  <td className="py-2 pe-2 [overflow-wrap:anywhere] sm:pe-4">
                    {l.name}
                    {l.brand ? <span className="block text-body-sm text-muted">{l.brand}</span> : null}
                    {l.largeShipping ? <span className="block text-body-sm text-muted">{interpolate(m.order.largeItem, { cost: formatMoney(l.largeShipping) })}</span> : null}
                    <span className="block text-body-sm text-muted sm:hidden">
                      {m.order.colSupplierSku}: {l.sku}
                    </span>
                  </td>
                  <td className="hidden py-2 pe-4 sm:table-cell">
                    {l.sku}
                    <span className="block text-body-sm text-muted">
                      {m.order.colOffer}: {l.offerId}
                    </span>
                  </td>
                  <td className="py-2 pe-2 text-end sm:pe-4">{l.quantity}</td>
                  <td className="hidden py-2 pe-4 text-end md:table-cell">
                    {formatMoney(l.unitPrice)}
                    <span className="block text-body-sm text-muted">{interpolate(m.order.vatRate, { rate: vatRate(l.vatRateBp) })}</span>
                  </td>
                  <td className="hidden py-2 pe-4 text-end md:table-cell">{formatMoney(l.supplierCost)}</td>
                  <td className="py-2 text-end">{formatMoney(l.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-body-sm text-muted">{m.order.costNote}</p>
          <dl className="ms-auto flex w-full max-w-sm flex-col gap-1 tabular-nums">
            <div className="flex justify-between gap-4">
              <dt>{m.order.subtotal}</dt>
              <dd>{formatMoney(order.subtotal)}</dd>
            </div>
            {order.discount.amount > 0 ? (
              <div className="flex justify-between gap-4">
                <dt>{interpolate(m.order.discount, { code: order.discountCode ?? "" })}</dt>
                <dd>−{formatMoney(order.discount)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4">
              <dt>{m.order.shipping}</dt>
              <dd>{formatMoney(order.shippingStandard)}</dd>
            </div>
            {order.shippingLarge.amount > 0 ? (
              <div className="flex justify-between gap-4">
                <dt>{m.order.shippingLarge}</dt>
                <dd>{formatMoney(order.shippingLarge)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4 border-t border-line pt-1 font-bold">
              <dt>{m.order.total}</dt>
              <dd>{formatMoney(order.total)}</dd>
            </div>
          </dl>
        </Card>

        <Card titleId="address" title={m.order.addressTitle} gap="gap-2" className="break-words">
          <address className="not-italic">
            {c.firstName} {c.lastName}
            <br />
            {c.street} {c.houseNumber}
            <br />
            {c.postcode} {c.city}
            <br />
            {c.country}
          </address>
          <h3 className="font-medium">{m.order.contactTitle}</h3>
          {/* One tap to mail or call. A long address wraps instead of leaving the card. */}
          <p className="flex flex-col">
            <a href={`mailto:${c.email}`} className="flex min-h-11 items-center underline underline-offset-4 [overflow-wrap:anywhere]">
              {c.email}
            </a>
            {c.phone ? (
              <a href={`tel:${c.phone}`} className={`${linkClass} self-start`}>
                {c.phone}
              </a>
            ) : null}
          </p>
        </Card>
      </div>

      <Card key="payments" titleId="payments" title={m.order.paymentsTitle}>
        {order.payments.length ? (
          <table className="w-full border-collapse text-start tabular-nums">
            <thead className="text-body-sm text-muted">
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pe-4 text-start font-medium">{m.order.colWhen}</th>
                <th scope="col" className="py-2 pe-4 text-start font-medium">{m.orders.colStatus}</th>
                <th scope="col" className="hidden py-2 pe-4 text-start font-medium sm:table-cell">{m.order.colMethod}</th>
                <th scope="col" className="hidden py-2 pe-4 text-start font-medium md:table-cell">{m.order.colMollie}</th>
                <th scope="col" className="py-2 text-end font-medium">{m.order.colAmount}</th>
              </tr>
            </thead>
            <tbody>
              {order.payments.map((p) => (
                <tr key={p.id} className="border-b border-line">
                  <td className="py-2 pe-4">{shortDate(p.createdAt)}</td>
                  <td className="py-2 pe-4">
                    <StatusBadge tone={toneOf(p.status)}>{m.paymentStatus[p.status]}</StatusBadge>
                  </td>
                  <td className="hidden py-2 pe-4 sm:table-cell">{p.method ?? "—"}</td>
                  <td className="hidden py-2 pe-4 md:table-cell">{p.providerPaymentId ?? "—"}</td>
                  <td className="py-2 text-end">{formatMoney(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <EmptyState>{m.order.noPayments}</EmptyState>
        )}
        {order.refunds.length ? (
          <>
            <h3 className="font-medium">{m.order.refundsTitle}</h3>
            <ul className="flex flex-col divide-y divide-line">
              {order.refunds.map((r) => (
                <li key={r.id} className="flex flex-wrap justify-between gap-x-4 py-2 tabular-nums">
                  <span>
                    {shortDate(r.createdAt)} · {m.refundStatus[r.status]}
                    <span className="block text-body-sm text-muted">{interpolate(m.order.refundBy, { by: actorOf(r.requestedBy, "Mollie"), reason: r.reason })}</span>
                  </span>
                  <span>{formatMoney(r.amount)}</span>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </Card>

      <Card key="invoices" titleId="invoices" title={m.order.invoicesTitle} gap="gap-2">
        {order.invoices.length ? (
          <ul className="flex flex-col">
            {order.invoices.map((inv) => (
              <li key={inv.id}>
                {can(admin.role, "facturen") ? (
                  <a href={`/beheer/facturen/${inv.id}/pdf`} className={`${linkClass} decoration-2`}>
                    {interpolate(inv.kind === "credit" ? m.order.creditLink : m.order.invoiceLink, { number: inv.number })}
                  </a>
                ) : (
                  interpolate(inv.kind === "credit" ? m.order.creditLink : m.order.invoiceLink, { number: inv.number })
                )}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>{cancelled ? m.order.invoiceNoneCancelled : m.order.invoiceNone}</EmptyState>
        )}
      </Card>

      {order.parcels.length ? (
        <Card key="parcels" titleId="parcels" title={m.order.parcelsTitle} gap="gap-2" className="break-words">
          <ul className="flex flex-col gap-1 tabular-nums">
            {order.parcels.map((p) => (
              <li key={p.trackingNumber}>
                {interpolate(m.order.parcel, { carrier: p.carrier ?? m.order.parcelUnknownCarrier, number: p.trackingNumber })}
                <span className="ms-2 text-body-sm text-muted">{p.delivered ? m.order.parcelDelivered : p.statusText ? interpolate(m.order.parcelStatus, { status: p.statusText }) : ""}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {returnOpen ? null : returnsCard}

      <details key="log" className={cardClass}>
        <summary className="min-h-11 cursor-pointer py-2.5 font-medium">{m.order.historyAndAudit}</summary>
        <div className="grid grid-cols-1 gap-6 pt-2 md:grid-cols-2">
          <Card titleId="history" title={m.order.historyTitle} gap="gap-2" className="break-words">
            <ol className="flex flex-col gap-2">
              {order.events.map((e, i) => (
                <li key={i}>
                  <span className="tabular-nums text-muted">{shortDate(e.at)}</span> · {m.status[e.to as keyof typeof m.status] ?? e.to}{" "}
                  <span className="text-body-sm text-muted">{interpolate(m.order.historyBy, { actor: actorOf(e.actor, orderEventProvider(e.to)) })}</span>
                  {e.reason ? <span className="block text-body-sm text-muted">{e.reason}</span> : null}
                </li>
              ))}
            </ol>
          </Card>
          <Card titleId="audit" title={m.order.auditTitle} gap="gap-2" className="break-words">
            {order.audit.length ? (
              <ol className="flex flex-col gap-2">
                {order.audit.map((a, i) => (
                  <li key={i}>
                    <span className="tabular-nums text-muted">{shortDate(a.at)}</span> · {auditAction(m, a.action)}{" "}
                    <span className="text-body-sm text-muted">{interpolate(m.order.historyBy, { actor: actorOf(a.actor) })}</span>
                    {a.reason ? <span className="block text-body-sm text-muted">{a.reason}</span> : null}
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState>{m.order.noAudit}</EmptyState>
            )}
          </Card>
        </div>
      </details>
    </>
  );
}
