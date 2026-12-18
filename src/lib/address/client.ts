// The client of gratis-postcodedata.nl (D-41). Server only: the browser never
// talks to the service (the visitor's address stays with us, and the CSP stays
// as it is). Fixed host; only a validated postcode and house number reach the
// path (no SSRF, .claude/rules/beveiliging.md).

import { parseAddressResponse } from "./parse";
import type { AddressOutcome } from "./types";

export const ADDRESS_HOST = "https://gratis-postcodedata.nl";
/** A hint while typing: the customer must be able to go on. No retry either — it would use up the 60 per minute that all customers share. */
export const ADDRESS_TIMEOUT_MS = 3500;

export type UpstreamResult =
  | Extract<AddressOutcome, { kind: "found" | "not-found" | "ambiguous" }>
  | { kind: "unavailable"; reason: "timeout" | "network" | "http" | "parse"; status?: number };

export type ClientDeps = {
  fetch?: typeof fetch;
  /** Only honoured outside production, and never from input: for a stub. */
  baseUrl?: string;
};

/** `postcode` and `houseNumber` come from normalizeAddressInput: "1012JS", "12". */
export async function fetchAddress(postcode: string, houseNumber: string, deps: ClientDeps = {}): Promise<UpstreamResult> {
  const base = deps.baseUrl && process.env.NODE_ENV !== "production" ? deps.baseUrl : ADDRESS_HOST;
  // Every segment goes through encodeURIComponent, whatever the caller passes. A redirect is an error (set below):
  // the host stays the fixed one.
  const url = `${base}/api/postcode/${encodeURIComponent(postcode)}/${encodeURIComponent(houseNumber)}`;
  let res: Response;
  try {
    res = await (deps.fetch ?? fetch)(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(ADDRESS_TIMEOUT_MS), cache: "no-store", redirect: "error" });
  } catch (err) {
    const timedOut = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return { kind: "unavailable", reason: timedOut ? "timeout" : "network" };
  }
  // Only 404 means "no such address" (measured only for 200; the others are assumptions until after launch, D-41).
  // A 400 means our own request was refused, which the validation before this should prevent: a fault, not an answer.
  if (res.status === 404) return { kind: "not-found" };
  if (!res.ok) return { kind: "unavailable", reason: "http", status: res.status };
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return { kind: "unavailable", reason: "parse" };
  }
  return parseAddressResponse(body);
}
