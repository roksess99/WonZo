import { describe, expect, it } from "vitest";
import { assortment } from "@/lib/catalog/assortment";
import { locales } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import { categoryMetaDescription } from "@/lib/catalog/category-meta";
import { DEFAULT_SHARE_IMAGE, decodeEntities, isWwwOf, listingMetadata, metaDescription, metaTitle, pageMetadata, parseSiteUrl, shareImageUrl } from "@/lib/seo";
import { breadcrumbJsonLd, websiteJsonLd } from "@/lib/structured-data";

describe("parseSiteUrl — NEXT_PUBLIC_SITE_URL checked at start-up", () => {
  it("accepts a full address, with or without a trailing slash", () => {
    expect(parseSiteUrl("https://wonzo.nl", "production").href).toBe("https://wonzo.nl/");
    expect(parseSiteUrl("https://wonzo.nl/", "production").href).toBe("https://wonzo.nl/");
    expect(parseSiteUrl("http://localhost:3000", "development").href).toBe("http://localhost:3000/");
  });

  it("refuses the value that broke the first Hostinger build, with a clear message", () => {
    expect(() => parseSiteUrl("wonzo.nl", "production")).toThrow(/must be a full address with https:\/\/.*got "wonzo\.nl"/);
  });

  it("refuses other protocols and paths", () => {
    expect(() => parseSiteUrl("ftp://wonzo.nl", "production")).toThrow(/must be a full address/);
    expect(() => parseSiteUrl("https://wonzo.nl/winkel", "production")).toThrow(/without a path/);
  });

  it("falls back to localhost only outside production", () => {
    expect(parseSiteUrl(undefined, "development").href).toBe("http://localhost:3000/");
    expect(parseSiteUrl("", "test").href).toBe("http://localhost:3000/");
    expect(() => parseSiteUrl(undefined, "production")).toThrow(/not set/);
  });
});

describe("metaDescription — price and delivery first, then what fits", () => {
  const lead = "€ 11,89 · bezorgd in 3–6 werkdagen.";

  it("keeps a short text whole", () => {
    expect(metaDescription(lead, "Een spaarpot.")).toBe(`${lead} Een spaarpot.`);
  });

  it("cuts a long supplier text at a word, with an ellipsis, within the limit", () => {
    const long = "Als u gepassioneerd bent over de wereld van de gadgets, dan biedt InnovaGoods u de beste en meest originele nieuwe artikelen voor het huis, auto, reizen, kinderen.";
    const out = metaDescription(lead, long);
    expect(out.length).toBeLessThanOrEqual(155);
    expect(out.startsWith(lead)).toBe(true);
    expect(out.endsWith("…")).toBe(true);
    expect(long).toContain(out.slice(lead.length + 1, -1));
  });

  it("collapses whitespace and works without a text", () => {
    expect(metaDescription(lead, "  twee\n\nregels ")).toBe(`${lead} twee regels`);
    expect(metaDescription(lead, "")).toBe(lead);
  });
});

describe("metaDescription — sentence end and entities (WZ-5 T-3)", () => {
  const lead = "€ 11,89 · bezorgd in 3–6 werkdagen.";

  it("cuts at the last sentence end that fits, without an ellipsis", () => {
    const text = "Eerste zin over de organizer die ruim past. Tweede zin vertelt over het materiaal en de afwerking van de stof. Derde zin is veel te lang om nog mee te komen in de omschrijving.";
    const out = metaDescription(lead, text);
    expect(out.length).toBeLessThanOrEqual(155);
    expect(out).toBe(`${lead} Eerste zin over de organizer die ruim past. Tweede zin vertelt over het materiaal en de afwerking van de stof.`);
    expect(out).not.toContain("…");
  });

  it("falls back to a whole word when no sentence ends in time", () => {
    const text = "een heel lange zin zonder punt ".repeat(8).trim();
    const out = metaDescription(lead, text);
    expect(out.length).toBeLessThanOrEqual(155);
    expect(out.endsWith("…")).toBe(true);
    expect(out.slice(0, -1).endsWith(" ")).toBe(false);
    expect(text).toContain(out.slice(lead.length + 1, -1).split(" ").slice(-1)[0]!);
  });

  it("does not count the lead's own full stop as a sentence end", () => {
    const out = metaDescription(lead, "Zonder-punt-maar-wel-lang ".repeat(10).trim());
    expect(out.startsWith(`${lead} Zonder`)).toBe(true);
  });

  it("turns HTML entities into characters before counting", () => {
    expect(metaDescription(lead, "Wasbaar op 30 &deg;C &amp; droogkast &#176; &#xB0; &quot;ok&quot; &nbsp;klaar.")).toBe(`${lead} Wasbaar op 30 °C & droogkast ° ° "ok" klaar.`);
  });

  it("decodes once, so an escaped ampersand stays an entity", () => {
    expect(metaDescription(lead, "&amp;deg;")).toBe(`${lead} &deg;`);
  });

  it("leaves an unknown entity alone", () => {
    expect(metaDescription(lead, "A &foo; B")).toBe(`${lead} A &foo; B`);
  });
});

