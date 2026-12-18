// A stand-in for gratis-postcodedata.nl (D-41): canned answers per path, and a
// hard failure for any other host. No unit test may reach the real service
// (docs/TESTEN.md: no real supplier in unit tests); this is the check for that.

export const REAL_HOST = "gratis-postcodedata.nl";

export type Canned = { status: number; body?: unknown; raw?: string } | "timeout" | "network";

export function stubFetch(canned: Record<string, Canned>, allowedHosts: string[] = [REAL_HOST]) {
  const calls: { url: string; init: RequestInit | undefined }[] = [];
  const fn = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    const parsed = new URL(url);
    // Every other host fails the test, so nothing slips out to the network.
    if (!allowedHosts.includes(parsed.host)) throw new Error(`Test tried to reach a real host: ${parsed.host}`);
    calls.push({ url, init });
    const answer = canned[parsed.pathname];
    if (!answer) return new Response("not canned", { status: 404 });
    if (answer === "timeout") throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
    if (answer === "network") throw new TypeError("fetch failed");
    return new Response(answer.raw ?? JSON.stringify(answer.body ?? []), { status: answer.status, headers: { "content-type": "application/json" } });
  };
  return { fn: fn as typeof fetch, calls };
}

/** What the service answered on 2026-12-18 for 1012 JS 1 (GEMETEN). */
export const DAM_ROW = {
  country: "nl",
  postcode: "1012 JS",
  huisnummer: 1,
  huisletter: "",
  huisnummertoevoeging: "",
  straat: "Dam",
  plaats: "Amsterdam",
  gemeente: "Amsterdam",
  provincie: "Noord-Holland",
  lat: 52.37329259,
  lon: 4.8937175,
};
