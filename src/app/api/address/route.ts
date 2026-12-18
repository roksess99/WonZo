// POST /api/address — street and city for a postcode and house number (D-41,
// WZ-6). The browser asks us, we ask gratis-postcodedata.nl: the visitor's
// address and any customer data stay with us, and only postcode and house
// number go out. A hint, never a gate: every answer other than "found" lets
// the customer fill in by hand. POST so that the address is not in a URL (and
// so not in a log); our own Origin only; a limit per visitor and for the
// whole shop, which together make 60 per minute at the service.

import { normalizeAddressInput } from "@/lib/address/normalize";
import { lookupAddress } from "@/lib/address/service";
import { hasDatabase } from "@/lib/db";
import { allowHit } from "@/lib/db/rate-limit";
import { fromOwnSite, json, readJson, visitorKey } from "@/lib/http";
import { siteUrl } from "@/lib/seo";

/** Two short strings. */
const MAX_BODY_BYTES = 512;
/**
 * Per visitor: 30 per 10 minutes. For the shop: 20 per 30 s (review WZ-6, D-41). allowHit counts in fixed windows,
 * so any 60 s can touch three windows (a tail, a full window and a head): with 20 per 30 s that is at most 60, the
 * limit of the service. 50 per minute could become 100 across a window edge, and 25 per 30 s still 75.
 */
const VISITOR = { max: 30, windowMs: 10 * 60_000 };
const SHOP = { bucket: "address:global", max: 20, windowMs: 30_000 };

export async function POST(request: Request): Promise<Response> {
  if (!fromOwnSite(request, siteUrl)) return json(403, { error: "origin" });
  // Without a database there is no limit to count in, and without a limit no call to the service.
  if (!hasDatabase) return json(503, { kind: "unavailable" });
  const read = await readJson(request, MAX_BODY_BYTES);
  if (!read.ok) return read.response;
  const body = typeof read.body === "object" && read.body !== null && !Array.isArray(read.body) ? (read.body as Record<string, unknown>) : {};
  const input = normalizeAddressInput(body.postcode, body.houseNumber);
  if (!input) return json(400, { error: "invalid" });

  let result;
  try {
    if (!(await allowHit(`address:visitor:${visitorKey(request)}`, VISITOR.max, VISITOR.windowMs))) return json(429, { kind: "rate-limit" });
    result = await lookupAddress(input, { allowUpstream: () => allowHit(SHOP.bucket, SHOP.max, SHOP.windowMs) });
  } catch (err) {
    // A database that fails is no reason for an error page: the customer fills in by hand. Only the class of the
    // error is logged: its message may carry what was asked.
    console.warn("[address] limit or database failed", { error: err instanceof Error ? err.name : "unknown" });
    return json(503, { kind: "unavailable" });
  }
  switch (result.kind) {
    case "found":
    case "not-found":
    case "ambiguous":
      return json(200, result);
    case "rate-limit":
      return json(429, result);
    case "unavailable":
      return json(503, result);
  }
}