describe("metaTitle — whole in a result, with ' | WonZo' after it (WZ-5 T-3)", () => {
  it("keeps a name that fits within 60 characters with the suffix", () => {
    const name = "x".repeat(52);
    expect(metaTitle(name)).toBe(name);
    expect(`${metaTitle(name)} | WonZo`.length).toBe(60);
  });

  it("drops size tokens at the end first", () => {
    expect(metaTitle("Kaarshouder Home ESPRIT Wit Hout Extra Groot Model 53 x 3,5 x 73 cm")).toBe("Kaarshouder Home ESPRIT Wit Hout Extra Groot Model");
    expect(metaTitle("Diep bord Home ESPRIT Steengoed Wit Ø 21 cm (6 Stuks) voor de hele familie, 6 stuks")).not.toMatch(/stuks$/i);
  });

  it("drops a size and a count after each other until it fits", () => {
    expect(metaTitle("Diep bord Home ESPRIT Steengoed Wit Mooi Servies Ø 21 cm (6 Stuks)")).toBe("Diep bord Home ESPRIT Steengoed Wit Mooi Servies");
  });

  it("then cuts at a whole word, without a trailing separator", () => {
    const name = "Canvas DKD Home Decor Abstract 90 x 3,5 x 120 cm & lijst — „Atelier” collectie met extra lange productnaam voor de opmaak";
    const out = metaTitle(name);
    expect(out.length).toBeLessThanOrEqual(52);
    expect(name.startsWith(out)).toBe(true);
    expect(name.charAt(out.length)).toBe(" ");
    expect(out).toBe("Canvas DKD Home Decor Abstract 90 x 3,5 x 120 cm");
  });

  it("never returns an empty title", () => {
    expect(metaTitle("x".repeat(80)).length).toBeGreaterThan(0);
    expect(metaTitle("120 x 60 cm").length).toBeGreaterThan(0);
  });

  it("is only for the tags: it does not touch the name", () => {
    const name = "Canvas ".repeat(20).trim();
    metaTitle(name);
    expect(name.length).toBe(139);
  });
});

describe("pageMetadata — a picture for every shared link", () => {
  const paths = { nl: "/wonen", en: "/en/home" };

  it("falls back to the square mark with the small card", () => {
    const meta = pageMetadata("nl", paths, "Wonen", "Opbergen.");
    expect(meta.openGraph?.images).toEqual([{ ...DEFAULT_SHARE_IMAGE, alt: "Wonen" }]);
    expect(meta.twitter).toMatchObject({ card: "summary", images: [DEFAULT_SHARE_IMAGE.url] });
  });

  it("uses a page's own picture with the large card", () => {
    const meta = pageMetadata("en", paths, "Kast", "Een kast.", { url: shareImageUrl("https://cdnbigbuy.com/images/a b.jpg"), alt: "Kast" });
    expect(meta.twitter).toMatchObject({ card: "summary_large_image", images: ["/_next/image?url=https%3A%2F%2Fcdnbigbuy.com%2Fimages%2Fa%20b.jpg&w=1200&q=75"] });
    expect(meta.alternates?.canonical).toBe("/en/home");
  });
});

