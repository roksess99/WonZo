import Link from "next/link";
import { pageWindow } from "@/lib/catalog/query";
import { t, type Messages } from "@/lib/i18n/messages";

/**
 * Pages of a listing as plain links (D-40): every page has its own address, works without JavaScript and
 * is reachable for a crawler. The current page is marked with aria-current; each target is at least 44 px.
 */
export function Pagination({ label, page, pageCount, href, m }: { label: string; page: number; pageCount: number; href: (page: number) => string; m: Messages }) {
  const L = m.listing;
  const base = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-3";
  const link = `${base} bg-surface ring-1 ring-line hover:ring-border`;
  return (
    <nav aria-label={label} className="flex flex-col items-center gap-3">
      <p className="text-body-sm text-muted">{t(L.pageOf, { page, pages: pageCount })}</p>
      <ul className="flex flex-wrap items-center justify-center gap-2">
        {page > 1 ? (
          <li>
            <Link href={href(page - 1)} className={link}>
              {L.pagePrev}
            </Link>
          </li>
        ) : null}
        {pageWindow(page, pageCount).map((n, i) => (
          <li key={n === "gap" ? `gap-${i}` : n}>
            {n === "gap" ? (
              <span aria-hidden="true" className="px-1">
                …
              </span>
            ) : (
              <Link
                href={href(n)}
                aria-current={n === page ? "page" : undefined}
                aria-label={t(L.goToPage, { page: n })}
                className={`${base} tabular-nums ${n === page ? "bg-petrol text-on-petrol ring-2 ring-[color:light-dark(var(--petrol),var(--foreground))]" : "bg-surface ring-1 ring-line hover:ring-border"}`}
              >
                {n}
              </Link>
            )}
          </li>
        ))}
        {page < pageCount ? (
          <li>
            <Link href={href(page + 1)} className={link}>
              {L.pageNext}
            </Link>
          </li>
        ) : null}
      </ul>
    </nav>
  );
}
