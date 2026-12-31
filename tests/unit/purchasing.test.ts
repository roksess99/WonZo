// Purchasing without a database: the purchase-order machine, the 10 % rule of
// D-04, the guard that keeps a real order from happening by mistake, and how
// BigBuy's answers are read (docs/api/LEVERANCIER.md § 10). The flow itself
// runs against the test database (tests/integration/purchasing.test.ts).

import { describe, expect, it } from "vitest";
import { createdId, lookupAnswer, orderBody, orderingMode, parseCheck, parsePodServices, pickCarrier, placeAnswer, shippingBody } from "@/lib/catalog/bigbuy/ordering";
import { money } from "@/lib/money";
import { canTransitionSupplierOrder, increasePercent, priceAcceptable } from "@/lib/orders/supplier-states";

describe("the purchase-order machine (docs/STATE_MACHINES.md § Supplier order)", () => {
  it("never sends again without knowing whether the first one arrived", () => {
    for (const actor of ["system", "admin", "reconciliation", "provider"] as const) expect(canTransitionSupplierOrder("UNKNOWN", "SUBMITTING", actor)).toBe(false);
  });
  it("a refusal is tried again (D-04), by the code or the owner — nobody else", () => {
    expect(canTransitionSupplierOrder("REJECTED", "SUBMITTING", "system")).toBe(true);
    expect(canTransitionSupplierOrder("REJECTED", "SUBMITTING", "admin")).toBe(true);
    expect(canTransitionSupplierOrder("REJECTED", "SUBMITTING", "provider")).toBe(false);
  });
  it("a refused order is only placed on the supplier's own confirmation", () => {
    expect(canTransitionSupplierOrder("REJECTED", "PLACED", "reconciliation")).toBe(true);
    for (const actor of ["system", "admin", "provider"] as const) expect(canTransitionSupplierOrder("REJECTED", "PLACED", actor)).toBe(false);
  });
  it("nothing is placed without first being recorded as SUBMITTING", () => {
    expect(canTransitionSupplierOrder("DRAFT", "PLACED", "system")).toBe(false);
    expect(canTransitionSupplierOrder("DRAFT", "SUBMITTING", "system")).toBe(true);
  });
  it("an order at the supplier cannot be cancelled from here", () => {
    expect(canTransitionSupplierOrder("PLACED", "CANCELLED", "admin")).toBe(false);
    expect(canTransitionSupplierOrder("DRAFT", "CANCELLED", "admin")).toBe(true);
  });
});

describe("the price (D-04: up to 10 % more is ordered)", () => {
  it("frozen € 10,00: € 11,00 is ordered, € 11,01 waits for the owner", () => {
    expect(priceAcceptable(1000, 1100)).toBe(true);
    expect(priceAcceptable(1000, 1101)).toBe(false);
    expect(priceAcceptable(1000, 900)).toBe(true);
  });
  it("the percentage shown is rounded down: € 10,00 → € 11,59 is 15 %", () => {
    expect(increasePercent(1000, 1159)).toBe(15);
    expect(increasePercent(1000, 900)).toBe(0);
  });
});

