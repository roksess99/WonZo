import Link from "next/link";
import { AttentionList } from "@/components/admin/AttentionList";
import { time } from "@/components/admin/format";
import { HealthAlerts, type OrderingStatus } from "@/components/admin/HealthAlerts";
import { OrderTable } from "@/components/admin/OrderTable";
import { Card, EmptyState, linkClass, Notice, PageHeader } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/access";
import { adminMessages } from "@/lib/admin/messages";
import { attentionItems, latestOrders, orderSummary, ORDER_GROUPS, waitingPurchases, type OrderGroup } from "@/lib/admin/orders";
import { orderingMode } from "@/lib/catalog/ordering";
import { can, PERMISSIONS, type Permission } from "@/lib/admin/permissions";
import { supplierBalance, supplierHealth } from "@/lib/catalog/supplier-status";
import { getPool, hasDatabase } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { mailHealth } from "@/lib/mail";
import { paymentHealth } from "@/lib/payments/health";
import { openReturnsSummary } from "@/lib/returns";
import { invoiceTotals } from "@/lib/invoices";
import { readFunnel, readStats } from "@/lib/stats";
import { lowReviewsWithoutReply } from "@/lib/reviews";
import { FunnelList } from "@/components/admin/FunnelList";

const monthName = (month: number) => new Intl.DateTimeFormat("nl-NL", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, month - 1, 15)));
import { interpolate } from "@/lib/text";

// Behind the same check as the page: to a stranger even the title says nothing.
export async function generateMetadata() {
  await requirePage(null);
  const m = adminMessages();
  // The layout's title template only reaches child segments; this page is the layout's own segment.
  return { title: { absolute: m.meta.titleTemplate.replace("%s", m.dashboard.title) } };
}

/** Lets a block fall back, and says why in the server log (the error's code, never data). */
const logged =
  <T,>(block: string, fallback: T) =>
  (err: unknown): T => {
    const code = (err as { code?: unknown }).code;
    console.error(`[beheer] ${block}:`, typeof code === "string" ? code : err instanceof Error ? err.name : "unknown");
    return fallback;
  };

function orderingModeOrBad(): OrderingStatus["mode"] {
  try {
    return orderingMode(process.env);
  } catch {
    return "bad-config";
  }
}

/** A block whose source failed says so: a caught error must not look like an empty state (docs/BEHEER.md). */
function LoadError({ text }: { text: string }) {
  return (
    <Notice tone="danger">
      <p className="text-body-sm font-medium">{text}</p>
    </Notice>
  );
}

const isPermission = (x: unknown): x is Permission => typeof x === "string" && (PERMISSIONS as readonly string[]).includes(x);

/**
 * The first screen: what needs doing now (docs/BEHEER.md § Dashboard).
 * Every block is fetched only for whoever may see it — not fetched is
 * something else than hidden (.claude/rules/beveiliging.md).
 */
