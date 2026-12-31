// Purchasing at the supplier, automatically (D-04): after the 30-minute
// window an order is FULFILLMENT_PENDING and its "supplier-order" effect is
// in the outbox. Here that becomes a purchase order (DRAFT), is checked at the
// supplier (price at most 10 % above the frozen one), recorded as SUBMITTING
// and committed, and only then sent — intent first (docs/PAYMENTS.md). No
// answer: UNKNOWN, and the supplier is asked by our own reference, never sent
// again blindly (docs/IDEMPOTENCY.md). A refusal (most likely too little
// balance): an alert at once, and again every 30 minutes for 24 hours with the
// same reference. Still refused after that: the owner chooses in the panel,
// try again or cancel and pay back (D-04, owner 2026-11-17).
// No answer (UNKNOWN) never leads to a refund: the order may be at BigBuy.
// A price more than 10 % higher stays the owner's choice.
// A hold (e.g. a chargeback) stops ordering until the owner resolves it; what
// may already be at the supplier (UNKNOWN) is still asked about. Server-side only.

import { randomUUID } from "node:crypto";
import { appendAudit } from "@/lib/admin/audit";
import type { SupplierOrdering, SupplierOrderRequest } from "@/lib/catalog/ordering";
import { fromDbTime, getPool, selectRows, toDbTime, withTransaction, type Connection, type Queryable } from "@/lib/db";
import { money, type Money } from "@/lib/money";
import { enqueue } from "./outbox";
import { canTransitionSupplierOrder, isSupplierOrderStatus, INTERRUPTED_AFTER_MS, priceAcceptable, RETRY_EVERY_MS, RETRY_FOR_MS, type SupplierActor, type SupplierOrderStatus } from "./supplier-states";
import { lockOrder, transitionOrder } from "./store";

export class SupplierTransitionError extends Error {}

export type SupplierOrderRow = {
  id: string;
  orderId: number;
  source: string;
  reference: string;
  status: SupplierOrderStatus;
  supplierOrderRef: string | null;
  expectedCost: Money;
  checkedProducts: Money | null;
  checkedTotal: Money | null;
  blockedReason: string | null;
  priceAccepted: Money | null;
  priceAcceptedBy: string | null;
  attempts: number;
  firstFailedAt: Date | null;
  lastError: string | null;
  nextAttemptAt: Date;
  gaveUpAt: Date | null;
  placedAt: Date | null;
  createdAt: Date;
};

const COLUMNS = `id, order_id, source, reference, status, supplier_order_ref, expected_cost_cents, checked_products_cents, checked_total_cents,
  blocked_reason, price_accepted_cents, price_accepted_by, attempts, first_failed_at, last_error, next_attempt_at, gave_up_at, placed_at, created_at`;
type Raw = Record<string, string | number | null>;
const cents = (x: string | number | null) => (x === null ? null : money(Number(x)));
const time = (x: string | number | null) => (x === null ? null : fromDbTime(String(x)));

function toRow(r: Raw): SupplierOrderRow {
  const status = String(r.status);
  if (!isSupplierOrderStatus(status)) throw new Error(`supplier order ${String(r.id)}: unknown status ${status}`);
  return {
    id: String(r.id),
    orderId: Number(r.order_id),
    source: String(r.source),
    reference: String(r.reference),
    status,
    supplierOrderRef: r.supplier_order_ref === null ? null : String(r.supplier_order_ref),
    expectedCost: money(Number(r.expected_cost_cents)),
    checkedProducts: cents(r.checked_products_cents),
    checkedTotal: cents(r.checked_total_cents),
    blockedReason: r.blocked_reason === null ? null : String(r.blocked_reason),
    priceAccepted: cents(r.price_accepted_cents),
    priceAcceptedBy: r.price_accepted_by === null ? null : String(r.price_accepted_by),
    attempts: Number(r.attempts),
    firstFailedAt: time(r.first_failed_at),
    lastError: r.last_error === null ? null : String(r.last_error),
    nextAttemptAt: fromDbTime(String(r.next_attempt_at)),
    gaveUpAt: time(r.gave_up_at),
    placedAt: time(r.placed_at),
    createdAt: fromDbTime(String(r.created_at)),
  };
}

