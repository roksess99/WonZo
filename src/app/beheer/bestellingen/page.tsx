import { OrderSearch } from "@/components/admin/OrderSearch";
import { OrderTable } from "@/components/admin/OrderTable";
import { Card, EmptyState, PageHeader, Pagination, Tabs } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/access";
import { adminMessages } from "@/lib/admin/messages";
import { isOrderGroup, listOrders, ORDER_GROUPS, type OrderGroup } from "@/lib/admin/orders";
import { getPool, hasDatabase } from "@/lib/db";
import { interpolate } from "@/lib/text";

export async function generateMetadata() {
  await requirePage("bestellingen");
  return { title: adminMessages().orders.title };
}

/**
 * The order list: a work queue, not an archive (docs/BEHEER.md § De lijst).
 * Tab and page in the URL — no personal data in it; searching goes by POST.
 */
export default async function OrdersPage({ searchParams }: PageProps<"/beheer/bestellingen">) {
  await requirePage("bestellingen");
  const m = adminMessages();
  const sp = await searchParams;
  const group: OrderGroup = isOrderGroup(sp.lijst) ? sp.lijst : "te-doen";
  const page = Math.max(1, Number.parseInt(String(sp.pagina ?? "1"), 10) || 1);
  const list = hasDatabase ? await listOrders(getPool(), group, page) : { rows: [], total: 0, pages: 1 };
  const at = Math.min(page, list.pages);
  const href = (g: OrderGroup, p = 1) => `/beheer/bestellingen?lijst=${g}${p > 1 ? `&pagina=${p}` : ""}`;

  return (
    <>
      <PageHeader title={m.orders.title} />
      <OrderSearch m={m} />
      <Tabs label={m.orders.tabsLabel} items={(Object.keys(ORDER_GROUPS) as OrderGroup[]).map((g) => ({ key: g, href: href(g), label: m.groups[g], current: g === group }))} />
      <Card
        titleId="list-title"
        title={
          <>
            {m.groups[group]} <span className="text-body text-muted">({list.total === 1 ? m.orders.countOne : interpolate(m.orders.count, { count: list.total })})</span>
          </>
        }
      >
        {list.rows.length ? (
          <OrderTable rows={list.rows} m={m} caption={m.groups[group]} />
        ) : (
          <EmptyState>{group === "te-doen" ? m.orders.emptyTodo : m.orders.empty}</EmptyState>
        )}
        {list.pages > 1 ? (
          <Pagination
            status={interpolate(m.orders.page, { page: at, pages: list.pages })}
            previous={at > 1 ? { href: href(group, at - 1), label: m.orders.previous } : null}
            next={at < list.pages ? { href: href(group, at + 1), label: m.orders.next } : null}
          />
        ) : null}
      </Card>
    </>
  );
}
