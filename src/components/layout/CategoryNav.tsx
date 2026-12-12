"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * The category row of the header. A client component only to know the current
 * page: the current category gets aria-current and an underline, so it does not
 * rest on colour alone (WCAG 1.4.1). The header itself stays on the server.
 */
export function CategoryNav({ label, items }: { label: string; items: { href: string; label: string }[] }) {
  const pathname = usePathname() ?? "/";
  return (
    <nav aria-label={label} className="-mx-1 flex gap-1 overflow-x-auto pb-2">
      {items.map((item) => {
        // The category page itself and everything under it (subcategories).
        const current = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? "page" : undefined}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-md px-3 font-medium hover:bg-background ${
              current ? "underline decoration-2 underline-offset-8" : ""
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