describe("SUPPLIER_ORDERING: no real order by mistake", () => {
  const sandbox = { SUPPLIER_API_TOKEN: "t", SUPPLIER_BASE_URL: "https://api.sandbox.bigbuy.eu" };
  const live = { SUPPLIER_API_TOKEN: "t", SUPPLIER_BASE_URL: "https://api.bigbuy.eu" };
  it("is off unless it says otherwise", () => {
    expect(orderingMode({})).toBe("off");
    expect(orderingMode({ ...live, SUPPLIER_ORDERING: "" })).toBe("off");
    expect(() => orderingMode({ SUPPLIER_ORDERING: "yes" })).toThrow(/must be "off", "sandbox" or "live"/);
  });
  it("sandbox only against the sandbox — not against the live address the catalog uses", () => {
    expect(orderingMode({ ...sandbox, SUPPLIER_ORDERING: "sandbox" })).toBe("sandbox");
    expect(() => orderingMode({ ...live, SUPPLIER_ORDERING: "sandbox" })).toThrow(/api\.sandbox\.bigbuy\.eu/);
  });
  it("live only in production, against the live address", () => {
    expect(() => orderingMode({ ...live, SUPPLIER_ORDERING: "live", NODE_ENV: "development" })).toThrow(/outside production/);
    expect(() => orderingMode({ ...sandbox, SUPPLIER_ORDERING: "live", NODE_ENV: "production" })).toThrow(/api\.bigbuy\.eu/);
    expect(orderingMode({ ...live, SUPPLIER_ORDERING: "live", NODE_ENV: "production" })).toBe("live");
  });
  it("needs a token and an address", () => {
    expect(() => orderingMode({ SUPPLIER_ORDERING: "sandbox" })).toThrow(/needs SUPPLIER_API_TOKEN/);
  });
});

