// Content-Security-Policy for the shop's pages (.claude/rules/beveiliging.md
// § Headers en CSP): a fresh nonce per request for scripts, no plugins, no
// foreign <base>, forms only to ourselves and the payment provider.
//
// Sent as Content-Security-Policy-Report-Only first: the browser reports what
// it would block, nothing breaks. Enforcing comes after measuring, with an
// end-to-end test over the checkout — a wrong policy breaks it silently.
// Next.js reads the nonce from this header too and puts it on its own scripts
// (node_modules/next/dist/server/app-render/get-script-nonce-from-header.js).

/** The header this stage sends. Switching to enforcing is this one line. */
export const CSP_HEADER = "Content-Security-Policy-Report-Only";

/** Mollie's hosted checkout (D-05): the only place outside the shop a form may lead. */
const PAYMENT_ORIGIN = "https://www.mollie.com";

/** A nonce of 128 random bits, base64: unpredictable and new for every request. */
export function newNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}

/**
 * The policy for one request. `dev`: React's development build needs eval for
 * its error stacks; production does not. Styles allow inline: next/image and
 * the components set style attributes, and a style cannot run code.
 * upgrade-insecure-requests is left out: a report-only policy ignores it, and
 * Hostinger's CDN already sends it.
 */
export function contentSecurityPolicy(nonce: string, dev = false): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    `form-action 'self' ${PAYMENT_ORIGIN}`,
    "frame-ancestors 'none'",
  ].join("; ");
}
