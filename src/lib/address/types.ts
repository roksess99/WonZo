// What an address lookup can come to (D-41). Pure types: no React, no I/O.

/** What the customer's form gets to know: street and city, nothing else of the service's answer. */
export type AddressOutcome =
  | { kind: "found"; street: string; city: string }
  | { kind: "not-found" }
  /** Several results with a different street or city: we do not guess. */
  | { kind: "ambiguous" }
  | { kind: "unavailable" }
  /** Our own limit, not the service's. */
  | { kind: "rate-limit" };

/** What the form shows: idle (nothing to say), loading, or an outcome. */
export type AddressStatus = "idle" | "loading" | AddressOutcome["kind"];