describe("BigBuy's answers", () => {
  const req = {
    reference: "WZ-2026-00012",
    lines: [{ sku: "S1300106", quantity: 2 }],
    address: { firstName: "Test", lastName: "Klant", street: "Teststraat", houseNumber: "1a", postcode: "1234 AB", city: "Arnhem", country: "NL", phone: "0612345678", email: "k@example.nl" },
    language: "nl" as const,
  };
  it("the order: our reference, paid from the balance, a carrier, street and number together, postcode without a space", () => {
    expect(orderBody(req, "seur")).toEqual({
      order: {
        internalReference: "WZ-2026-00012",
        language: "nl",
        paymentMethod: "moneybox",
        carriers: [{ name: "seur" }],
        shippingAddress: { firstName: "Test", lastName: "Klant", country: "NL", postcode: "1234AB", town: "Arnhem", address: "Teststraat 1a", phone: "0612345678", email: "k@example.nl" },
        products: [{ reference: "S1300106", quantity: 2 }],
      },
    });
  });
  // GEMETEN 2026-12-07: without `carriers`, order/check answers HTTP 400 "Please enter one or more carriers".
  it("never an order without a carrier BigBuy knows", () => {
    expect(() => orderBody(req, "")).toThrow(/carrier/);
    expect(() => orderBody(req, "SEUR")).toThrow(/carrier/);
    expect(() => orderBody(req, "postnl")).toThrow(/carrier/);
  });
  it("asks the shipping cost for this order: country in lower case, postcode without a space", () => {
    expect(shippingBody(req)).toEqual({ order: { delivery: { isoCountry: "nl", postCode: "1234AB" }, products: [{ reference: "S1300106", quantity: 2 }] } });
  });
  // GEMETEN 2026-12-07, production (scripts/measure-carriers.mjs, V0100893 to NL): shipping/orders has no `pod`;
  // shipping/carriers has it per service, as a boolean. The ids match: 61 (SEUR) and 181 (TNT) are in both.
  const offered = { shippingOptions: [
    { shippingService: { id: "61", delay: "3-4 days", name: "SEUR", transportMethod: "van", serviceName: "SEUR" }, cost: 8.58, weight: 0.128 },
    { shippingService: { id: "181", delay: "2 days", name: "TNT", transportMethod: "van", serviceName: "TNT" }, cost: 16.19, weight: 0.2 },
  ] };
  const carriersList = [
    { id: "4", name: "SEUR", shippingServices: [{ id: "54", delay: "1-2 dagen", name: "SEUR", pod: true }, { id: "61", delay: "3-4 dagen", name: "SEUR", pod: true }] },
    { id: "6", name: "TNT", shippingServices: [{ id: "181", delay: "2 dagen", name: "TNT", pod: true }] },
  ];
  it("the services with proof of delivery: pod true (measured) or 1 (doc.json), nothing else", () => {
    expect([...parsePodServices(carriersList)].sort()).toEqual(["181", "54", "61"]);
    expect([...parsePodServices([{ shippingServices: [{ id: 7, pod: 1 }, { id: "8", pod: false }, { id: "9", pod: "1" }, { id: "10" }] }])]).toEqual(["7"]);
    expect(parsePodServices({ code: 404 }).size).toBe(0);
  });
  it("the carrier: the cheapest with proof of delivery, in BigBuy's order words (user, 2026-12-07)", () => {
    expect(pickCarrier(offered, parsePodServices(carriersList))).toBe("seur");
    // Proof of delivery comes from the list, by the service id: SEUR's service not in it, so TNT.
    expect(pickCarrier(offered, new Set(["181"]))).toBe("tnt");
    // doc.json's form (an array of groups) is read too.
    expect(pickCarrier([offered], new Set(["61", "181"]))).toBe("seur");
  });
  it("equal cost: the same choice every time; unknown names and costs are skipped", () => {
    const pod = new Set(["1", "2", "3", "4"]);
    expect(pickCarrier({ shippingOptions: [{ shippingService: { id: "1", name: "TNT" }, cost: 8 }, { shippingService: { id: "2", name: "GLS" }, cost: 8 }] }, pod)).toBe("gls");
    expect(pickCarrier({ shippingOptions: [{ shippingService: { id: "3", name: "PostNL" }, cost: 1 }, { shippingService: { id: "4", name: "SEUR" }, cost: "2" }] }, pod)).toBeNull();
  });
  it("no service with proof of delivery, or no answer we can read: none", () => {
    expect(pickCarrier(offered, new Set())).toBeNull();
    expect(pickCarrier({ shippingOptions: [] }, new Set(["61"]))).toBeNull();
    expect(pickCarrier(null, new Set(["61"]))).toBeNull();
    expect(pickCarrier({ code: 404, message: "No carriers found." }, new Set(["61"]))).toBeNull();
  });
  it("a check's totals are JSON numbers, read exactly to cents", () => {
    expect(parseCheck({ totalWithoutTaxesAndWithoutShippingCost: 18.22, totalWithoutTaxes: 26.8, total: 32.43 })).toEqual({ kind: "ok", products: money(1822), total: money(3243) });
    expect(parseCheck({ total: 1 })).toEqual({ kind: "unknown" });
  });
  it("the created id comes from the Location header, else from the body", () => {
    expect(createdId("https://api.bigbuy.eu/rest/order/1234567", null)).toBe("1234567");
    expect(createdId("/rest/order/1234567.json", null)).toBe("1234567");
    expect(createdId(null, { order_id: 42 })).toBe("42");
    expect(createdId(null, {})).toBeNull();
  });
  it("placing: 201 is placed; a 409, 429, 5xx, timeout or a 201 without an id is unknown; another 4xx is a refusal", () => {
    expect(placeAnswer({ status: 201, json: null, location: "/rest/order/9" })).toEqual({ kind: "placed", supplierOrderRef: "9" });
    expect(placeAnswer({ status: 201, json: null, location: null })).toEqual({ kind: "unknown" });
    for (const status of [409, 429, 500, 503, "timeout", "network"] as const) expect(placeAnswer({ status, json: null, location: null })).toEqual({ kind: "unknown" });
    expect(placeAnswer({ status: 400, json: { code: 400, message: "Insufficient balance" }, location: null })).toEqual({ kind: "refused", status: 400, message: "Insufficient balance" });
  });
  it("looking up: only a 404 proves nothing arrived (the sandbox answers 500)", () => {
    expect(lookupAnswer({ status: 200, json: { id: "9", totalPaidTaxIncl: "32.43" }, location: null })).toEqual({ kind: "found", supplierOrderRef: "9" });
    expect(lookupAnswer({ status: 404, json: null, location: null })).toEqual({ kind: "absent" });
    expect(lookupAnswer({ status: 500, json: null, location: null })).toEqual({ kind: "unknown" });
  });
});
