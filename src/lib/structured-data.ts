// Structured data (schema.org JSON-LD) for search engines and AI search
// (.claude/rules/frontend.md § SEO: the markup describes what is on the page,
// from the same fields). Pure: the values come from the company details, the
// shipping rule and the return window the shop itself uses, so the markup
// can never promise something the page does not say.

import type { Product, SoldOutProduct } from "@/lib/catalog/types";
import { company } from "@/lib/company";
import { companyDefinition, postalAddress } from "@/lib/company-facts";
import { toDecimalString } from "@/lib/money";
import { shippingFor } from "@/lib/pricing/shipping";
import { WITHDRAWAL_DAYS } from "@/lib/returns/amount";

export { postalAddress };

/**
 * The 14-day withdrawal window, once: the product's offer and the shop's own
 * markup both use it, so they cannot differ (WZ-2 S-05).
 */
export function returnPolicyJsonLd() {
  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: "NL",
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: WITHDRAWAL_DAYS,
    returnMethod: "https://schema.org/ReturnByMail",
  };
}

/**
 * Who sells: on every page, so search engines and AI answers know the shop as one company (D-35: company details).
 * Only confirmed fields: no sameAs and no telephone, because the owner has none to give (2026-12-12).
 */
export function organizationJsonLd(base: URL) {
  const address = postalAddress(company.address);
  return {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    "@id": new URL("/#organization", base).toString(),
    name: company.tradeName,
    legalName: company.legalName,
    url: new URL("/", base).toString(),
    logo: new URL("/brand/png/wonzo-mark-512px.png", base).toString(),
    email: company.email,
    // The same definition as on /zo-werkt-wonzo, in the shop's default language.
    description: companyDefinition("nl"),
    ...(company.vat ? { vatID: company.vat } : {}),
    identifier: { "@type": "PropertyValue", propertyID: "KvK", value: company.kvk },
    ...(address ? { address: { "@type": "PostalAddress", ...address, addressCountry: "NL" } } : {}),
    areaServed: { "@type": "Country", name: "NL" },
    hasMerchantReturnPolicy: returnPolicyJsonLd(),
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      email: company.email,
      url: new URL("/contact", base).toString(),
      availableLanguage: ["nl", "en"],
    },
  };
}

/**
 * The offer of one product page: price and availability, what shipping one
 * piece costs (the shop's own rule, D-13: free from € 50, large items per
 * piece), the delivery time and the 14-day withdrawal window. No rating until
 * there are real reviews (D-12).
 */
export function productJsonLd(p: Product | SoldOutProduct, url: string, base: URL, intro: string | null = null) {
  const shipping = shippingFor(p.price, [{ shippingAlone: p.shippingAlone, quantity: 1 }]).total;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    sku: p.sku,
    ...(p.ean ? { gtin13: p.ean } : {}),
    ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
    ...(p.imageUrls.length ? { image: p.imageUrls.map((u) => new URL(u, base).toString()) } : {}),
    // The shop's own introduction first, as on the page (src/lib/catalog/texts.ts), then the supplier's text.
    description: [...(intro ? [intro] : []), ...p.description].join(" "),
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: p.price.currency,
      price: toDecimalString(p.price),
      availability: p.availability === "out_of_stock" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@id": new URL("/#organization", base).toString() },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: { "@type": "MonetaryAmount", value: toDecimalString(shipping), currency: shipping.currency },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "NL" },
        // Sold out: there is no offer, so no delivery time to promise.
        ...(p.availability === "out_of_stock"
          ? {}
          : {
              deliveryTime: {
                "@type": "ShippingDeliveryTime",
                transitTime: { "@type": "QuantitativeValue", minValue: p.delivery.minWorkingDays, maxValue: p.delivery.maxWorkingDays, unitCode: "DAY" },
              },
            }),
      },
      hasMerchantReturnPolicy: returnPolicyJsonLd(),
    },
  };
}

/**
 * The breadcrumb the page shows, as BreadcrumbList: the same items, in the
 * same order (.claude/rules/frontend.md § SEO: markup describes the page).
 * The last item is the page itself and has no link, which schema.org allows.
 */
export function breadcrumbJsonLd(items: { href?: string; label: string }[], base: URL) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.label,
      ...(item.href ? { item: new URL(item.href, base).toString() } : {}),
    })),
  };
}

/**
 * An editorial page such as a buying guide (WZ-5 S-2): written and published
 * by the shop itself, so author and publisher point at the organisation.
 * `modified` must be the date the page shows. No rating of any kind (D-12).
 */
export function articleJsonLd(
  a: { headline: string; description: string; url: string; inLanguage: string; published: string; modified: string },
  base: URL,
) {
  // Inline with name and url, not only a reference: a reader of this one block (a validator, an AI answer) then
  // still knows who wrote it. Same values as organizationJsonLd, so they cannot drift apart.
  const shop = organizationJsonLd(base);
  const organization = { "@type": "Organization", "@id": shop["@id"], name: shop.name, url: shop.url };
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.headline,
    description: a.description,
    mainEntityOfPage: a.url,
    inLanguage: a.inLanguage,
    datePublished: a.published,
    dateModified: a.modified,
    author: organization,
    publisher: organization,
  };
}

/** The site itself, on the home page of each language: its name, address and language, published by the shop. */
export function websiteJsonLd(base: URL, homePath: string, name: string, description: string, inLanguage: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": new URL(`${homePath === "/" ? "" : homePath}/#website`, base).toString(),
    name,
    description,
    url: new URL(homePath, base).toString(),
    inLanguage,
    publisher: { "@id": new URL("/#organization", base).toString() },
  };
}

/** For a <script type="application/ld+json">: our own data, with "<" escaped so a product name cannot close the tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
