import Link from "next/link";
import type { AdminMessages } from "@/lib/admin/messages";
import type { OrderListRow } from "@/lib/admin/orders";
import { formatMoney } from "@/lib/money";
import { shortDate } from "./format";
import { linkClass, StatusBadge, toneOf } from "./ui";

/** Orders as a table on a wide screen; on a phone each row reads as a block (docs/BEHEER.md § Op een telefoon). */
export function OrderTable({ rows, m, caption }: { rows: OrderListRow[]; m: AdminMessages; caption: string }) {
  return (
    <table role="table" className="block w-full border-collapse text-start tabular-nums md:table">
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup" className="hidden text-body-sm text-muted md:table-header-group">
        <tr role="row" className="border-b border-line">
          <th role="columnheader" scope="col" className="py-2 pe-4 text-start font-medium">{m.orders.colReference}</th>
          <th role="columnheader" scope="col" className="py-2 pe-4 text-start font-medium">{m.orders.colDate}</th>
          <th role="columnheader" scope="col" className="py-2 pe-4 text-start font-medium">{m.orders.colCustomer}</th>
          <th role="columnheader" scope="col" className="py-2 pe-4 text-end font-medium">{m.orders.colTotal}</th>
          <th role="columnheader" scope="col" className="py-2 pe-4 text-start font-medium">{m.orders.colStatus}</th>
          <th role="columnheader" scope="col" className="py-2 text-start font-medium">{m.orders.colPurchase}</th>
        </tr>
      </thead>
      <tbody role="rowgroup" className="block md:table-row-group">
        {rows.map((r) => (
          <tr role="row" key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-line py-2 md:table-row md:py-0">
            <td role="cell" className="order-1 py-0 font-medium whitespace-nowrap md:py-2 md:pe-4">
              <Link href={`/beheer/bestellingen/${r.id}`} className={`${linkClass} decoration-2`}>
                {r.reference}
              </Link>
            </td>
            <td role="cell" className="order-4 py-0 text-end whitespace-nowrap text-muted md:py-2 md:pe-4 md:text-start">{shortDate(r.createdAt)}</td>
            <td role="cell" className="order-3 py-0 break-words md:py-2 md:pe-4">{r.customer}</td>
            <td role="cell" className="order-2 py-0 text-end md:py-2 md:pe-4">{formatMoney(r.total)}</td>
            <td role="cell" className="order-5 col-span-2 py-0 md:py-2 md:pe-4">
              <span className="inline-flex flex-wrap gap-2">
                <StatusBadge tone={toneOf(r.status)}>{m.status[r.status]}</StatusBadge>
                {r.holdReason ? <StatusBadge tone="bad">{m.orders.onHold}</StatusBadge> : null}
              </span>
            </td>
            <td role="cell" className="order-6 col-span-2 py-0 text-body-sm text-muted md:py-2 md:text-body">
              {/* On a phone with a label: a bare status word would be read as the order's. */}
              <span className="md:hidden">{m.orders.colPurchase}: </span>
              {r.purchase ? m.purchaseStatus[r.purchase] : m.orders.purchaseNone}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