export async function supplierOrdersOf(db: Queryable, orderId: number, forUpdate = false): Promise<SupplierOrderRow[]> {
  return (await selectRows<Raw>(db, `SELECT ${COLUMNS} FROM supplier_orders WHERE order_id = ? ORDER BY created_at, id${forUpdate ? " FOR UPDATE" : ""}`, [orderId])).map(toRow);
}

async function supplierOrderById(db: Queryable, id: string, forUpdate = false): Promise<SupplierOrderRow | null> {
  const [r] = await selectRows<Raw>(db, `SELECT ${COLUMNS} FROM supplier_orders WHERE id = ?${forUpdate ? " FOR UPDATE" : ""}`, [id]);
  return r ? toRow(r) : null;
}

/** Compare-and-set, with an event line, in the caller's transaction. Already there: a no-op. */
export async function transitionSupplierOrder(
  conn: Connection,
  t: { id: string; to: SupplierOrderStatus; actor: SupplierActor; reason?: string; now: Date; set?: Record<string, string | number | null> },
): Promise<boolean> {
  const current = await supplierOrderById(conn, t.id);
  if (!current) throw new SupplierTransitionError(`supplier order ${t.id} not found`);
  if (current.status === t.to) return false;
  if (!canTransitionSupplierOrder(current.status, t.to, t.actor)) throw new SupplierTransitionError(`${current.status} → ${t.to} by ${t.actor} is not a transition`);
  const set = Object.entries(t.set ?? {});
  const [result] = await conn.query(`UPDATE supplier_orders SET status = ?${set.map(([k]) => `, ${k} = ?`).join("")} WHERE id = ? AND status = ?`, [
    t.to,
    ...set.map(([, v]) => v),
    t.id,
    current.status,
  ]);
  if ((result as { affectedRows: number }).affectedRows !== 1) throw new SupplierTransitionError(`supplier order ${t.id} changed during ${current.status} → ${t.to}`);
  await conn.query("INSERT INTO supplier_order_events (supplier_order_id, from_status, to_status, actor, reason, at) VALUES (?, ?, ?, ?, ?, ?)", [
    t.id, current.status, t.to, t.actor, t.reason?.slice(0, 300) ?? null, toDbTime(t.now),
  ]);
  return true;
}

/** The own reference at the supplier: the order number the owner also sees ("WZ-2026-00001"). */
export function supplierReference(orderReference: string, source: string): string {
  return source === "bigbuy" ? orderReference : `${orderReference}-${source}`.slice(0, 40);
}

// ------------------------------------------------------------- drafts

/**
 * Turns the "supplier-order" effects in the outbox into purchase orders:
 * one per order and source, from the frozen lines. Safe to run twice (unique
 * per order and source). An order that is no longer FULFILLMENT_PENDING
 * (cancelled meanwhile) gets none.
 */
export async function createDrafts(now: Date, limit = 100): Promise<number> {
  const due = await selectRows<{ id: number | string; payload: unknown }>(
    getPool(),
    "SELECT id, payload FROM outbox WHERE kind = 'supplier-order' AND status = 'PENDING' AND next_attempt_at <= ? ORDER BY id LIMIT ?",
    [toDbTime(now), limit],
  );
  let created = 0;
  for (const item of due) {
    const payload = typeof item.payload === "string" ? (JSON.parse(item.payload) as unknown) : item.payload;
    const orderId = Number((payload as { orderId?: unknown } | null)?.orderId);
    created += await withTransaction(async (conn) => {
      let n = 0;
      const order = Number.isSafeInteger(orderId) ? await lockOrder(conn, orderId) : null;
      if (order?.status === "FULFILLMENT_PENDING") {
        const sources = await selectRows<{ source: string; cost: number | string }>(
          conn,
          "SELECT source, SUM(supplier_cost_cents * quantity) AS cost FROM order_lines WHERE order_id = ? GROUP BY source ORDER BY source",
          [orderId],
        );
        for (const s of sources) {
          const id = randomUUID();
          const [r] = await conn.query(
            `INSERT INTO supplier_orders (id, order_id, source, reference, status, expected_cost_cents, next_attempt_at, created_at)
             VALUES (?, ?, ?, ?, 'DRAFT', ?, ?, ?) ON DUPLICATE KEY UPDATE id = id`,
            [id, orderId, s.source, supplierReference(order.reference, s.source), Number(s.cost), toDbTime(now), toDbTime(now)],
          );
          if ((r as { affectedRows: number }).affectedRows === 1) {
            await conn.query("INSERT INTO supplier_order_events (supplier_order_id, from_status, to_status, actor, reason, at) VALUES (?, NULL, 'DRAFT', 'system', ?, ?)", [
              id, "bestelling vrijgegeven voor inkoop", toDbTime(now),
            ]);
            n++;
          }
        }
      }
      await conn.query("UPDATE outbox SET status = 'DONE', sent_at = ? WHERE id = ? AND status = 'PENDING'", [toDbTime(now), item.id]);
      return n;
    });
  }
  return created;
}

