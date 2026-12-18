// The lookup with its cache (D-41). Server only. The cache holds an address
// and what stands there (street, city), never anything that points to a
// customer. An outage is not remembered: the next customer tries again.

import { LruCache } from "./cache";
import { fetchAddress, type ClientDeps } from "./client";
import type { AddressInput } from "./normalize";
import type { AddressOutcome } from "./types";

type Answer = Extract<AddressOutcome, { kind: "found" | "not-found" | "ambiguous" }>;

/** In the memory of this process: reproducible, so not business state (.claude/rules/database.md). */
export const addressCache = new LruCache<Answer>();

export type LookupDeps = ClientDeps & {
  /** Asked only when the service has to be called; false: over the shop-wide limit. */
  allowUpstream: () => Promise<boolean>;
};

export async function lookupAddress(input: AddressInput, deps: LookupDeps): Promise<AddressOutcome> {
  const cached = addressCache.get(input.key);
  if (cached) return cached;
  if (!(await deps.allowUpstream())) return { kind: "rate-limit" };
  const result = await fetchAddress(input.postcode, input.houseNumber, deps);
  if (result.kind === "unavailable") {
    // A class and a status; never the postcode or house number (.claude/rules/beveiliging.md § Persoonsgegevens en logging).
    console.warn("[address] service unavailable", { reason: result.reason, ...(result.status ? { status: result.status } : {}) });
    return { kind: "unavailable" };
  }
  addressCache.set(input.key, result);
  return result;
}
