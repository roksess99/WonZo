import { describe, expect, it } from "vitest";
import { refundText } from "@/components/admin/refund-text";
import { auditActor, orderEventProvider } from "@/components/admin/audit";
import { orderProblems } from "@/components/admin/order-problems";
import { purchaseNotice, purchaseNoticeText, type PurchaseFacts } from "@/components/admin/purchase-notice";
import { adminMessages } from "@/lib/admin/messages";
import { money } from "@/lib/money";

const m = adminMessages();
const failedAt = new Date("2026-10-22T06:20:00Z");
const now = new Date("2026-10-22T12:00:00Z");
const base: PurchaseFacts = { status: "REJECTED", blockedReason: null, expectedCost: money(1000), checkedProducts: null, firstFailedAt: failedAt, gaveUpAt: null, lastError: "not enough balance" };

describe("purchase notice above the buttons", () => {
  it("says it is tried again until 24 hours after the first failure", () => {
    expect(purchaseNotice(base, false, false, now)).toEqual({ kind: "failing", error: "not enough balance", until: new Date("2026-10-23T06:20:00Z") });
  });

  it("never says it is tried again while held or while ordering is off", () => {
    expect(purchaseNotice(base, true, false, now)).toBeNull();
    expect(purchaseNotice(base, true, true, now)).toBeNull();
    const off = purchaseNotice(base, false, true, now);
    expect(off?.kind).toBe("failing-off");
    const text = purchaseNoticeText(off!, "WZ-1", m);
    expect(`${text.title} ${text.text ?? ""}`).not.toContain("opnieuw geprobeerd");
    expect(text.text).toBe(m.order.purchaseFailingOffAction);
  });

  it("names no time once the 24 hours are over", () => {
    const later = purchaseNotice(base, false, false, new Date("2026-10-23T06:20:00Z"));
    expect(later).toEqual({ kind: "failing", error: "not enough balance", until: null });
    expect(purchaseNoticeText(later!, "WZ-1", m).text).toBe(m.attention.purchaseFailingPastAction);
  });

  it("says why nothing is ordered when a choice is asked while held or off", () => {
    const gaveUp = { ...base, gaveUpAt: new Date("2026-10-23T06:30:00Z") };
    const blocked = { ...base, status: "DRAFT", blockedReason: "PRICE_INCREASE", checkedProducts: money(1250), firstFailedAt: null };
    for (const p of [gaveUp, blocked]) {
      expect(purchaseNoticeText(purchaseNotice(p, true, true, now)!, "WZ-1", m).text).toContain(m.order.purchaseNothingHeld);
      expect(purchaseNoticeText(purchaseNotice(p, false, true, now)!, "WZ-1", m).text).toContain(m.order.purchaseNothingOff);
      expect(purchaseNoticeText(purchaseNotice(p, false, false, now)!, "WZ-1", m).text).not.toContain("niets besteld");
    }
  });

  it("gave up after 24 hours", () => {
    expect(purchaseNotice({ ...base, gaveUpAt: new Date("2026-10-23T06:30:00Z") }, false, false, now)?.kind).toBe("gave-up");
  });

  it("asks a decision when the price rose too much", () => {
    expect(purchaseNotice({ ...base, status: "DRAFT", blockedReason: "PRICE_INCREASE", checkedProducts: money(1250), firstFailedAt: null }, false, false, now)).toEqual({ kind: "blocked", expected: money(1000), checked: money(1250), waiting: null });
  });

  it("an unknown answer comes first and promises no lookup while ordering is off", () => {
    const p = { ...base, status: "UNKNOWN" };
    expect(purchaseNotice(p, false, false, now)).toEqual({ kind: "unknown", off: false });
    expect(purchaseNotice(p, true, false, now)).toEqual({ kind: "unknown", off: false });
    expect(purchaseNoticeText(purchaseNotice(p, false, true, now)!, "WZ-1", m).text).toBe(m.order.purchaseUnknownOff);
  });

  it("is silent for a purchase that is fine or finished", () => {
    for (const status of ["SUBMITTING", "PLACED", "SHIPPED", "DELIVERED", "CANCELLED"]) expect(purchaseNotice({ ...base, status }, false, false, now)).toBeNull();
    expect(purchaseNotice({ ...base, status: "DRAFT", firstFailedAt: null, lastError: null }, false, false, now)).toBeNull();
  });
});

