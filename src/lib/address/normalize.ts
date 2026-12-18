// One way to write an address for the lookup, built on the form's own
// definitions (src/lib/orders/customer.ts), so what the form accepts is what
// we look up, and nothing else can reach the service's URL.

import { HOUSE_NUMBER, POSTCODE } from "@/lib/orders/customer";

export type AddressInput = { postcode: string; houseNumber: string; key: string };

/**
 * "1012 js" + "12 a" → { postcode: "1012JS", houseNumber: "12", key: "1012JS|12" },
 * or null when the form would refuse either. The key is also the cache key:
 * an address, nothing that points to a customer.
 */
export function normalizeAddressInput(postcodeRaw: unknown, houseNumberRaw: unknown): AddressInput | null {
  if (typeof postcodeRaw !== "string" || typeof houseNumberRaw !== "string") return null;
  const pc = POSTCODE.exec(postcodeRaw.trim().replace(/\s+/g, " "));
  const house = houseNumberRaw.trim().replace(/\s+/g, " ");
  if (!pc || !HOUSE_NUMBER.test(house)) return null;
  const postcode = `${pc[1]}${pc[2]!.toUpperCase()}`;
  // Only the digits: an addition ("12a", "12-3") does not change street or city, so it neither goes to the
  // service nor makes a new request. The form already guaranteed the digits come first.
  const houseNumber = /^\d{1,5}/.exec(house)![0];
  return { postcode, houseNumber, key: `${postcode}|${houseNumber}` };
}
