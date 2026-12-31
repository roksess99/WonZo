import { ReturnCard } from "@/components/admin/ReturnCard";
import { cardClass, EmptyState, Notice, PageHeader, Tabs } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/access";
import { adminMessages } from "@/lib/admin/messages";
import { can } from "@/lib/admin/permissions";
import { getPool, hasDatabase } from "@/lib/db";
import { listReturns } from "@/lib/returns";
import { refundClock } from "@/lib/returns/amount";

export async function generateMetadata() {
  await requirePage("retouren");
  return { title: adminMessages().returns.title };
}

/**
 * The returns: open ones first — waiting for the parcel, or for the owner's
 * judgement — and the closed ones on their own tab (docs/BEHEER.md §
 * Retouren). Only the tab is in the URL.
 */
export default async function ReturnsPage({ searchParams }: PageProps<"/beheer/retouren">) {
  const admin = await requirePage("retouren");
  const m = adminMessages();
  const sp = await searchParams;
  const open = sp.tab !== "afgerond";
  const now = new Date();
  // A failure says so; it does not look like "no returns" (docs/BEHEER.md).
  const rows = hasDatabase
    ? await listReturns(getPool(), open).catch((err: unknown) => {
        console.error("[beheer/retouren]", (err as { code?: unknown }).code ?? (err instanceof Error ? err.name : "unknown"));
        return null;
      })
    : [];
  return (
    <>
      <PageHeader title={m.returns.title} intro={m.returns.intro} />
      <Tabs
        label={m.returns.title}
        items={[
          { key: "open", href: "/beheer/retouren", label: m.returns.tabOpen, current: open },
          { key: "closed", href: "/beheer/retouren?tab=afgerond", label: m.returns.tabClosed, current: !open },
        ]}
      />
      {rows === null ? (
        <Notice tone="danger">
          <p className="font-medium">{m.dashboard.loadError}</p>
        </Notice>
      ) : rows.length ? (
        // Each return its own card; a red bar once the law's term has passed.
        <>
          <h2 className="sr-only">{open ? m.returns.tabOpen : m.returns.tabClosed}</h2>
          <ul aria-label={open ? m.returns.tabOpen : m.returns.tabClosed} className="flex flex-col gap-4">
            {rows.map((r) => (
              <li key={r.id} className={`${cardClass} ${(r.status === "REQUESTED" || r.status === "RECEIVED") && refundClock(r.requestedAt, now) === "late" ? "border-l-4 border-danger" : ""}`}>
                <ReturnCard r={r} m={m} canAct={can(admin.role, "retouren")} canRefund={can(admin.role, "terugbetalen")} now={now} showOrder={can(admin.role, "bestellingen")} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptyState>{open ? m.returns.empty : m.returns.emptyClosed}</EmptyState>
      )}
    </>
  );
}