describe("what the supplier said", () => {
  it("is a line of its own, and absent without an error", () => {
    const failing = purchaseNoticeText(purchaseNotice(base, false, false, now)!, "WZ-1", m);
    expect(failing.title).toBe(m.attention.purchaseFailing);
    expect(failing.detail).toContain("not enough balance");
    expect(purchaseNoticeText(purchaseNotice({ ...base, lastError: null }, false, false, now)!, "WZ-1", m).detail).toBeUndefined();
  });
});

describe("the other problems of an order", () => {
  const at = (minutes: number) => new Date(now.getTime() - minutes * 60_000);
  const payment = (id: string, status: "PAID" | "CHARGED_BACK" | "FAILED") => ({ id, status, amount: money(1000), method: null, providerPaymentId: null, createdAt: at(60) });
  const refund = (id: string, status: "FAILED" | "UNKNOWN" | "SUCCEEDED", minutes: number) => ({ id, paymentId: "p1", status, amount: money(1000), reason: "x", requestedBy: "admin", providerRefundId: null, createdAt: at(minutes) });
  const order = { status: "PAID" as const, holdReason: null, payments: [payment("p1", "PAID")], refunds: [], failedMails: [] };
  const keys = (o: Parameters<typeof orderProblems>[0]) => orderProblems(o, now, m).map((p) => p.key);

  it("is silent for a healthy paid order", () => {
    expect(keys(order)).toEqual([]);
  });

  it("names a mail and an invoice that could not be made", () => {
    const found = orderProblems({ ...order, failedMails: [{ id: 1, kind: "order-confirmation", error: "550" }, { id: 2, kind: "invoice", error: "" }] }, now, m);
    expect(found.map((p) => p.title)).toEqual([expect.stringContaining(m.attention.mailKinds["order-confirmation"]), m.attention.invoiceFailed]);
    expect(found[0].detail).toContain("550");
    expect(found[1].detail).toBeUndefined();
  });

  it("flags a payment the order did not take, never on a held order", () => {
    expect(keys({ ...order, status: "CANCELLED" })).toEqual(["paid-p1"]);
    expect(keys({ ...order, payments: [payment("p1", "PAID"), payment("p2", "PAID")] })).toEqual(["paid-p2"]);
    expect(keys({ ...order, status: "CANCELLED", holdReason: "CHARGEBACK" })).toEqual([]);
    expect(keys({ ...order, status: "CANCELLED", refunds: [refund("r1", "SUCCEEDED", 30)] })).toEqual([]);
  });

  it("flags a failed refund until a newer one replaces it, and an unanswered one after ten minutes", () => {
    expect(keys({ ...order, refunds: [refund("r1", "FAILED", 30)] })).toEqual(["refund-r1"]);
    expect(keys({ ...order, refunds: [refund("r1", "FAILED", 30), refund("r2", "SUCCEEDED", 20)] })).toEqual([]);
    expect(keys({ ...order, refunds: [refund("r1", "UNKNOWN", 5)] })).toEqual([]);
    expect(keys({ ...order, refunds: [refund("r1", "UNKNOWN", 30)] })).toEqual(["refund-r1"]);
  });
});

describe("who did it, in words", () => {
  it("never shows a technical actor", () => {
    for (const actor of ["customer", "system", "provider", "reconciliation", "admin", "admin:12", "visitor", "script:herstel"]) {
      expect(auditActor(m, actor)).not.toBe(actor);
      expect(auditActor(m, actor)).not.toMatch(/admin:\d|^(customer|system|provider)$/);
    }
    expect(auditActor(m, "admin:12")).toBe("beheerder");
    expect(auditActor(m, "admin:dev")).toBe(m.audit.actorDev);
  });

  it("names the provider the context knows", () => {
    expect(auditActor(m, "provider")).toBe("Mollie of BigBuy");
    expect(auditActor(m, "provider", "BigBuy")).toBe("BigBuy");
    expect(auditActor(m, "system", "BigBuy")).toBe("de winkel (automatisch)");
    expect(orderEventProvider("PAID")).toBe("Mollie");
    expect(orderEventProvider("SHIPPED")).toBe("BigBuy");
    expect(orderEventProvider("DELIVERED")).toBe("BigBuy");
  });
});

describe("the outcome of a refund", () => {
  it("is never good news when Mollie refused or gave no answer", () => {
    expect(refundText("sent", m.actions)).toEqual({ tone: "good", text: m.actions.doneSent });
    expect(refundText("failed", m.actions)).toEqual({ tone: "danger", text: m.actions.refundRefused });
    expect(refundText("unknown", m.actions)).toEqual({ tone: "danger", text: m.actions.refundNoAnswer });
  });
});