// ------------------------------------------------------------- placing

async function requestFor(db: Queryable, so: SupplierOrderRow): Promise<SupplierOrderRequest> {
  const [o] = await selectRows<Raw>(db, "SELECT locale, first_name, last_name, street, house_number, postcode, city, country, phone, email FROM orders WHERE id = ?", [so.orderId]);
  if (!o) throw new Error(`order ${so.orderId} not found`);
  const lines = await selectRows<{ sku: string; quantity: number | string }>(db, "SELECT sku, quantity FROM order_lines WHERE order_id = ? AND source = ? ORDER BY line_no", [so.orderId, so.source]);
  const s = (k: string) => String(o[k] ?? "");
  return {
    reference: so.reference,
    lines: lines.map((l) => ({ sku: l.sku, quantity: Number(l.quantity) })),
    address: { firstName: s("first_name"), lastName: s("last_name"), street: s("street"), houseNumber: s("house_number"), postcode: s("postcode"), city: s("city"), country: s("country"), phone: s("phone"), email: s("email") },
    language: o.locale === "en" ? "en" : "nl",
  };
}

/** Every purchase order of the order is at the supplier: the order is PURCHASED. */
async function markOrderPurchasedIfDone(conn: Connection, orderId: number, now: Date): Promise<void> {
  const order = await lockOrder(conn, orderId);
  const all = await supplierOrdersOf(conn, orderId);
  if (order?.status === "FULFILLMENT_PENDING" && all.length > 0 && all.every((s) => s.status === "PLACED")) {
    await transitionOrder(conn, { orderId, to: "PURCHASED", actor: "system", reason: "ingekocht bij de leverancier", now });
  }
}

/**
 * A try that did not work. The first one alerts the owner at once, so the
 * balance can be topped up (D-04). After 24 hours of trying the code stops and
 * the owner chooses in the panel: cancel and pay back the whole amount, or
 * try again (owner 2026-11-17: a refund needs the owner's approval, never by
 * itself). Caller holds the order lock.
 */
async function recordFailure(conn: Connection, so: SupplierOrderRow, error: string, now: Date): Promise<void> {
  const first = so.firstFailedAt ?? now;
  const gaveUp = now.getTime() - first.getTime() >= RETRY_FOR_MS;
  await conn.query("UPDATE supplier_orders SET first_failed_at = ?, last_error = ?, next_attempt_at = ?, gave_up_at = ? WHERE id = ?", [
    toDbTime(first), error.slice(0, 300), toDbTime(new Date(now.getTime() + RETRY_EVERY_MS)), gaveUp ? toDbTime(now) : null, so.id,
  ]);
  // Told once (the key), also when BigBuy was silent before it refused.
  await enqueue(conn, "admin-alert", `supplier:${so.id}:failed`, { orderId: so.orderId, supplierOrderId: so.id, error: error.slice(0, 200) }, now);
  if (gaveUp) await enqueue(conn, "admin-alert", `supplier:${so.id}:gave-up`, { orderId: so.orderId, supplierOrderId: so.id }, now);
}

/**
 * Whether the order was cancelled because BigBuy would not take it for 24
 * hours (D-04): cancelled while waiting to be purchased, with a purchase order
 * the shop gave up on. The owner approves that cancel in the panel (2026-11-17;
 * before that the system did it, and those orders count too). The customer's
 * mail then says we could not deliver, not a plain "cancelled".
 */