export default async function Dashboard({ searchParams }: PageProps<"/beheer">) {
  const admin = await requirePage(null);
  const m = adminMessages();
  const { "geen-toegang": denied } = await searchParams;
  const now = new Date();
  const orders = can(admin.role, "bestellingen") && hasDatabase;
  const invoices = can(admin.role, "facturen") && hasDatabase;
  const visits = can(admin.role, "statistieken") && hasDatabase;
  const reviews = can(admin.role, "beoordelingen") && hasDatabase;

  // Independent of each other: in parallel. A block whose source fails is left out, the rest stays.
  const [payment, supplier, balance, summary, attention, latest, waiting, mail, returns, totals, week, funnel, lowReviews] = await Promise.all([
    paymentHealth(now),
    supplierHealth(now),
    orders ? supplierBalance(now).catch(logged("balance", null)) : null,
    orders ? orderSummary(getPool(), now).catch(logged("summary", null)) : null,
    orders ? attentionItems(getPool(), now).catch(logged("attention", null)) : null,
    orders ? latestOrders(getPool()).catch(logged("latest", null)) : null,
    hasDatabase ? waitingPurchases(getPool()).catch(logged("waiting", 0)) : 0,
    mailHealth(now),
    // Only a count and a date: for every role, like the other warnings.
    hasDatabase ? openReturnsSummary(getPool()).catch(logged("returns", null)) : null,
    invoices ? invoiceTotals(getPool(), now).catch(logged("invoices", null)) : null,
    visits ? readStats(getPool(), 7, now, 5).catch(logged("visits", null)) : null,
    visits ? readFunnel(getPool(), 30, now).catch(logged("funnel", null)) : null,
    reviews ? lowReviewsWithoutReply(getPool()).catch(logged("reviews", null)) : null,
  ]);
  const ordering: OrderingStatus = { mode: orderingModeOrBad(), waiting };
  const returnsLink = can(admin.role, "retouren") ? { href: "/beheer/retouren", label: m.dashboard.toReturns } : null;
  const health = { payment, supplier, ordering, mail, returns, now, m: m.health, returnsLink };

  return (
    <>
      <PageHeader title={m.dashboard.title} />
      {isPermission(denied) ? (
        <Notice tone="warn" title={m.noAccess.title}>
          <p className="text-body-sm">{interpolate(m.noAccess.text, { permission: m.permissions[denied] })}</p>
        </Notice>
      ) : null}
      {/* What is broken, then the work, then what is good to know. */}
      <HealthAlerts tone="danger" {...health} />
      {orders ? (
        <Card titleId="attention" title={attention ? interpolate(m.dashboard.attentionCount, { count: attention.length }) : m.dashboard.attentionTitle}>
          {attention ? <AttentionList items={attention} m={m} now={now} orderingOff={ordering.mode === "off" || ordering.mode === "bad-config"} /> : <LoadError text={m.dashboard.loadError} />}
        </Card>
      ) : null}
      {/* Outside the block for orders: these are for every role. */}
      <HealthAlerts tone="info" {...health} />

      {orders ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Card titleId="orders-tile" title={m.dashboard.ordersTitle} gap="gap-2" className="md:col-span-2 xl:col-span-1">
              {summary ? (
                <ul className="grid grid-cols-2 gap-2">
                  {(Object.keys(ORDER_GROUPS) as OrderGroup[]).map((g) => (
                    <li key={g} className="flex">
                      <Link href={`/beheer/bestellingen?lijst=${g}`} className="flex min-h-11 w-full flex-col rounded-md p-2 break-words ring-1 ring-line hover:bg-background">
                        <span className="text-h2 font-bold tabular-nums">{summary.counts[g]}</span>{" "}
                        <span className="text-body-sm">{m.groups[g]}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <LoadError text={m.dashboard.loadError} />
              )}
            </Card>
            <Card titleId="month-tile" title={m.dashboard.monthTitle} gap="gap-2">
              {summary ? (
                <>
                  <p className="text-h1 font-bold tabular-nums">{formatMoney(summary.paidThisMonth.total)}</p>
                  <p className="text-body-sm text-muted">
                    {summary.paidThisMonth.count === 1 ? m.dashboard.monthTextOne : interpolate(m.dashboard.monthText, { count: summary.paidThisMonth.count })}
                  </p>
                </>
              ) : (
                <LoadError text={m.dashboard.loadError} />
              )}
            </Card>
            <Card titleId="balance-tile" title={m.dashboard.balanceTitle} gap="gap-2">
              {supplier.state === "no-key" ? (
                <p className="text-muted">{m.dashboard.balanceNoKey}</p>
              ) : balance ? (
                <>
                  <p className="text-h1 font-bold tabular-nums">{formatMoney(balance.balance)}</p>
                  <p className="text-body-sm text-muted">{interpolate(m.dashboard.balanceMeasured, { time: time(balance.measuredAt) })}</p>
                  {balance.balance.amount === 0 ? <p className="text-body-sm font-medium text-danger">{m.dashboard.balanceEmpty}</p> : null}
                </>
              ) : (
                <p className="text-body-sm text-muted">{m.dashboard.balanceNone}</p>
              )}
            </Card>
          </div>

          <Card titleId="latest" title={m.dashboard.latestTitle}>
            {!latest ? (
              <LoadError text={m.dashboard.loadError} />
            ) : latest.length ? (
              <OrderTable rows={latest} m={m} caption={m.dashboard.latestTitle} />
            ) : (
              <EmptyState>{m.dashboard.noOrders}</EmptyState>
            )}
            <p>
              <Link href="/beheer/bestellingen" className={`${linkClass} font-medium decoration-2`}>
                {m.dashboard.allOrders}
              </Link>
            </p>
          </Card>
        </>
      ) : null}

      {reviews ? (
        // docs/BEHEER.md § Dashboard: a low score should be answered.
        <Card titleId="reviews-tile" title={m.dashboard.reviewsTitle} gap="gap-2" className={lowReviews ? "border-l-4 border-warning" : ""}>
          {lowReviews === null ? (
            <LoadError text={m.dashboard.loadError} />
          ) : (
            <p>{lowReviews ? (lowReviews === 1 ? m.dashboard.reviewsLowOne : interpolate(m.dashboard.reviewsLow, { count: lowReviews })) : m.dashboard.reviewsNone}</p>
          )}
          <p>
            <Link href={lowReviews ? "/beheer/beoordelingen?lijst=laag" : "/beheer/beoordelingen"} className={`${linkClass} font-medium decoration-2`}>
              {m.dashboard.reviewsLink}
            </Link>
          </p>
        </Card>
      ) : null}

      {invoices || visits ? (
        <div className="grid gap-4 md:grid-cols-2">
          {invoices ? (
            <Card titleId="invoices-tile" title={m.dashboard.invoicesTitle} gap="gap-2">
              {totals ? (
                <>
                  <ul className="flex flex-col gap-1 tabular-nums">
                    {totals.years.map((y) => (
                      <li key={y.year} className="flex justify-between gap-4">
                        <span className={y.year === totals.year ? "font-bold" : ""}>{interpolate(m.dashboard.invoicesYear, { year: y.year, count: y.documents })}</span>
                        <span className={y.year === totals.year ? "font-bold" : ""}>{formatMoney(y.total)}</span>
                      </li>
                    ))}
                  </ul>
                  {totals.months.length ? (
                    <ul className="flex flex-col border-t border-line pt-2 text-body-sm tabular-nums">
                      {totals.months.map((mo) => (
                        <li key={mo.month} className="flex items-center justify-between gap-4">
                          <Link href={`/beheer/facturen?jaar=${totals.year}&maand=${mo.month}`} className={linkClass}>
                            {interpolate(m.dashboard.invoicesMonth, { month: monthName(mo.month), count: mo.documents })}
                          </Link>
                          <span>{formatMoney(mo.total)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <EmptyState>{m.dashboard.invoicesNone}</EmptyState>
                  )}
                  <p className="text-body-sm text-muted">{m.dashboard.invoicesNote}</p>
                </>
              ) : (
                <LoadError text={m.dashboard.loadError} />
              )}
            </Card>
          ) : null}
          {visits ? (
            <Card titleId="visits-tile" title={m.dashboard.visitsTitle} gap="gap-2">
              {week && funnel ? (
                <>
                  <p className="tabular-nums">
                    {interpolate(m.dashboard.visitsWeek, { today: week.days.at(-1)?.views ?? 0, week: week.total })}
                  </p>
                  <FunnelList f={funnel} days={30} m={m.stats} />
                  <p>
                    <Link href="/beheer/statistieken" className={`${linkClass} font-medium decoration-2`}>
                      {m.dashboard.visitsMore}
                    </Link>
                  </p>
                </>
              ) : (
                <LoadError text={m.dashboard.loadError} />
              )}
            </Card>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
