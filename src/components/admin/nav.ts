// The panel's menu (WZ-7): which links a role sees, in which group. Pure, so
// it can be tested. It only decides what is shown — every page and action
// checks for itself (src/lib/admin/access.ts).

import { can, type Permission, type Role } from "@/lib/admin/permissions";

export type NavLabel =
  | "dashboard"
  | "orders"
  | "returns"
  | "invoices"
  | "prices"
  | "promotions"
  | "texts"
  | "reviews"
  | "stats"
  | "log"
  | "admins"
  | "mail"
  | "account";

export type NavLink = { label: NavLabel; href: string };
export type NavGroup = { key: "home" | "sales" | "shop" | "numbers" | "settings"; links: NavLink[] };

type Entry = NavLink & { permission?: Permission };

const GROUPS: { key: NavGroup["key"]; links: Entry[] }[] = [
  { key: "home", links: [{ label: "dashboard", href: "/beheer" }] },
  {
    key: "sales",
    links: [
      { label: "orders", href: "/beheer/bestellingen", permission: "bestellingen" },
      { label: "returns", href: "/beheer/retouren", permission: "retouren" },
      { label: "invoices", href: "/beheer/facturen", permission: "facturen" },
    ],
  },
  {
    key: "shop",
    links: [
      { label: "prices", href: "/beheer/prijzen", permission: "prijzen" },
      { label: "promotions", href: "/beheer/kortingen", permission: "kortingen" },
      { label: "texts", href: "/beheer/productteksten", permission: "productteksten" },
      { label: "reviews", href: "/beheer/beoordelingen", permission: "beoordelingen" },
    ],
  },
  {
    key: "numbers",
    links: [
      { label: "stats", href: "/beheer/statistieken", permission: "statistieken" },
      { label: "log", href: "/beheer/logboek", permission: "logboek" },
    ],
  },
  {
    key: "settings",
    links: [
      { label: "admins", href: "/beheer/beheerders", permission: "beheerders" },
      // The mail examples show order data: the permission of the orders screen.
      { label: "mail", href: "/beheer/mail", permission: "bestellingen" },
      { label: "account", href: "/beheer/account" },
    ],
  },
];

/** A group without a visible link is left out, heading and all. */
export function navGroups(role: Role): NavGroup[] {
  return GROUPS.map((g) => ({
    key: g.key,
    links: g.links.filter((l) => !l.permission || can(role, l.permission)).map(({ label, href }) => ({ label, href })),
  })).filter((g) => g.links.length > 0);
}

/** The overview only on its own address; every other link also on its sub pages. */
export function isCurrent(href: string, pathname: string): boolean {
  return pathname === href || (href !== "/beheer" && pathname.startsWith(`${href}/`));
}
