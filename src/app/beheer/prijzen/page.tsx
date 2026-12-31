import { PriceRulesForm, type PriceGroup } from "@/components/admin/PriceRulesForm";
import { Card, Notice, PageHeader, stack } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/access";
import { adminMessages } from "@/lib/admin/messages";
import { assortment } from "@/lib/catalog/assortment";
import { getPricedCatalog, type PricedProduct } from "@/lib/catalog/provider";
import { getPool, hasDatabase } from "@/lib/db";
import { loadPricing, type Pricing } from "@/lib/discounts/store";
import { getMessages } from "@/lib/i18n/messages";
import { formatMoney } from "@/lib/money";
import { euroText, percentText } from "@/lib/pricing/input";
import { subcategoryRuleKey } from "@/lib/pricing/rules";
import { interpolate } from "@/lib/text";

export async function generateMetadata() {
  await requirePage("prijzen");
  return { title: adminMessages().prices.title };
}

const FLOOR_LIST = 50;

/**
 * The price rule (D-03) with the payment costs that make up the floor
 * (D-16), and where the floor stepped in (docs/PRIJZEN.md). Owner only (D-07).
 */
export default async function PricesPage() {
  await requirePage("prijzen");
  const am = adminMessages();
  const m = am.prices;
  const shop = getMessages("nl");
  let loaded: { pricing: Pricing; entries: PricedProduct[] } | null = null;
  if (hasDatabase) {
    try {
      const [pricing, entries] = await Promise.all([loadPricing(getPool(), new Date()), getPricedCatalog("nl")]);
      loaded = { pricing, entries };
    } catch (err) {
      console.error("[beheer/prijzen]", (err as { code?: unknown }).code ?? (err instanceof Error ? err.name : "unknown"));
    }
  }

  if (!loaded) {
    return (
      <>
        <PageHeader title={m.title} />
        <Notice tone="danger">
          <p className="font-medium">{am.dashboard.loadError}</p>
        </Notice>
      </>
    );
  }

  const { pricing, entries } = loaded;
  const count = new Map<string, number>();
  for (const e of entries) {
    const k = subcategoryRuleKey(e.product.categoryKey, e.product.subcategoryKey);
    count.set(k, (count.get(k) ?? 0) + 1);
  }
  const subName = shop.subcategories as Record<string, string>;
  const catName = shop.categories as Record<string, { name: string }>;
  const groups: PriceGroup[] = assortment.flatMap((c) =>
    c.subcategories.map((s) => {
      const key = subcategoryRuleKey(c.key, s.key);
      const first = entries.find((e) => subcategoryRuleKey(e.product.categoryKey, e.product.subcategoryKey) === key);
      return {
        key,
        label: `${catName[c.key]?.name ?? c.key} › ${subName[s.key] ?? s.key}`,
        markup: percentText(pricing.rules.markups.get(key) ?? null),
        products: count.get(key) ?? 0,
        example: first ? { name: first.product.name, input: first.input } : null,
      };
    }),
  );
  const floored = entries.filter((e) => e.pricing.raisedToFloor);

  return (
    <>
      <PageHeader title={m.title} intro={m.intro} />
      <Card aria-label={m.title}>
        <PriceRulesForm
          version={pricing.version}
          defaultMarkup={percentText(pricing.rules.defaultMarkupBp)}
          paymentCost={euroText(pricing.rules.paymentCostCents)}
          groups={groups}
          m={m}
          busy={am.actions.busy}
        />
      </Card>
      <Card titleId="floor" title={m.floorTitle}>
        <p className="text-body-sm text-muted">{interpolate(m.count, { count: entries.length, floor: floored.length })}</p>
        {floored.length ? (
          <>
            <p className="max-w-prose">{m.floorIntro}</p>
            <table role="table" className={stack.table}>
              <thead role="rowgroup" className={stack.head}>
                <tr role="row" className="border-b border-line text-body-sm text-muted">
                  <th role="columnheader" scope="col" className="py-2 pe-4 text-start font-medium">{m.colProduct}</th>
                  <th role="columnheader" scope="col" className="py-2 text-end font-medium">{m.colFloor}</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className={stack.body}>
                {floored.slice(0, FLOOR_LIST).map((e) => (
                  <tr role="row" key={e.product.id} className={stack.row}>
                    <td role="cell" className={`${stack.cell} break-words`}>
                      {e.product.name} <span className="text-body-sm text-muted tabular-nums">{e.product.sku}</span>
                    </td>
                    <td role="cell" className={`${stack.cell} tabular-nums md:pe-0 md:text-end`}>
                      <span className={stack.label}>{m.colFloor}: </span>
                      {formatMoney(e.pricing.floor)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {floored.length > FLOOR_LIST ? <p className="text-body-sm text-muted">{interpolate(m.floorMore, { count: floored.length - FLOOR_LIST })}</p> : null}
          </>
        ) : (
          <p>{m.floorNone}</p>
        )}
      </Card>
    </>
  );
}
