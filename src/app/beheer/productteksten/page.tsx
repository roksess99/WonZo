import Link from "next/link";
import { ProductTextForm } from "@/components/admin/ProductTextForm";
import { Button, buttonClass, Card, cardClass, EmptyState, hintClass, inputClass, linkClass, Notice, PageHeader, stack, StatusBadge } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/access";
import { adminMessages } from "@/lib/admin/messages";
import { getCatalog, getPricedProduct, type PricedProduct } from "@/lib/catalog/provider";
import { search } from "@/lib/catalog/query";
import { INTRO_MAX, isProductId, loadProductTexts, NAME_MAX, productsWithText, type ProductTexts, type TextsPresent } from "@/lib/catalog/texts";
import type { Product } from "@/lib/catalog/types";
import { getPool, hasDatabase } from "@/lib/db";
import { localizePath } from "@/lib/i18n/paths";
import { interpolate } from "@/lib/text";

export async function generateMetadata() {
  await requirePage("productteksten");
  return { title: adminMessages().texts.title };
}

const LIST_MAX = 100;
const FILTERS = ["alle", "zonder", "met"] as const;
type Filter = (typeof FILTERS)[number];

/**
 * The shop's own introduction per product (user 2026-11-27): a list to find
 * the product, then one form with both languages. Owner only for now
 * (src/lib/admin/permissions.ts).
 */
