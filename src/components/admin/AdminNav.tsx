"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { AdminMessages } from "@/lib/admin/messages";
import { CloseIcon, MenuIcon } from "../icons";
import { isCurrent, type NavGroup } from "./nav";

/**
 * One menu, in the HTML once: a side bar from 1024 px, below that behind a
 * button (WZ-7). Closed on a phone means hidden, not rendered twice.
 */
export function AdminNav({ groups, m, logout }: { groups: NavGroup[]; m: AdminMessages["nav"]; logout: ReactNode }) {
  const pathname = usePathname();
  // Open for this page only: after a navigation the menu is closed again.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenAt(null);
      button.current?.focus();
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  return (
    <header className="border-b border-line bg-surface lg:sticky lg:top-0 lg:h-dvh lg:w-60 lg:shrink-0 lg:self-start lg:overflow-y-auto lg:border-e lg:border-b-0">
      <div className="flex min-h-14 items-center justify-between gap-2 px-4 py-1.5 sm:px-6 lg:px-3">
        <Link href="/beheer" className="inline-flex min-h-11 items-center font-display text-h2 font-bold whitespace-nowrap lg:px-3">
          {m.brand}
        </Link>
        <button
          ref={button}
          type="button"
          aria-expanded={open}
          aria-controls="beheer-menu"
          onClick={() => setOpenAt(open ? null : pathname)}
          className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 font-bold ring-1 ring-border sm:px-4 lg:hidden"
        >
          {open ? <CloseIcon /> : <MenuIcon />}
          {open ? m.close : m.menu}
        </button>
      </div>
      <nav
        id="beheer-menu"
        aria-label={m.label}
        className={`${open ? "grid" : "hidden"} items-start gap-x-4 px-4 pb-4 sm:grid-cols-2 sm:px-6 md:grid-cols-3 lg:block lg:px-3`}
      >
        {groups.map((g) => (
          <div key={g.key}>
            {g.key === "home" ? null : <p className="px-3 pt-4 pb-1 text-label text-muted uppercase">{m.groups[g.key]}</p>}
            <ul>
              {g.links.map((l) => {
                const current = isCurrent(l.href, pathname);
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={current ? "page" : undefined}
                      onClick={() => setOpenAt(null)}
                      className={`flex min-h-11 items-center rounded-md px-3 ${current ? "bg-petrol font-bold text-on-petrol" : "hover:bg-background"}`}
                    >
                      {m[l.label]}
                    </Link>
                  </li>
                );
              })}
              {g.key === "settings" && logout ? <li>{logout}</li> : null}
            </ul>
          </div>
        ))}
      </nav>
    </header>
  );
}
