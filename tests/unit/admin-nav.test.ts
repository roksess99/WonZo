// The panel's menu per role (WZ-7, D-07): exactly the links of the menu table,
// no empty group, and which link is the current page.

import { describe, expect, it } from "vitest";
import { isCurrent, navGroups } from "@/components/admin/nav";
import type { Role } from "@/lib/admin/permissions";

const menu = (role: Role) => navGroups(role).map((g) => [g.key, g.links.map((l) => l.href)]);

describe("navGroups", () => {
  it("the owner sees every screen, grouped", () => {
    expect(menu("eigenaar")).toEqual([
      ["home", ["/beheer"]],
      ["sales", ["/beheer/bestellingen", "/beheer/retouren", "/beheer/facturen"]],
      ["shop", ["/beheer/prijzen", "/beheer/kortingen", "/beheer/productteksten", "/beheer/beoordelingen"]],
      ["numbers", ["/beheer/statistieken", "/beheer/logboek"]],
      ["settings", ["/beheer/beheerders", "/beheer/mail", "/beheer/account"]],
    ]);
  });

  it("the bookkeeper: overview, invoices, own account", () => {
    expect(menu("boekhouder")).toEqual([
      ["home", ["/beheer"]],
      ["sales", ["/beheer/facturen"]],
      ["settings", ["/beheer/account"]],
    ]);
  });

  it("marketing: promotions, reviews, statistics, own account", () => {
    expect(menu("marketing")).toEqual([
      ["home", ["/beheer"]],
      ["shop", ["/beheer/kortingen", "/beheer/beoordelingen"]],
      ["numbers", ["/beheer/statistieken"]],
      ["settings", ["/beheer/account"]],
    ]);
  });
});

describe("isCurrent", () => {
  it("a sub page marks its screen; the overview only itself", () => {
    expect(isCurrent("/beheer/bestellingen", "/beheer/bestellingen/1")).toBe(true);
    expect(isCurrent("/beheer/bestellingen", "/beheer/bestellingen")).toBe(true);
    expect(isCurrent("/beheer", "/beheer/bestellingen")).toBe(false);
    expect(isCurrent("/beheer", "/beheer")).toBe(true);
    expect(isCurrent("/beheer/mail", "/beheer/mailing")).toBe(false);
  });
});
