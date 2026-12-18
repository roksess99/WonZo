// What the checkout form does with an address lookup, as pure rules (D-41,
// WZ-6): when to ask, what may be overwritten, what to say. The hook in the
// component only wires these to timers and fetch, so the behaviour is tested
// without a DOM.

import type { AddressOutcome, AddressStatus } from "./types";

/** Silence after the last keystroke before we ask (AC1). The blur of the house number asks at once. */
export const LOOKUP_DEBOUNCE_MS = 600;

/** The browser's own limit on one request; our server's is 3.5 s, so this only catches a hung connection. */
export const CLIENT_TIMEOUT_MS = 6000;
/** After an outage or our own limit, an address rests this long before it may be asked again. */
export const RETRY_COOLDOWN_MS = 45_000;

export type SessionEntry = { outcome: AddressOutcome; at: number };

/**
 * Ask for a valid address once per session: an answer (found, not found,
 * ambiguous) stays for the whole session. A failure (unavailable, rate limit)
 * rests for RETRY_COOLDOWN_MS per key and then may be tried again. `now` is a
 * parameter so a test needs no waiting.
 */
export function shouldLookup(key: string | null, session: ReadonlyMap<string, SessionEntry>, now: number): boolean {
  if (key === null) return false;
  const entry = session.get(key);
  if (!entry) return true;
  const failed = entry.outcome.kind === "unavailable" || entry.outcome.kind === "rate-limit";
  return failed && now - entry.at >= RETRY_COOLDOWN_MS;
}

/** The values we put in a field ourselves, so that we may replace them (and only them). */
export type Filled = { street: string | null; city: string | null };
type Fields = { street: string; city: string };

/**
 * AC4: a field is filled when it is empty, or still holds exactly what we
 * filled in before. What the customer typed is never overwritten.
 */
export function fillFromFound(current: Fields, lastFilled: Filled, found: Fields): { patch: Partial<Fields>; lastFilled: Filled } {
  const patch: Partial<Fields> = {};
  const next: Filled = { ...lastFilled };
  for (const field of ["street", "city"] as const) {
    const now = current[field];
    const ours = now.trim() === "" || now === lastFilled[field];
    if (ours && now !== found[field]) {
      patch[field] = found[field];
      next[field] = found[field];
    }
  }
  return { patch, lastFilled: next };
}

/** "Found" is only worth saying when we filled something in. */
export function statusAfter(outcome: AddressOutcome, patch: Partial<Fields>): AddressStatus {
  if (outcome.kind === "found") return Object.keys(patch).length > 0 ? "found" : "idle";
  return outcome.kind;
}

export type NoteKey = "loading" | "found" | "notFound" | "ambiguous" | "unavailable";

/** Which text to show. Our own limit reads like an outage: the customer's way on is the same. */
export function noteKey(status: AddressStatus): NoteKey | null {
  switch (status) {
    case "idle":
      return null;
    case "loading":
      return "loading";
    case "found":
      return "found";
    case "not-found":
      return "notFound";
    case "ambiguous":
      return "ambiguous";
    case "unavailable":
    case "rate-limit":
      return "unavailable";
  }
}

/** Our own route's answer, read defensively: anything unexpected is "unavailable", never an error for the customer. */
export function outcomeFromApi(status: number, body: unknown): AddressOutcome {
  if (status === 429) return { kind: "rate-limit" };
  const b = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  if (b.kind === "found" && typeof b.street === "string" && typeof b.city === "string") return { kind: "found", street: b.street, city: b.city };
  if (b.kind === "not-found") return { kind: "not-found" };
  if (b.kind === "ambiguous") return { kind: "ambiguous" };
  if (b.kind === "rate-limit") return { kind: "rate-limit" };
  return { kind: "unavailable" };
}
