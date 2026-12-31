import Link from "next/link";
import { vatRate } from "@/components/admin/format";
import { InvoiceSearch } from "@/components/admin/InvoiceSearch";
import { InvoiceTable } from "@/components/admin/InvoiceTable";
import { Card, EmptyState, linkClass, Notice, PageHeader, pillClass } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/access";
import { adminMessages } from "@/lib/admin/messages";
import { can } from "@/lib/admin/permissions";
import { amsterdamYearMonth } from "@/lib/dates";
import { getPool, hasDatabase } from "@/lib/db";
import { listInvoices, vatOverview } from "@/lib/invoices";
import { formatMoney, money } from "@/lib/money";
import { interpolate } from "@/lib/text";

export async function generateMetadata() {
  await requirePage("facturen");
  return { title: adminMessages().invoices.title };
}

const vatCell = "flex justify-between gap-4 sm:table-cell sm:py-2 sm:pe-4 sm:text-end sm:align-middle";
const vatLabel = "text-body-sm text-muted sm:hidden";
const monthName = (month: number) => new Intl.DateTimeFormat("nl-NL", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, month - 1, 15)));

/**
 * The invoices per month, and the VAT per month and rate for the return
 * (docs/BEHEER.md § Facturen, docs/FACTUUR.md § Het btw-overzicht). Year and
 * month in the URL; an unknown one falls back to this month instead of
 * complaining.
 */
export default async function InvoicesPage({ searchParams }: PageProps<"/beheer/facturen">) {
  const admin = await requirePage("facturen");
  const m = adminMessages().invoices;
  const sp = await searchParams;
  const now = amsterdamYearMonth(new Date());
  const yearParam = Number(sp.jaar);
  const monthParam = Number(sp.maand);
  const year = Number.isInteger(yearParam) && yearParam >= 2026 && yearParam <= now.year ? yearParam : now.year;
  const month = Number.isInteger(monthParam) && monthParam >= 1 && monthParam <= 12 ? monthParam : now.month;
  // A failure says so, it does not look like a month without invoices (docs/BEHEER.md: a caught error looks like an empty state).
  const loaded = hasDatabase
    ? await Promise.all([listInvoices(getPool(), year, month), vatOverview(getPool(), year)]).catch((err: unknown) => {
        console.error("[beheer/facturen]", (err as { code?: unknown }).code ?? (err instanceof Error ? err.name : "unknown"));
        return null;
      })
    : ([[], []] as const);
  const [rows, overview] = loaded ?? [[], []];
  const showOrders = can(admin.role, "bestellingen");

  return (
    <>
      <PageHeader title={m.title} />
      <Card titleId="search" title={m.searchTitle}>
        <InvoiceSearch m={m} busy={adminMessages().actions.busy} denied={adminMessages().actions.errorAccess} showOrders={showOrders} />
      </Card>

      {/* A failure shows no month and no VAT: zeros would read as "nothing sold". */}
      {loaded ? (
        <>
          <Card titleId="list" title={interpolate(m.listTitle, { month: monthName(month), year })}>
            {rows.length ? (
              <InvoiceTable rows={rows} m={m} showOrders={showOrders} caption={interpolate(m.listTitle, { month: monthName(month), year })} />
            ) : (
              <EmptyState>{m.empty}</EmptyState>
            )}
          </Card>
          <Card titleId="vat" title={interpolate(m.vatTitle, { year })}>
            <p className="text-body-sm text-muted">{m.vatText}</p>
            {/* Below sm each month reads as a block: the four columns do not fit on a phone. */}
            <table role="table" className="block w-full border-collapse text-start tabular-nums sm:table">
              <thead role="rowgroup" className="hidden text-body-sm text-muted sm:table-header-group">
                <tr role="row" className="border-b border-line">
                  <th role="columnheader" scope="col" className="py-2 pe-4 text-start font-medium">{m.colMonth}</th>
                  <th role="columnheader" scope="col" className="py-2 pe-4 text-end font-medium">{m.colDocuments}</th>
                  <th role="columnheader" scope="col" className="py-2 pe-4 text-end font-medium">{m.colBase}</th>
                  <th role="columnheader" scope="col" className="py-2 text-end font-medium">{m.colVat}</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="block sm:table-row-group">
                {overview
                  .filter((o) => o.documents > 0 || o.month === month)
                  .map((o) => (
                    <tr role="row" key={o.month} className="flex flex-col gap-1 border-b border-line py-3 sm:table-row sm:py-0">
                      <th role="rowheader" scope="row" className="block text-start font-normal sm:table-cell sm:py-2 sm:pe-4 sm:align-middle">
                        <Link href={`/beheer/facturen?jaar=${year}&maand=${o.month}`} aria-current={o.month === month ? "page" : undefined} className={pillClass(o.month === month)}>
                          {monthName(o.month)}
                        </Link>
                      </th>
                      <td role="cell" className={vatCell}>
                        <span className={vatLabel}>{m.colDocuments}</span>
                        <span>{o.documents}</span>
                      </td>
                      <td role="cell" className={vatCell}>
                        <span className={vatLabel}>{m.colBase}</span>
                        <span className="text-end">
                          {o.byRate.length ? o.byRate.map((r) => <span key={r.vatRateBp} className="block">{`${formatMoney(r.base)} (${vatRate(r.vatRateBp)})`}</span>) : formatMoney(money(0))}
                        </span>
                      </td>
                      <td role="cell" className={`${vatCell} sm:pe-0`}>
                        <span className={vatLabel}>{m.colVat}</span>
                        <span className="text-end">{o.byRate.length ? o.byRate.map((r) => <span key={r.vatRateBp} className="block">{formatMoney(r.vat)}</span>) : formatMoney(money(0))}</span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </Card>
        </>
      ) : (
        <Notice tone="danger">
          <p className="font-medium">{adminMessages().dashboard.loadError}</p>
        </Notice>
      )}

      <p className="flex flex-wrap gap-x-6">
        {/* A PDF from a route handler, not a page: a plain link, not next/link (the rule cannot tell). */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/beheer/facturen/voorbeeld" className={`${linkClass} decoration-2`}>
          {m.example}
        </a>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/beheer/facturen/voorbeeld?soort=credit" className={`${linkClass} decoration-2`}>
          {m.exampleCredit}
        </a>
      </p>
    </>
  );
}