export async function cancelledAsUndeliverable(db: Queryable, orderId: number): Promise<boolean> {
  const [row] = await selectRows<{ n: number | string }>(
    db,
    `SELECT COUNT(*) AS n FROM order_events e
      WHERE e.order_id = ? AND e.to_status = 'CANCELLED' AND e.from_status = 'FULFILLMENT_PENDING'
        AND EXISTS (SELECT 1 FROM supplier_orders s WHERE s.order_id = e.order_id AND s.gave_up_at IS NOT NULL)`,
    [orderId],
  );
  return Number(row?.n) > 0;
}

/**
 * No answer before anything was sent (the check, or the question about an
 * earlier try): asked again in 5 minutes. It counts as not working, so the
 * overview shows it and the 24 hours of D-04 run; the owner gets a mail after
 * an hour, not for a hiccup.
 */
async function recordSilence(so: SupplierOrderRow, now: Date): Promise<PurchaseOutcome> {
  await withTransaction(async (conn) => {
    await lockOrder(conn, so.orderId);
    const first = so.firstFailedAt ?? now;
    const silent = now.getTime() - first.getTime();
    const gaveUp = silent >= RETRY_FOR_MS;
    await conn.query("UPDATE supplier_orders SET first_failed_at = ?, last_error = ?, next_attempt_at = ?, gave_up_at = ? WHERE id = ? AND status IN ('DRAFT', 'REJECTED')", [
      toDbTime(first), "BigBuy geeft geen antwoord", toDbTime(new Date(now.getTime() + 5 * 60_000)), gaveUp ? toDbTime(now) : null, so.id,
    ]);
    if (silent >= 60 * 60_000) await enqueue(conn, "admin-alert", `supplier:${so.id}:silent`, { orderId: so.orderId, supplierOrderId: so.id }, now);
    if (gaveUp) await enqueue(conn, "admin-alert", `supplier:${so.id}:gave-up`, { orderId: so.orderId, supplierOrderId: so.id }, now);
  });
  return "waiting";
}

/**
 * The supplier says it has this order, while ours is no longer SUBMITTING by
 * the try that asked. Still open here (UNKNOWN, REJECTED): PLACED, with its
 * number. Anything else (cancelled and paid back meanwhile, or placed under
 * another number) cannot be undone by the code: the number is written down and
 * the owner is told, so nothing is delivered or paid twice unnoticed. Caller
 * holds the order lock.
 */
async function recordConfirmed(conn: Connection, so: SupplierOrderRow, ref: string, reason: string, now: Date): Promise<void> {
  const current = await supplierOrderById(conn, so.id, true);
  if (!current) throw new SupplierTransitionError(`supplier order ${so.id} not found`);
  const number = ref.slice(0, 40);
  if (current.supplierOrderRef === number) return;
  if (current.status === "UNKNOWN" || current.status === "REJECTED") {
    await transitionSupplierOrder(conn, { id: so.id, to: "PLACED", actor: "reconciliation", reason, now, set: { supplier_order_ref: number, placed_at: toDbTime(now), last_error: null, gave_up_at: null } });
    await markOrderPurchasedIfDone(conn, so.orderId, now);
    return;
  }
  await conn.query("INSERT INTO supplier_order_events (supplier_order_id, from_status, to_status, actor, reason, at) VALUES (?, ?, ?, 'reconciliation', ?, ?)", [
    so.id, current.status, current.status, `${reason}: ook bestelnummer ${number} bij de leverancier`.slice(0, 300), toDbTime(now),
  ]);
  await enqueue(conn, "admin-alert", `supplier:${so.id}:extra:${number}`, { orderId: so.orderId, supplierOrderId: so.id, error: number }, now);
}

export type PurchaseOutcome = "placed" | "unknown" | "refused" | "blocked" | "waiting" | "skipped";

/**
 * One try for a DRAFT or REJECTED purchase order: check, record the intent,
 * send. `clock` is the time right now, not the start of the round: a round
 * with a slow supplier takes minutes, and settleInterrupted counts from the
 * moment of sending.
 */
