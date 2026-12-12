import Image from "next/image";
import Link from "next/link";
import { assortment } from "@/lib/catalog/assortment";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages";
import { localizePath } from "@/lib/i18n/paths";
import { CartLink } from "../cart/CartLink";
import { CheckIcon, SearchIcon } from "../icons";
import { Container } from "../ui";
import { CategoryNav } from "./CategoryNav";
import { LanguageSwitch } from "./LanguageSwitch";
import { ThemeToggle } from "./ThemeToggle";

export function SearchForm({ locale, m, big = false, defaultValue }: { locale: Locale; m: Messages; big?: boolean; defaultValue?: string }) {
  const id = big ? "search-hero" : "search-header";
  return (
    <form role="search" method="get" action={localizePath(locale, "/zoeken")} className="flex w-full">
      <label htmlFor={id} className="sr-only">
        {m.header.searchLabel}
      </label>
      <input
        id={id}
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder={m.header.searchPlaceholder}
        autoComplete="off"
        className={`w-full min-w-0 rounded-s-md border border-e-0 border-border bg-surface px-4 placeholder:text-muted ${big ? "min-h-14 text-body" : "min-h-11"}`}
      />
      <button type="submit" className={`inline-flex shrink-0 items-center gap-2 rounded-e-md bg-petrol px-4 font-medium text-on-petrol ${big ? "min-h-14" : "min-h-11"}`}>
        <SearchIcon />
        <span>{m.header.searchButton}</span>
      </button>
    </form>
  );
}

/**
 * Checkout header (docs/SCHERMEN.md § Afrekenen): logo (the customer can always leave), language and theme.
 * No info bar, search, categories or cart link: the page has its own way back to the cart.
 */
export function SlimHeader({ locale, m }: { locale: Locale; m: Messages }) {
  return (
    <header className="border-b border-line bg-surface">
      <Container className="flex items-center gap-x-4 py-3">
        <Link href={localizePath(locale, "/")} aria-label={m.a11y.home} className="inline-flex min-h-11 items-center">
          <Image src="/brand/wonzo-wordmark.svg" alt="" width={125} height={32} priority unoptimized className="only-light" />
          <Image src="/brand/wonzo-wordmark-light.svg" alt="" width={125} height={32} priority unoptimized className="only-dark" />
        </Link>
        <div className="ms-auto flex items-center gap-1">
          <ThemeToggle dark={m.header.themeDark} light={m.header.themeLight} hidden={m.header.themeDarkHidden} />
          <LanguageSwitch locale={locale} label={m.header.language} title={m.header.languageLabel} />
        </div>
      </Container>
    </header>
  );
}

export function Header({ locale, m }: { locale: Locale; m: Messages }) {
  return (
    <header>
      {/* Info bar in petrol (docs/BRAND.md: petrol carries trust). Never orange on petrol (1.97:1). */}
      <div className="on-petrol bg-petrol text-body-sm text-on-petrol">
        <Container className="flex flex-wrap justify-center gap-x-6 gap-y-1 py-2 sm:justify-between">
          {[m.usp.delivery, m.usp.withdrawal, m.usp.ideal].map((u, i) => (
            // Three promises on wide screens, two on a phone, so the bar stays one line.
            <span key={u} className={`items-center gap-1.5 ${i === 2 ? "hidden sm:inline-flex" : "inline-flex"}`}>
              <CheckIcon className="size-4" />
              {u}
            </span>
          ))}
        </Container>
      </div>
      <div className="border-b border-line bg-surface">
        <Container className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3">
          <Link href={localizePath(locale, "/")} aria-label={m.a11y.home} className="inline-flex min-h-11 items-center">
            {/* Ink wordmark on the light header, the cream one on the dark (D-33): one of the two is hidden. */}
            <Image src="/brand/wonzo-wordmark.svg" alt="" width={125} height={32} priority unoptimized className="only-light" />
            <Image src="/brand/wonzo-wordmark-light.svg" alt="" width={125} height={32} priority unoptimized className="only-dark" />
          </Link>
          <div className="order-last w-full md:order-none md:flex-1">
            <SearchForm locale={locale} m={m} />
          </div>
          <div className="ms-auto flex items-center gap-1 md:ms-0">
            <ThemeToggle dark={m.header.themeDark} light={m.header.themeLight} hidden={m.header.themeDarkHidden} />
            <LanguageSwitch locale={locale} label={m.header.language} title={m.header.languageLabel} />
            <CartLink href={localizePath(locale, "/winkelwagen")} label={m.header.cart} countLabel={m.header.cartCount} />
          </div>
        </Container>
        <Container>
          <CategoryNav
            label={m.header.categories}
            items={assortment.map((c) => ({
              href: localizePath(locale, `/${c.slug[locale]}`),
              label: m.categories[c.key as keyof Messages["categories"]].name,
            }))}
          />
        </Container>
      </div>
    </header>
  );
}