describe("isWwwOf — one host for the shop", () => {
  const site = new URL("https://wonzo.nl");

  it("recognises the www variant, also with a port or capitals", () => {
    expect(isWwwOf("www.wonzo.nl", site)).toBe(true);
    expect(isWwwOf("WWW.Wonzo.nl:443", site)).toBe(true);
  });

  it("leaves the shop's own host and anything else alone", () => {
    expect(isWwwOf("wonzo.nl", site)).toBe(false);
    expect(isWwwOf("www.wonzo.nl.evil.example", site)).toBe(false);
    expect(isWwwOf("localhost:3000", site)).toBe(false);
    expect(isWwwOf(null, site)).toBe(false);
  });
});

describe("breadcrumb and website markup", () => {
  const base = new URL("https://wonzo.nl");

  it("lists the visible breadcrumb in order, the page itself without a link", () => {
    const data = breadcrumbJsonLd([{ href: "/", label: "WonZo" }, { href: "/wonen", label: "Wonen" }, { label: "Meubels" }], base);
    expect(data.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "WonZo", item: "https://wonzo.nl/" },
      { "@type": "ListItem", position: 2, name: "Wonen", item: "https://wonzo.nl/wonen" },
      { "@type": "ListItem", position: 3, name: "Meubels" },
    ]);
  });

  it("names the site per language, published by the shop", () => {
    expect(websiteJsonLd(base, "/en", "WonZo", "Things.", "en-GB")).toMatchObject({
      "@id": "https://wonzo.nl/en/#website",
      url: "https://wonzo.nl/en",
      inLanguage: "en-GB",
      publisher: { "@id": "https://wonzo.nl/#organization" },
    });
    expect(websiteJsonLd(base, "/", "WonZo", "Spullen.", "nl-NL")["@id"]).toBe("https://wonzo.nl/#website");
  });
});

describe("category texts", () => {
  it("every subcategory has its own intro, in both languages, different from its category's", () => {
    for (const locale of locales) {
      const m = getMessages(locale);
      for (const c of assortment) {
        for (const s of c.subcategories) {
          const intro = m.subcategoryIntros[s.key as keyof typeof m.subcategoryIntros];
          expect(intro, `${locale} ${s.key}`).toBeTruthy();
          expect(intro).not.toBe(m.categories[c.key as keyof typeof m.categories].intro);
        }
      }
    }
  });
});

describe("WZ-5 T-8: the site name is not added to a title that already holds it", () => {
  const paths = { nl: "/zo-werkt-wonzo", en: "/en/how-wonzo-works" };

  it("gives such a title as absolute, so the layout template does not add ' | WonZo'", () => {
    for (const locale of locales) {
      const m = getMessages(locale);
      const md = pageMetadata(locale, paths, m.howItWorks.title, m.howItWorks.metaDescription);
      expect(md.title).toEqual({ absolute: m.howItWorks.title });
    }
  });

  it("leaves other titles to the template", () => {
    expect(pageMetadata("nl", { nl: "/wonen", en: "/en/home" }, "Wonen", "x").title).toBe("Wonen");
  });
});

describe("WZ-5 S-2c: og:type", () => {
  it("is website by default and article when asked", () => {
    const paths = { nl: "/gids/x", en: "/en/guide/y" };
    expect(pageMetadata("nl", paths, "T", "D").openGraph).toMatchObject({ type: "website" });
    expect(pageMetadata("nl", paths, "T", "D", undefined, { ogType: "article" }).openGraph).toMatchObject({ type: "article" });
  });
});

describe("WZ-5 T-9: the search page has its own description", () => {
  it("differs from the home page's, in both languages, within 155 characters", () => {
    for (const locale of locales) {
      const m = getMessages(locale);
      expect(m.search.metaDescription).toBeTruthy();
      expect(m.search.metaDescription).not.toBe(m.meta.description);
      expect(m.search.metaDescription.length).toBeLessThanOrEqual(155);
    }
  });
});

