import Link from "next/link";
import type { Product } from "@/lib/catalog/types";
import type { Locale } from "@/lib/i18n/config";
import { t, type Messages } from "@/lib/i18n/messages";
import { localizePath } from "@/lib/i18n/paths";
import { formatMoney } from "@/lib/money";
import { CheckIcon, TruckIcon } from "../icons";
import { ProductImage } from "./ProductImage";

type Props = {
  product: Product;
  locale: Locale;
  m: Messages;
  priority?: boolean;
  /** Heading level of the card title: h2 under an h1 (category, search), h3 under an h2 section (WCAG 1.3.1). */
  headingLevel?: "h2" | "h3";
};

/**
 * Every card carries the same: image, name, brand, stock, delivery time and
 * price (docs/SCHERMEN.md). No extra buttons — the whole card is one link.
 */
export function ProductCard({ product, locale, m, priority, headingLevel = "h3" }: Props) {
  const href = localizePath(locale, `/product/${product.slug}`);
  const Heading = headingLevel;
  return (
    <article className="group relative flex h-full flex-col gap-3 rounded-md bg-surface p-4 ring-1 ring-line transition-shadow hover:shadow-md">
      <ProductImage
        src={product.imageUrls[0]}
        alt={product.name}
        noImageText={m.product.noImage}
        priority={priority}
        sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
      />
      <div className="flex flex-1 flex-col gap-1">
        {product.brand ? <p className="text-label uppercase text-muted">{product.brand}</p> : null}
        <Heading className="line-clamp-3 text-body font-medium">
          {/* The whole card is the link (after: overlay), so the ring sits on that overlay. The link's own ring is off
              with "!": the global :focus-visible rule (globals.css) is outside Tailwind's layers and would win,
              ringing only the name. Same pattern as Hero. */}
          <Link
            href={href}
            className="after:absolute after:inset-0 after:rounded-md focus-visible:outline-none! focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-[var(--focus)] focus-visible:after:outline"
          >
            {product.name}
          </Link>
        </Heading>
        <p className="mt-auto flex items-center gap-1.5 pt-2 text-body-sm text-in-stock">
          <CheckIcon className="size-4" />
          {m.product.inStock}
        </p>
        <p className="flex items-center gap-1.5 text-body-sm text-muted">
          <TruckIcon className="size-4" />
          {t(m.product.delivery, { min: product.delivery.minWorkingDays, max: product.delivery.maxWorkingDays })}
        </p>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1">
          <span className="text-price font-bold tabular-nums">{formatMoney(product.price)}</span>
          {/* The discount actually given, rounded down (docs/PRIJZEN.md § 2); no "was" price without 30 days of history. */}
          {product.promotion && product.promotion.shownPercent > 0 ? (
            <span className="rounded-sm bg-brand-soft px-2 py-0.5 text-body-sm font-bold text-foreground ring-1 ring-border">{t(m.product.promotionFlag, { percent: product.promotion.shownPercent })}</span>
          ) : null}
        </p>
      </div>
    </article>
  );
}
