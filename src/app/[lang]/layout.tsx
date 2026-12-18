import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Footer } from "@/components/layout/Footer";
import { Header, SlimHeader } from "@/components/layout/Header";
import { HeaderGate } from "@/components/layout/HeaderGate";
import { PageViewCounter } from "@/components/layout/PageViewCounter";
import { isLocale, locales } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import { activeCatalogSource } from "@/lib/catalog/provider";
import { checkoutAvailable } from "@/lib/checkout";
import { testBanner } from "@/lib/notice";
import { siteUrl } from "@/lib/seo";
import { jsonLd, organizationJsonLd } from "@/lib/structured-data";
import { THEME_SCRIPT } from "@/lib/theme";
import "../globals.css";

// Self-hosted at build time: no request to Google from the visitor's browser
// (docs/BRAND.md § Typografie, docs/PRIVACY.md § Derden in de browser).
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const sans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });

// Every shop page is rendered per request, also the ones without data
// (contact, cart, "Zo werkt WonZo"). Prerendered, Next.js sends them with
// `Cache-Control: s-maxage=31536000` (GEMETEN), and Hostinger's CDN can keep the HTML of
// an old deploy for a year. That HTML points at JavaScript the new deploy no
// longer has; most likely an open tab then kept reloading and prefetching (AANNAME): 77,075 requests
// from one address in a day, and Hostinger blocked it (2026-11-21). Dynamic
// pages get `private, no-store`, so the CDN never keeps HTML; static files
// under /_next keep their own long cache.
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const m = getMessages(lang);
  return {
    metadataBase: siteUrl,
    // Template only, no default title or description: every page sets its own (src/lib/seo.ts), and a default made the
    // 404 carry a second title and description after hydration (WZ-5 T-7).
    title: { default: "", template: `%s | ${m.meta.siteName}` },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  // Set by src/proxy.ts for every page request; absent only where the proxy does not run.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const m = getMessages(lang);
  const banner = testBanner(activeCatalogSource(), checkoutAvailable(), m.mock);
  return (
    // data-theme: "system" from the server; the script below sets the visitor's own choice before the first
    // paint (D-33), so the DOM differs from the server's on purpose (suppressHydrationWarning).
    <html lang={lang} data-theme="system" suppressHydrationWarning className={`${display.variable} ${sans.variable}`}>
      <head>
        {/* A fixed string of our own, no data from outside (.claude/rules/beveiliging.md § XSS). The nonce
            from the proxy lets it run under the CSP (src/lib/csp.ts). */}
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col text-body antialiased">
        <a
          href="#inhoud"
          className="sr-only z-50 rounded-md bg-surface px-4 py-3 font-medium focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
        >
          {m.a11y.skipToContent}
        </a>
        {banner ? (
          <p className="bg-warning-soft px-4 py-2 text-center text-body-sm text-warning" role="note">
            {banner}
          </p>
        ) : null}
        <HeaderGate full={<Header locale={lang} m={m} />} slim={<SlimHeader locale={lang} m={m} />} />
        <main id="inhoud" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        <Footer locale={lang} m={m} showPayment={checkoutAvailable()} />
        <PageViewCounter />
        {/* Who sells, for search engines and AI answers; our own company details only (src/lib/structured-data.ts). */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(organizationJsonLd(siteUrl)) }} />
      </body>
    </html>
  );
}