describe("WZ-5 T-10: every category description fits, also with the page label", () => {
  const label = (page: number) => `${getMessages("nl").listing.pageSuffix}`.replace("{page}", String(page));
  it("is at most 155 characters on page 1 and on page N, for every category and subcategory in both languages", () => {
    for (const locale of locales) {
      const m = getMessages(locale);
      for (const c of assortment) {
        for (const sub of [undefined, ...c.subcategories]) {
          const text = categoryMetaDescription(m, locale, c, sub);
          const paths = { nl: "/x", en: "/en/x" };
          const first = listingMetadata(locale, paths, "T", text, {}, label);
          const second = listingMetadata(locale, paths, "T", text, { page: 12 }, label);
          expect(String(first.description).length, `${locale} ${c.key} ${sub?.key}`).toBeLessThanOrEqual(155);
          expect(String(second.description).length, `${locale} ${c.key} ${sub?.key} p12`).toBeLessThanOrEqual(155);
        }
      }
    }
  });

  it("cuts an over-long fixed text at a sentence end", () => {
    const long = "Eerste zin met genoeg woorden om ruim te zijn. ".repeat(5).trim();
    const md = listingMetadata("nl", { nl: "/x", en: "/en/x" }, "T", long, {}, label);
    expect(String(md.description).length).toBeLessThanOrEqual(155);
    expect(String(md.description).endsWith(".")).toBe(true);
  });
});

describe("WZ-5 review: metaTitle never ends on a function word", () => {
  it("drops 'van' left behind after a material word", () => {
    expect(metaTitle("Tuinstoel opvouwbaar met kussen en brede zitting van hout")).toBe("Tuinstoel opvouwbaar met kussen en brede zitting");
  });
  it("drops 'en' and 'with' left behind", () => {
    expect(metaTitle("Mand met deksel voor de hele woonkamer en de slaapkamer en plastic")).not.toMatch(/ (en|van|met|voor|of|in|uit)$/);
    expect(metaTitle("Folding garden chair with soft cushion for the whole family and steel")).not.toMatch(/ (and|with|of|for|in|from)$/);
  });
  it("also does not end on one after a plain cut at a word", () => {
    // Cut at 52 falls right behind "voor".
    const name = "Opbergmand met deksel en handvat voor kleding of speelgoed in huis";
    expect(name.slice(0, 52)).toMatch(/voor kleding of/);
    for (const cut of [metaTitle("A".repeat(46) + " voor de rest van de naam"), metaTitle(name)]) expect(cut).not.toMatch(/ (voor|van|met|en|of|in|uit)$/);
  });
  it("keeps the name when only function words would be left", () => {
    expect(metaTitle("van ".repeat(20).trim()).length).toBeGreaterThan(0);
  });
});

describe("WZ-5 review: a full fixed text plus the page label stays within 155", () => {
  it("on page 12, nl and en", () => {
    const text = "Woord ".repeat(30).trim() + ".";
    expect(text.length).toBeGreaterThan(150);
    for (const [locale, label] of [["nl", "pagina 12"], ["en", "page 12"]] as const) {
      const md = listingMetadata(locale, { nl: "/x", en: "/en/x" }, "T", text, { page: 12 }, (n) => `${label.split(" ")[0]} ${n}`);
      expect(String(md.description).length).toBeLessThanOrEqual(155);
      expect(String(md.description).startsWith(label)).toBe(true);
    }
    const first = listingMetadata("nl", { nl: "/x", en: "/en/x" }, "T", "x".repeat(155), {}, () => "");
    expect(String(first.description).length).toBeLessThanOrEqual(155);
    expect(String(first.description)).toBe("x".repeat(155));
  });
});

describe("WZ-5 review: decodeEntities leaves unsafe numeric entities alone", () => {
  it("does not make control characters or surrogates", () => {
    expect(decodeEntities("a&#0;b&#1;c&#27;d&#127;e&#xD800;f&#55357;g")).toBe("a&#0;b&#1;c&#27;d&#127;e&#xD800;f&#55357;g");
  });
  it("still decodes tab, newline, carriage return and normal characters", () => {
    expect(decodeEntities("a&#9;b&#10;c&#13;d&#176;")).toBe("a\tb\nc\rd°");
  });
});