async function attempt(ordering: SupplierOrdering, so: SupplierOrderRow, now: Date, clock: () => Date): Promise<PurchaseOutcome> {
  // Tried before: BigBuy may know our reference after all (it was still working on it when we asked). Then it is
  // placed, not sent again. Before the check: that very order may have used up the balance or the last piece.
  if (so.status === "REJECTED") {
    const earlier = await ordering.lookup(so.reference);
    if (earlier.kind === "unknown") return recordSilence(so, now);
    if (earlier.kind === "found") {
      await withTransaction(async (conn) => {
        await lockOrder(conn, so.orderId);
        await recordConfirmed(conn, so, earlier.supplierOrderRef, "gevonden op de eigen referentie", clock());
      });
      return "placed";
    }
  }

  const request = await requestFor(getPool(), so);
  const check = await ordering.check(request);
  if (check.kind === "unknown") return recordSilence(so, now);
  if (check.kind === "refused") {
    await withTransaction(async (conn) => {
      // The order's row first, then the purchase order: the same order as everywhere else.
      await lockOrder(conn, so.orderId);
      await recordFailure(conn, so, `controle geweigerd (HTTP ${check.status}) ${check.message}`.trim(), now);
    });
    return "refused";
  }
  const accepted = so.priceAccepted !== null && check.products.amount <= so.priceAccepted.amount;
  if (!priceAcceptable(so.expectedCost.amount, check.products.amount) && !accepted) {
    await withTransaction(async (conn) => {
      await conn.query("UPDATE supplier_orders SET blocked_reason = 'PRICE_INCREASE', checked_products_cents = ?, checked_total_cents = ? WHERE id = ?", [check.products.amount, check.total.amount, so.id]);
      await enqueue(conn, "admin-alert", `supplier:${so.id}:price:${check.products.amount}`, { orderId: so.orderId, supplierOrderId: so.id, expectedCents: so.expectedCost.amount, checkedCents: check.products.amount }, now);
    });
    return "blocked";
  }

  // The intent, committed before the call; under the order's lock, so a cancel by the admin and this never cross.
  const go = await withTransaction(async (conn) => {
    const order = await lockOrder(conn, so.orderId);
    // A hold set since the round started (a chargeback comes in at any moment) stops it here: nothing is sent.
    if (order?.status !== "FULFILLMENT_PENDING" || order.holdReason !== null) return false;
    return transitionSupplierOrder(conn, {
      id: so.id, to: "SUBMITTING", actor: "system", reason: so.status === "REJECTED" ? "opnieuw geprobeerd (D-04)" : undefined, now: clock(),
      set: { attempts: so.attempts + 1, checked_products_cents: check.products.amount, checked_total_cents: check.total.amount },
    });
  });
  if (!go) return "skipped";

  const placed = await ordering.place(request);
  await withTransaction(async (conn) => {
    // Always the order's row first, then the purchase order: the same order as a cancel, so the two never deadlock.
    await lockOrder(conn, so.orderId);
    // Answered so late that another run already settled it (settleInterrupted): "placed" is still the truth and
    // its number must not be lost, or it would be ordered again. Any other late answer adds nothing.
    const current = await supplierOrderById(conn, so.id, true);
    if (current?.status !== "SUBMITTING" || current.attempts !== so.attempts + 1) {
      if (placed.kind === "placed") await recordConfirmed(conn, so, placed.supplierOrderRef, "antwoord van de leverancier kwam laat", clock());
      return;
    }
    if (placed.kind === "placed") {
      await transitionSupplierOrder(conn, { id: so.id, to: "PLACED", actor: "system", now, set: { supplier_order_ref: placed.supplierOrderRef.slice(0, 40), placed_at: toDbTime(now), last_error: null, gave_up_at: null } });
      await markOrderPurchasedIfDone(conn, so.orderId, now);
    } else if (placed.kind === "refused") {
      const reason = `geweigerd (HTTP ${placed.status}) ${placed.message}`.trim();
      await transitionSupplierOrder(conn, { id: so.id, to: "REJECTED", actor: "system", reason, now });
      await recordFailure(conn, so, reason, now);
    } else {
      await transitionSupplierOrder(conn, { id: so.id, to: "UNKNOWN", actor: "system", reason: "geen uitsluitsel van de leverancier", now: clock(), set: { next_attempt_at: toDbTime(new Date(clock().getTime() + 2 * 60_000)) } });
    }
  });
  return placed.kind;
}

