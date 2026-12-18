// The date of each legal page (WZ-6): the privacy statement changed on
// 2026-12-18, the terms and the withdrawal form did not, and the sitemap's
// lastmod must say so per page (a lastmod that is not right is ignored).

import { describe, expect, it } from "vitest";
import { LEGAL_UPDATED, PRIVACY_UPDATED } from "@/lib/i18n/legal";
import { sitemapEntries } from "@/lib/sitemap";

describe("dates of the legal pages", () => {
  it("keeps the old date for the terms and withdrawal, and a new one for privacy", () => {
    expect(LEGAL_UPDATED.toISOString()).toBe("2026-10-15T12:00:00.000Z");
    expect(PRIVACY_UPDATED.toISOString()).toBe("2026-12-18T12:00:00.000Z");
  });

  it("puts that per page in the sitemap, in both languages", () => {
    const entries = sitemapEntries(new URL("https://wonzo.nl"), {});
    const lastmod = (url: string) => entries.find((e) => e.url === url)?.lastModified;
    expect(lastmod("https://wonzo.nl/privacy")).toEqual(PRIVACY_UPDATED);
    expect(lastmod("https://wonzo.nl/en/privacy")).toEqual(PRIVACY_UPDATED);
    for (const url of ["https://wonzo.nl/algemene-voorwaarden", "https://wonzo.nl/en/terms", "https://wonzo.nl/herroepingsformulier"]) {
      const found = lastmod(url);
      // Whatever the English path is called, a legal page other than privacy keeps the old date.
      if (found) expect(found).toEqual(LEGAL_UPDATED);
    }
    expect(lastmod("https://wonzo.nl/algemene-voorwaarden")).toEqual(LEGAL_UPDATED);
    expect(lastmod("https://wonzo.nl/herroepingsformulier")).toEqual(LEGAL_UPDATED);
  });
});
