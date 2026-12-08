// POST /api/cron/catalog — one slice of the catalog refresh (D-31). Called by
// the scheduled task on Hostinger every few minutes, and locally by
// scripts/catalog-sync.mjs. Each call works for at most ~40 s, within the
// supplier's limits, and the next call continues where it stopped.
//
// A cron URL is an ordinary URL to the outside world: a bearer token in the
// header, compared in constant time; the work claims itself in the database
// (GET_LOCK), so two calls never run together (.claude/rules/beveiliging.md
// § Geplande taken). Without JOB_TOKEN the route does not exist (404).

import { getCatalog, getCatalogLastModified, getRefreshWindow } from "@/lib/catalog/provider";
import { runSyncSlice } from "@/lib/catalog/sync";
import { json, refuseJob } from "@/lib/http";
import { changedProductUrls, indexNowKey, submitToIndexNow, type IndexNowResult } from "@/lib/indexnow";
import { siteUrl } from "@/lib/seo";

/**
 * After a finished round: the product pages that changed in it, to IndexNow
 * (D-39). Only in production with a key; a failure is logged and never fails
 * the job — it only speeds up crawling.
 */
async function announceChanges(runId: number): Promise<IndexNowResult> {
  if (process.env.NODE_ENV !== "production" || !indexNowKey) return { status: "off" };
  try {
    const window = await getRefreshWindow(runId);
    if (!window) return { status: "nothing" };
    const [nl, en, lastModified] = await Promise.all([getCatalog("nl"), getCatalog("en"), getCatalogLastModified()]);
    const result = await submitToIndexNow(changedProductUrls({ nl, en }, lastModified, window, siteUrl), { key: indexNowKey, base: siteUrl });
    console.info("[cron/catalog] indexnow", JSON.stringify(result));
    return result;
  } catch (err) {
    console.error("[cron/catalog] indexnow", (err as { code?: unknown }).code ?? (err instanceof Error ? err.name : "unknown"));
    return { status: "failed", urls: 0, error: "internal" };
  }
}

export async function POST(request: Request): Promise<Response> {
  const refused = refuseJob(request);
  if (refused) return refused;

  try {
    const result = await runSyncSlice();
    const indexNow = result.status === "worked" && result.finished ? await announceChanges(result.runId) : undefined;
    return json(200, indexNow ? { ...result, indexNow } : result);
  } catch (err) {
    // The full error goes to the server log; the answer names only its kind
    // (no host, no SQL). The progress is in the database: the next call retries.
    console.error("[cron/catalog]", err);
    const code = (err as { code?: unknown }).code;
    return json(500, { status: "error", error: typeof code === "string" ? code : err instanceof Error ? err.name : "unknown" });
  }
}
