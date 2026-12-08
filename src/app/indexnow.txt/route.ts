// GET /indexnow.txt — the IndexNow key, so a search engine can check that the
// URLs we send are ours (src/lib/indexnow.ts). Without a key: 404.

import { indexNowKey } from "@/lib/indexnow";

export function GET(): Response {
  if (!indexNowKey) return new Response("Not found", { status: 404 });
  return new Response(indexNowKey, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
