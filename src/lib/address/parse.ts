// The service's answer, checked at the edge (.claude/rules/beveiliging.md):
// an array of results; we keep a Dutch result's street and city and drop the
// rest (coordinates, municipality, province are not needed).

import type { AddressOutcome } from "./types";

type Parsed = Extract<AddressOutcome, { kind: "found" | "not-found" | "ambiguous" }>;

// The same limits as the customer's fields (src/lib/orders/customer.ts): what we fill in must pass parseCustomer.
const MAX_STREET = 200;
const MAX_CITY = 100;
const CONTROL = /[\u0000-\u001f\u007f]/;

function field(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const s = value.trim().replace(/\s+/g, " ");
  return s && s.length <= max && !CONTROL.test(s) ? s : null;
}

export function parseAddressResponse(body: unknown): Parsed {
  if (!Array.isArray(body)) return { kind: "not-found" };
  const places = new Map<string, { street: string; city: string }>();
  for (const row of body) {
    if (typeof row !== "object" || row === null) continue;
    const r = row as Record<string, unknown>;
    // One market (D-14): a Belgian address is not an address for us.
    if (r.country !== "nl") continue;
    const street = field(r.straat, MAX_STREET);
    const city = field(r.plaats, MAX_CITY);
    if (street && city) places.set(`${street}\u0000${city}`, { street, city });
  }
  if (places.size === 0) return { kind: "not-found" };
  if (places.size > 1) return { kind: "ambiguous" };
  const [only] = [...places.values()];
  return { kind: "found", street: only!.street, city: only!.city };
}
