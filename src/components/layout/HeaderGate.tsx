"use client";

import { usePathname } from "next/navigation";
import { resolvePublicPath } from "@/lib/i18n/paths";

/**
 * Chooses the header by page: checkout gets the slim one, so every link on it
 * is an exit the customer chose (docs/SCHERMEN.md § Afrekenen). The root
 * layout cannot see the path (the proxy rewrites it), and a route group would
 * move every page; the browser path is known here, and LanguageSwitch reads it
 * the same way. The status page (/bestelling) is another route and keeps the
 * full header on purpose.
 */
export function HeaderGate({ full, slim }: { full: React.ReactNode; slim: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  let resolved = resolvePublicPath(pathname);
  // A Dutch word under /en or a /nl prefix redirects to the public address; judge that one.
  if (resolved.kind === "redirect") resolved = resolvePublicPath(resolved.to);
  const isCheckout = resolved.kind === "rewrite" ? /^\/(nl|en)\/afrekenen\/?$/.test(resolved.internalPath) : false;
  return <>{isCheckout ? slim : full}</>;
}
