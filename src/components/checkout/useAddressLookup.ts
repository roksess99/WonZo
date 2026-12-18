"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { normalizeAddressInput, type AddressInput } from "@/lib/address/normalize";
import { CLIENT_TIMEOUT_MS, fillFromFound, LOOKUP_DEBOUNCE_MS, outcomeFromApi, shouldLookup, statusAfter, type Filled, type SessionEntry } from "@/lib/address/state";
import type { AddressOutcome, AddressStatus } from "@/lib/address/types";
import type { CustomerValues } from "./CustomerFields";

type Patch = Partial<Pick<CustomerValues, "street" | "city">>;

/**
 * Fills in street and city once postcode and house number are valid (D-41,
 * WZ-6). The rules are in src/lib/address/state.ts; this only wires them to a
 * timer and a request to our own route. It never blocks: whatever happens,
 * the fields stay editable and the form submits as before.
 */
export function useAddressLookup(values: CustomerValues, fill: (patch: Patch) => void): { status: AddressStatus; lookupNow: () => void } {
  const key = normalizeAddressInput(values.postcode, values.houseNumber)?.key ?? null;
  const [shown, setShown] = useState<{ key: string | null; status: AddressStatus }>({ key: null, status: "idle" });
  // The latest values, read when a request comes back (an effect keeps them current, not the render).
  const latest = useRef({ values, fill });
  useEffect(() => {
    latest.current = { values, fill };
  });
  // Per session: what each asked address came to, so an answer is never asked twice (AC1) and can be re-applied
  // on a return. A failure rests 45 s per key (src/lib/address/state.ts) and may then be tried again.
  const session = useRef(new Map<string, SessionEntry>());
  const filled = useRef<Filled>({ street: null, city: null });
  const shownKey = useRef<string | null>(null);
  const inflight = useRef<{ key: string; controller: AbortController } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const apply = useCallback((forKey: string, outcome: AddressOutcome) => {
    let patch: Patch = {};
    if (outcome.kind === "found") {
      const { values: v } = latest.current;
      const result = fillFromFound({ street: v.street, city: v.city }, filled.current, outcome);
      filled.current = result.lastFilled;
      patch = result.patch;
      if (Object.keys(patch).length > 0) latest.current.fill(patch);
    }
    shownKey.current = forKey;
    setShown({ key: forKey, status: statusAfter(outcome, patch) });
  }, []);

  const run = useCallback(
    async (address: AddressInput) => {
      const known = session.current.get(address.key);
      if (known && !shouldLookup(address.key, session.current, Date.now())) {
        // Already on screen: do not apply again (a second pass would find nothing to fill and clear the message).
        if (shownKey.current !== address.key) apply(address.key, known.outcome);
        return;
      }
      if (inflight.current?.key === address.key) return;
      inflight.current?.controller.abort();
      const controller = new AbortController();
      inflight.current = { key: address.key, controller };
      shownKey.current = address.key;
      setShown({ key: address.key, status: "loading" });
      let outcome: AddressOutcome;
      try {
        const res = await fetch("/api/address", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ postcode: address.postcode, houseNumber: address.houseNumber }),
          // A change of address aborts through `controller` (silent); the timeout ends in "unavailable".
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(CLIENT_TIMEOUT_MS)]),
        });
        outcome = outcomeFromApi(res.status, await res.json().catch(() => null));
      } catch {
        if (controller.signal.aborted) return;
        outcome = { kind: "unavailable" };
      }
      if (controller.signal.aborted) return;
      inflight.current = null;
      session.current.set(address.key, { outcome, at: Date.now() });
      apply(address.key, outcome);
    },
    [apply],
  );

  const current = useCallback((): AddressInput | null => normalizeAddressInput(latest.current.values.postcode, latest.current.values.houseNumber), []);

  useEffect(() => {
    clearTimeout(timer.current);
    if (inflight.current && inflight.current.key !== key) {
      inflight.current.controller.abort();
      inflight.current = null;
    }
    if (shownKey.current !== key) shownKey.current = null;
    const address = current();
    if (!key || !address) return;
    // Known, and not due for another try: show what it came to now, without the debounce.
    if (session.current.has(key) && !shouldLookup(key, session.current, Date.now())) {
      void run(address);
      return;
    }
    timer.current = setTimeout(() => void run(address), LOOKUP_DEBOUNCE_MS);
    return () => clearTimeout(timer.current);
  }, [key, current, run]);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      inflight.current?.controller.abort();
    },
    [],
  );

  /** Blur of the house number: ask now, without waiting for the silence. */
  const lookupNow = useCallback(() => {
    const address = current();
    if (!address) return;
    clearTimeout(timer.current);
    void run(address);
  }, [current, run]);

  // A status belongs to the address it was asked for: after a change it says nothing until the new one is known.
  return { status: shown.key === key ? shown.status : "idle", lookupNow };
}
