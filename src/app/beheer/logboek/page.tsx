import Link from "next/link";
import { auditAction, auditActor, auditChange } from "@/components/admin/audit";
import { dateTime } from "@/components/admin/format";
import { Card, EmptyState, linkClass, Notice, PageHeader, Pagination } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/access";
import { listAudit } from "@/lib/admin/audit";
import { adminMessages } from "@/lib/admin/messages";
import { can } from "@/lib/admin/permissions";
import { getPool, hasDatabase } from "@/lib/db";
import { interpolate } from "@/lib/text";

export async function generateMetadata() {
  await requirePage("logboek");
  return { title: adminMessages().audit.title };
}

/**
 * The audit log: who did what, when, to which object (docs/BEHEER.md §
 * Beheerders: visible in the panel). Newest first, 50 a page; the page number
 * is the only thing in the URL. Read only — the log is append-only.
 */
export default async function AuditPage({ searchParams }: PageProps<"/beheer/logboek">) {
  const admin = await requirePage("logboek");
  const all = adminMessages();
  const m = all.audit;
  const sp = await searchParams;
  const requested = Math.max(1, Number.parseInt(String(sp.pagina ?? "1"), 10) || 1);
  // A failure says so; it does not look like an empty log (docs/BEHEER.md).
  const list = hasDatabase
    ? await listAudit(getPool(), requested).catch((err: unknown) => {
        console.error("[beheer/logboek]", (err as { code?: unknown }).code ?? (err instanceof Error ? err.name : "unknown"));
        return null;
      })
    : { rows: [], total: 0, pages: 1, page: 1 };
  const showOrders = can(admin.role, "bestellingen");
  const href = (page: number) => (page > 1 ? `/beheer/logboek?pagina=${page}` : "/beheer/logboek");

  return (
    <>
      <PageHeader title={m.title} intro={m.intro} />
      {list === null ? (
        <Notice tone="danger">
          <p className="font-medium">{all.dashboard.loadError}</p>
        </Notice>
      ) : (
        <Card titleId="log" title={list.total === 1 ? m.countOne : interpolate(m.count, { count: list.total })}>
          {list.rows.length ? (
            <table className="w-full border-collapse text-start">
              <thead className="hidden text-body-sm text-muted sm:table-header-group">
                <tr className="border-b border-line">
                  <th scope="col" className="py-2 pe-4 text-start font-medium">{m.colWhen}</th>
                  <th scope="col" className="py-2 pe-4 text-start font-medium">{m.colWho}</th>
                  <th scope="col" className="py-2 pe-4 text-start font-medium">{m.colWhat}</th>
                  <th scope="col" className="py-2 text-start font-medium">{m.colObject}</th>
                </tr>
              </thead>
              <tbody>
                {list.rows.map((r) => {
                  const change = auditChange(r.before, r.after);
                  return (
                    <tr key={r.id} className="flex flex-wrap gap-x-4 border-b border-line py-3 align-top sm:table-row sm:py-0">
                      <td className="py-0 tabular-nums text-muted sm:py-2 sm:pe-4">{dateTime(r.at)}</td>
                      <td className="py-0 sm:py-2 sm:pe-4">{r.actorName ?? auditActor(all, r.actor)}</td>
                      {/* On a phone this cell has no box of its own, so "Details" can share the line with "Waarop". */}
                      <td className="contents sm:table-cell sm:py-2 sm:pe-4">
                        <span className="w-full font-medium">{auditAction(all, r.action)}</span>
                        {r.reason ? <span className="block w-full text-body-sm">{interpolate(m.reason, { reason: r.reason })}</span> : null}
                        {change ? (
                          <details className="order-last self-center open:w-full sm:order-none">
                            <summary className="min-h-11 cursor-pointer py-2.5 text-body-sm">
                              {m.details}
                              <span className="sr-only">: {auditAction(all, r.action)}</span>
                            </summary>
                            <span className="block break-all text-body-sm text-muted">{change}</span>
                          </details>
                        ) : null}
                      </td>
                      <td className="min-w-0 self-center py-0 break-all sm:py-2">
                        {r.objectType === "order" && r.orderReference ? (
                          showOrders ? (
                            <Link href={`/beheer/bestellingen/${r.objectId}`} className={linkClass}>
                              {r.orderReference}
                            </Link>
                          ) : (
                            r.orderReference
                          )
                        ) : r.objectType === "prices" ? (
                          m.objects.prices // There is one set of prices: its id says nothing.
                        ) : (
                          `${(m.objects as Record<string, string>)[r.objectType] ?? r.objectType} ${r.objectId}`
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <EmptyState>{m.empty}</EmptyState>
          )}
          {list.pages > 1 ? (
            <Pagination
              status={interpolate(m.page, { page: list.page, pages: list.pages })}
              previous={list.page > 1 ? { href: href(list.page - 1), label: m.previous } : null}
              next={list.page < list.pages ? { href: href(list.page + 1), label: m.next } : null}
            />
          ) : null}
        </Card>
      )}
    </>
  );
}