/** UNKNOWN: ask the supplier by our reference. Found: PLACED. Absent (a 404, proof): REJECTED, and tried again. */
async function settleUnknown(ordering: SupplierOrdering, so: SupplierOrderRow, now: Date): Promise<PurchaseOutcome> {
  const found = await ordering.lookup(so.reference);
  if (found.kind === "unknown") {
    await withTransaction(async (conn) => {
      await conn.query("UPDATE supplier_orders SET next_attempt_at = ? WHERE id = ?", [toDbTime(new Date(now.getTime() + 5 * 60_000)), so.id]);
      // Still unknown after an hour: a person should look (docs/BEHEER.md: "status opvragen", never "order again").
      const [since] = await selectRows<{ at: string | null }>(conn, "SELECT MAX(at) AS at FROM supplier_order_events WHERE supplier_order_id = ? AND to_status = 'UNKNOWN'", [so.id]);
      if (since?.at && now.getTime() - fromDbTime(since.at).getTime() > 60 * 60_000) await enqueue(conn, "admin-alert", `supplier:${so.id}:unknown`, { orderId: so.orderId, supplierOrderId: so.id }, now);
    });
    return "unknown";
  }
  await withTransaction(async (conn) => {
    await lockOrder(conn, so.orderId);
    if (found.kind === "found") {
      await recordConfirmed(conn, so, found.supplierOrderRef, "gevonden op de eigen referentie", now);
    } else {
      await transitionSupplierOrder(conn, { id: so.id, to: "REJECTED", actor: "reconciliation", reason: "niet aangekomen bij de leverancier (404 op de eigen referentie)", now, set: { next_attempt_at: toDbTime(now) } });
    }
  });
  return found.kind === "found" ? "placed" : "refused";
}

/**
 * The admin asks now instead of waiting for the next round (docs/BEHEER.md §
 * De bestelling zelf: "status opvragen", never "order again"). Only for a
 * purchase order that is UNKNOWN; the same lookup by our reference.
 */
export async function lookupPurchaseNow(ordering: SupplierOrdering, supplierOrderId: string, now: Date): Promise<PurchaseOutcome | "changed"> {
  const so = await supplierOrderById(getPool(), supplierOrderId);
  if (!so || so.status !== "UNKNOWN") return "changed";
  return settleUnknown(ordering, so, now);
}

/**
 * A purchase order that is still SUBMITTING long after its call must have
 * ended: the process stopped halfway (a deploy, a crash), so nobody wrote down
 * the answer. It may be at the supplier, so it becomes UNKNOWN — asked about by
 * our reference and shown in the panel — and is never sent again blindly.
 */
export async function settleInterrupted(now: Date): Promise<number> {
  const cutoff = toDbTime(new Date(now.getTime() - INTERRUPTED_AFTER_MS));
  const stuck = await selectRows<{ id: string; order_id: number | string }>(
    getPool(),
    `SELECT s.id, s.order_id FROM supplier_orders s
      WHERE s.status = 'SUBMITTING'
        AND NOT EXISTS (SELECT 1 FROM supplier_order_events e WHERE e.supplier_order_id = s.id AND e.to_status = 'SUBMITTING' AND e.at > ?)
      ORDER BY s.created_at, s.id LIMIT 100`,
    [cutoff],
  );
  let settled = 0;
  for (const s of stuck) {
    settled += await withTransaction(async (conn) => {
      await lockOrder(conn, Number(s.order_id));
      // The answer may have come in after all, or another run was first.
      if ((await supplierOrderById(conn, s.id, true))?.status !== "SUBMITTING") return 0;
      await transitionSupplierOrder(conn, { id: s.id, to: "UNKNOWN", actor: "system", reason: "onderbroken tijdens het versturen: geen antwoord vastgelegd", now, set: { next_attempt_at: toDbTime(now) } });
      return 1;
    });
  }
  return settled;
}