export default async function ProductTextsPage({ searchParams }: PageProps<"/beheer/productteksten">) {
  await requirePage("productteksten");
  const am = adminMessages();
  const m = am.texts;
  const sp = await searchParams;
  const productId = typeof sp.artikel === "string" && isProductId(sp.artikel) ? sp.artikel : null;

  const loadError = (
    <>
      <PageHeader title={m.title} />
      <Notice tone="danger">
        <p className="font-medium">{am.dashboard.loadError}</p>
      </Notice>
    </>
  );
  if (!hasDatabase) return loadError;

  if (productId) {
    let loaded: { nl: Product; nlEntry: PricedProduct; en: PricedProduct | null; texts: ProductTexts } | null | "missing" = null;
    try {
      const nlEntry = await getPricedProduct("nl", productId);
      loaded = nlEntry
        ? { nl: nlEntry.product, nlEntry, en: await getPricedProduct("en", productId), texts: await loadProductTexts(getPool(), nlEntry.product.source, nlEntry.product.id) }
        : "missing";
    } catch (err) {
      console.error("[beheer/productteksten]", (err as { code?: unknown }).code ?? (err instanceof Error ? err.name : "unknown"));
    }
    if (!loaded) return loadError;
    return (
      <>
        {loaded === "missing" ? (
          <>
            <p>
              <Link href="/beheer/productteksten" className={linkClass}>
                {m.back}
              </Link>
            </p>
            <Notice tone="danger">
              <p className="font-medium">{m.notFound}</p>
            </Notice>
          </>
        ) : (
          <>
            <PageHeader title={m.editTitle} back={{ href: "/beheer/productteksten", label: m.back }} />
            <p className="font-display text-h2 font-semibold break-words">{loaded.nl.name}</p>
            <p className="text-body-sm break-words text-muted tabular-nums">
              {loaded.nl.sku} ·{" "}
              <a href={localizePath("nl", `/product/${loaded.nl.slug}`)} className={linkClass}>
                {m.viewShop}
              </a>
            </p>
            <Card aria-label={m.title}>
              <ProductTextForm
                productId={loaded.nl.id}
                version={loaded.texts.version}
                nl={loaded.texts.nl}
                en={loaded.texts.en}
                ownNames={{ nl: loaded.texts.nameNl, en: loaded.texts.nameEn }}
                supplierNames={{ nl: loaded.nlEntry.supplierName, en: loaded.en?.supplierName ?? loaded.nlEntry.supplierName }}
                max={INTRO_MAX}
                nameMax={NAME_MAX}
                m={m}
                busy={am.actions.busy}
              />
            </Card>
            <Card titleId="supplier-text" title={m.supplierTitle} gap="gap-2">
              {/* Supplier text as plain text, never as HTML (.claude/rules/beveiliging.md § XSS). */}
              {loaded.nl.description.slice(0, 3).map((para, i) => (
                <p key={i} className="max-w-prose text-body-sm break-words whitespace-pre-line text-muted">
                  {para}
                </p>
              ))}
            </Card>
          </>
        )}
      </>
    );
  }

  const query = typeof sp.zoek === "string" ? sp.zoek.slice(0, 100) : "";
  const filter: Filter = typeof sp.toon === "string" && (FILTERS as readonly string[]).includes(sp.toon) ? (sp.toon as Filter) : "alle";
  let data: { catalog: Product[]; withText: Map<string, TextsPresent> } | null = null;
  try {
    const [catalog, withText] = await Promise.all([getCatalog("nl"), productsWithText(getPool())]);
    data = { catalog, withText };
  } catch (err) {
    console.error("[beheer/productteksten]", (err as { code?: unknown }).code ?? (err instanceof Error ? err.name : "unknown"));
  }
  if (!data) return loadError;
  const { catalog, withText } = data;
  // The shop's own search (name, brand, sku); without a query, everything.
  const found = (query.trim() ? search(catalog, query) : catalog).filter((p) => filter === "alle" || (filter === "met") === Boolean(withText.get(`${p.source}:${p.id}`)?.intro.length));

  return (
    <>
      <PageHeader title={m.title} intro={m.intro} />
      {/* A GET form: searching changes nothing, and the address can be shared or reloaded. */}
      <form method="get" className={`${cardClass} gap-3`}>
        <div className="flex flex-col gap-1">
          <label htmlFor="texts-search" className="font-medium">
            {m.searchLabel}
          </label>
          <span id="texts-search-hint" className={hintClass}>
            {m.searchHint}
          </span>
          <input id="texts-search" name="zoek" defaultValue={query} aria-describedby="texts-search-hint" className={inputClass} />
        </div>
        <div className="flex flex-col gap-1 sm:max-w-xs">
          <label htmlFor="texts-filter" className="font-medium">
            {m.filterLabel}
          </label>
          <select id="texts-filter" name="toon" defaultValue={filter} className={inputClass}>
            <option value="alle" className="bg-surface text-foreground">{m.filterAll}</option>
            <option value="zonder" className="bg-surface text-foreground">{m.filterWithout}</option>
            <option value="met" className="bg-surface text-foreground">{m.filterWith}</option>
          </select>
        </div>
        <div>
          <Button type="submit" variant="petrol">
            {m.search}
          </Button>
        </div>
      </form>
      <p role="status" className="text-body-sm text-muted">
        {interpolate(m.results, { shown: Math.min(found.length, LIST_MAX), count: found.length })}
        {found.length > LIST_MAX ? ` ${m.resultsMore}` : ""}
      </p>
      {found.length ? (
        <Card aria-label={m.colProduct}>
          <table role="table" className={stack.table}>
            <thead role="rowgroup" className={stack.head}>
              <tr role="row" className="border-b border-line text-body-sm text-muted">
                <th role="columnheader" scope="col" className="py-2 pe-4 text-start font-medium">{m.colProduct}</th>
                <th role="columnheader" scope="col" className="py-2 pe-4 text-start font-medium">{m.colTexts}</th>
                <th role="columnheader" scope="col" className="py-2 text-end font-medium">
                  <span className="sr-only">{m.edit}</span>
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup" className={stack.body}>
              {found.slice(0, LIST_MAX).map((p) => {
                const present = withText.get(`${p.source}:${p.id}`);
                const langs = present?.intro ?? [];
                return (
                  // On a phone a compact block: the name over the full width, then what is there and the button side by side.
                  <tr role="row" key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-line py-3 last:border-b-0 md:table-row md:py-0">
                    <td role="cell" className={`${stack.cell} col-span-2 break-words`}>
                      {p.name} <span className="text-body-sm text-muted tabular-nums">{p.sku}</span>
                    </td>
                    <td role="cell" className={`${stack.cell} text-body-sm`}>
                      <StatusBadge tone={langs.length ? "good" : "neutral"}>
                        <span>
                          <span className="md:hidden">{m.colTexts}: </span>
                          {langs.length ? langs.map((l) => (l === "nl" ? m.hasNl : m.hasEn)).join(" · ") : m.missing}
                        </span>
                      </StatusBadge>
                      {present?.name ? <span className="text-muted"> · {m.hasName}</span> : null}
                    </td>
                    <td role="cell" className={`${stack.cell} md:pe-0 md:text-end`}>
                      <Link href={`/beheer/productteksten?artikel=${p.id}`} className={buttonClass("secondary")}>
                        {m.edit}
                        <span className="sr-only">: {p.name}</span>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      ) : (
        <EmptyState>{m.none}</EmptyState>
      )}
    </>
  );
}
