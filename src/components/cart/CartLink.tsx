"use client";

import Link from "next/link";
import { itemCount } from "@/lib/cart/cart";
import { interpolate } from "@/lib/text";
import { CartIcon } from "../icons";
import { useCart } from "./store";

/**
 * Header link with the number of items; icon always with its word (docs/ONDERZOEK.md § 4).
 * The count sits on the icon, not beside the word: beside it the header row was 404px wide on every phone
 * once something was in the cart (UX-01, WZ-3, measured 2026-12-14).
 */
export function CartLink({ href, label, countLabel }: { href: string; label: string; countLabel: string }) {
  const lines = useCart();
  const count = lines ? itemCount(lines) : 0;
  return (
    <Link href={href} className="inline-flex min-h-11 items-center gap-3 rounded-md px-2 hover:bg-background sm:px-3">
      <span className="relative inline-flex">
        <CartIcon />
        {count > 0 ? (
          <span className="absolute -end-2 -top-2 inline-flex min-w-5 items-center justify-center rounded-pill bg-petrol px-1 text-body-sm leading-5 font-bold text-on-petrol tabular-nums">
            <span aria-hidden="true">{count}</span>
          </span>
        ) : null}
      </span>
      <span>{label}</span>
      {/* Read out after the word, so the link's name stays "Winkelwagen, aantal artikelen: 1". */}
      {count > 0 ? <span className="sr-only">{interpolate(countLabel, { count })}</span> : null}
    </Link>
  );
}
