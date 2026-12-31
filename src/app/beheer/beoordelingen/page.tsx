import Link from "next/link";
import { shortDate } from "@/components/admin/format";
import { ReviewAdminActions } from "@/components/admin/ReviewAdminActions";
import { Card, EmptyState, linkClass, Notice, PageHeader, StatusBadge, Tabs } from "@/components/admin/ui";
import { Stars } from "@/components/reviews/ReviewList";
import { requirePage } from "@/lib/admin/access";
import { adminMessages } from "@/lib/admin/messages";
import { can } from "@/lib/admin/permissions";
import { getPool, hasDatabase } from "@/lib/db";
import { adminReviews, upcomingInvites } from "@/lib/reviews";
import { interpolate } from "@/lib/text";

export async function generateMetadata() {
  await requirePage("beoordelingen");
  return { title: adminMessages().reviews.title };
}

const TABS = { alle: "all", laag: "low", verborgen: "hidden" } as const;

/**
 * Reviews (D-12, docs/BEHEER.md § Beoordelingen): answer, hide only with a
 * reason, and see which orders will be invited and when. Marketing may open
 * this screen, so it shows the order number — never the customer's name or
 * address (the description of 2026-10-12, §7).
 */
export default async function ReviewsAdminPage({ searchParams }: PageProps<"/beheer/beoordelingen">) {
  const admin = await requirePage("beoordelingen");
  const am = adminMessages();
  const m = am.reviews;
  const sp = await searchParams;
  const tab = (Object.keys(TABS) as (keyof typeof TABS)[]).find((k) => k === sp.lijst) ?? "alle";
  const failed = (err: unknown) => {
    console.error("[beheer/beoordelingen]", (err as { code?: unknown }).code ?? (err instanceof Error ? err.name : "unknown"));
    return null;
  };
  const [rows, upcoming] = hasDatabase ? await Promise.all([adminReviews(getPool(), TABS[tab]).catch(failed), upcomingInvites(getPool()).catch(failed)]) : [[], []];
  const showOrders = can(admin.role, "bestellingen");
  const labels = { all: m.tabAll, low: m.tabLow, hidden: m.tabHidden };

  return (
    <>
      <PageHeader title={m.title} intro={m.intro} />
      <Tabs
        label={m.title}
        items={(Object.keys(TABS) as (keyof typeof TABS)[]).map((k) => ({ key: k, href: k === "alle" ? "/beheer/beoordelingen" : `/beheer/beoordelingen?lijst=${k}`, label: labels[TABS[k]], current: k === tab }))}
      />
      {rows === null ? (
        <Notice tone="danger">
          <p className="font-medium">{am.dashboard.loadError}</p>
        </Notice>
      ) : (
        <Card aria-label={labels[TABS[tab]]} gap="gap-4">
          {rows.length ? (
            rows.map((r) => (
              <article key={r.id} className="flex min-w-0 flex-col gap-2 border-b border-line pb-4 break-words last:border-b-0 last:pb-0">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Stars rating={r.rating} label={interpolate(m.rating, { rating: r.rating })} />
                  <span className="font-medium">{r.subject === "shop" ? m.subjectShop : interpolate(m.subjectProduct, { name: r.productName ?? "" })}</span>
                  <span className="text-body-sm text-muted">
                    {shortDate(r.createdAt)} · {r.name ?? m.anonymous}
                    {/* On a phone the order gets its own line, so no lonely dot stays behind. */}
                    <span className="hidden sm:inline"> · </span>
                    <span className="block sm:inline">
                      {showOrders ? (
                        <Link href={`/beheer/bestellingen/${r.orderId}`} className={linkClass}>
                          {interpolate(m.order, { reference: r.orderReference })}
                        </Link>
                      ) : (
                        interpolate(m.order, { reference: r.orderReference })
                      )}
                    </span>
                  </span>
                </p>
                {/* The same bound as the list "low score without answer" (src/lib/reviews). */}
                {r.status !== "HIDDEN" && !r.reply && r.rating <= 2 ? (
                  <p>
                    <StatusBadge tone="warn">{m.unanswered}</StatusBadge>
                  </p>
                ) : null}
                {r.body ? <p className="max-w-prose whitespace-pre-line">{r.body}</p> : null}
                {r.status === "HIDDEN" ? <p className="text-body-sm font-medium text-danger">{interpolate(m.hidden, { reason: r.hiddenReason ?? "" })}</p> : null}
                {r.reply ? (
                  <div className="ms-4 border-s-2 border-line ps-3 text-body-sm">
                    <p className="font-medium">{m.reply}</p>
                    <p className="whitespace-pre-line">{r.reply}</p>
                  </div>
                ) : null}
                <ReviewAdminActions reviewId={r.id} subject={interpolate(m.order, { reference: r.orderReference })} reply={r.reply} hidden={r.status === "HIDDEN"} m={m} labels={{ reasonLabel: am.actions.reasonLabel, back: am.actions.back, busy: am.actions.busy }} />
              </article>
            ))
          ) : (
            <EmptyState>{m.empty}</EmptyState>
          )}
        </Card>
      )}
      <Card titleId="upcoming" title={m.upcomingTitle} gap="gap-2">
        <p className="text-body-sm text-muted">{m.upcomingText}</p>
        {upcoming === null ? (
          <Notice tone="danger">
            <p className="font-medium">{am.dashboard.loadError}</p>
          </Notice>
        ) : upcoming.length ? (
          <ul className="flex flex-col gap-1 tabular-nums">
            {upcoming.map((u) => (
              <li key={u.orderId}>{interpolate(m.upcomingLine, { reference: u.reference, date: shortDate(u.dueAt) })}</li>
            ))}
          </ul>
        ) : (
          <EmptyState>{m.upcomingNone}</EmptyState>
        )}
      </Card>
    </>
  );
}