/**
 * The purchasing round of the orders job: drafts from the outbox, then every
 * purchase order that is due. What an interrupted run left behind is settled
 * first. Without ordering (SUPPLIER_ORDERING off) only the drafts: the panel
 * shows them as waiting. A held order is left out, so it goes on by itself once the hold is released — except UNKNOWN, which only
 * asks and never orders.
 */
export async function runPurchasing(ordering: SupplierOrdering | null, now: Date = new Date(), limit = 50): Promise<{ drafts: number; outcomes: PurchaseOutcome[] }> {
  const started = Date.now();
  const drafts = await createDrafts(now);
  await settleInterrupted(now);
  if (!ordering) return { drafts, outcomes: [] };
  const due = (
    await selectRows<Raw>(
      getPool(),
      `SELECT ${COLUMNS} FROM supplier_orders
        WHERE next_attempt_at <= ? AND source = ? AND blocked_reason IS NULL AND gave_up_at IS NULL AND status IN ('DRAFT', 'REJECTED', 'UNKNOWN')
          AND (status = 'UNKNOWN' OR NOT EXISTS (SELECT 1 FROM orders o WHERE o.id = supplier_orders.order_id AND o.hold_reason IS NOT NULL))
        ORDER BY next_attempt_at, id LIMIT ?`,
      [toDbTime(now), ordering.source, limit],
    )
  ).map(toRow);
  const outcomes: PurchaseOutcome[] = [];
  const clock = () => new Date(now.getTime() + Math.max(0, Date.now() - started));
  for (const so of due) outcomes.push(so.status === "UNKNOWN" ? await settleUnknown(ordering, so, now) : await attempt(ordering, so, now, clock));
  return { drafts, outcomes };
}

// ------------------------------------------------------- the owner's choices

/** A price more than 10 % higher (D-04): the owner lets it be ordered anyway, up to the price that was checked. */
export async function acceptPrice(conn: Connection, input: { supplierOrderId: string; expectedCheckedCents: number; actor: string; reason: string; now: Date }): Promise<"ok" | "changed"> {
  const so = await supplierOrderById(conn, input.supplierOrderId, true);
  if (!so || so.blockedReason !== "PRICE_INCREASE" || so.checkedProducts?.amount !== input.expectedCheckedCents) return "changed";
  await conn.query("UPDATE supplier_orders SET blocked_reason = NULL, price_accepted_cents = ?, price_accepted_by = ?, next_attempt_at = ? WHERE id = ?", [
    so.checkedProducts.amount, input.actor.slice(0, 60), toDbTime(input.now), so.id,
  ]);
  await appendAudit(conn, { actor: input.actor, action: "purchase.price-accepted", objectType: "order", objectId: so.orderId, before: { expectedCents: so.expectedCost.amount }, after: { acceptedCents: so.checkedProducts.amount }, reason: input.reason }, input.now);
  return "ok";
}

/** After 24 hours of refusals (D-04): the owner chooses to try again — once more for 24 hours. */
export async function retryPurchase(conn: Connection, input: { supplierOrderId: string; actor: string; reason: string; now: Date }): Promise<"ok" | "changed"> {
  const so = await supplierOrderById(conn, input.supplierOrderId, true);
  if (!so || !so.gaveUpAt || (so.status !== "REJECTED" && so.status !== "DRAFT")) return "changed";
  await conn.query("UPDATE supplier_orders SET gave_up_at = NULL, first_failed_at = NULL, next_attempt_at = ? WHERE id = ?", [toDbTime(input.now), so.id]);
  await appendAudit(conn, { actor: input.actor, action: "purchase.retry", objectType: "order", objectId: so.orderId, before: { lastError: so.lastError }, reason: input.reason }, input.now);
  return "ok";
}

/** Cancelling the order: purchase orders that never reached the supplier are cancelled with it. Caller holds the order lock. */
export async function cancelOpenPurchases(conn: Connection, orderId: number, reason: string, now: Date, actor: SupplierActor = "admin"): Promise<void> {
  for (const so of await supplierOrdersOf(conn, orderId, true)) {
    if (so.status === "DRAFT" || so.status === "REJECTED") await transitionSupplierOrder(conn, { id: so.id, to: "CANCELLED", actor, reason, now });
  }
}
