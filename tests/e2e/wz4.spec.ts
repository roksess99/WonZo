import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// WZ-4: the UX quick wins (docs/requirements/WZ-4_ux-quick-wins.md). The cases that need many brands, six photos or the
// guide's own product ids use the second shop (scenario "many", port 3101, scripts/e2e-servers.mjs); the gewone mock
// stays as it is. Measured at 375 px unless it says otherwise.

const MANY = "http://localhost:3101";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const PHONE = { width: 375, height: 812 };
const DESKTOP = { width: 1280, height: 900 };

async function axeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`);
}

async function darkTheme(page: Page) {
  await page.addInitScript(() => localStorage.setItem("wonzo.theme.v1", "dark"));
}

/** The product with six photos of the "many" scenario: a copy of the shoe organiser (id 2300103). */
async function openSixPhotos(page: Page) {
  await page.goto("/wonen/opslag-en-organisatie?q=");
  await page.locator('article a[href$="-2300103"]').first().click();
  await page.waitForURL(/-2300103$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

test.describe("S-4: thumbnails in one scrolling row on a phone", () => {
  test.use({ baseURL: MANY, viewport: PHONE });

  test("six photos sit in one row, scrollable, with the ring of the chosen one not cut off", async ({ page }) => {
    await openSixPhotos(page);
    const list = page.getByRole("list", { name: /^Foto's van / });
    const buttons = list.getByRole("button");
    await expect(buttons).toHaveCount(6);
    const tops = await buttons.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(tops).size, "all thumbnails on one row").toBe(1);
    const scroll = await list.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, overflowX: getComputedStyle(el).overflowX, snap: getComputedStyle(el).scrollSnapType }));
    expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth);
    expect(scroll.overflowX).toBe("auto");
    expect(scroll.snap).toContain("x");
    // The 2 px ring (box-shadow) of the chosen thumbnail must lie inside the scroll area.
    const [listBox, firstBox] = await Promise.all([list.boundingBox(), buttons.first().boundingBox()]);
    expect(firstBox!.x - listBox!.x).toBeGreaterThanOrEqual(2);
    expect(firstBox!.y - listBox!.y).toBeGreaterThanOrEqual(2);
    expect(listBox!.y + listBox!.height - (firstBox!.y + firstBox!.height)).toBeGreaterThanOrEqual(2);
  });

  test("the keyboard reaches the last thumbnail and it scrolls into view; the lightbox still opens and closes", async ({ page }) => {
    await openSixPhotos(page);
    const list = page.getByRole("list", { name: /^Foto's van / });
    const last = list.getByRole("button").nth(5);
    await last.focus();
    await expect(last).toBeInViewport({ ratio: 0.9 });
    await last.press("Enter");
    await expect(last).toHaveAttribute("aria-current", "true");
    await page.getByRole("button", { name: /^Foto groot bekijken/ }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Foto 6 van 6")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });
});

test.describe("S-5: sorting outside the filter block", () => {
  for (const [name, viewport] of [["phone", PHONE], ["desktop", DESKTOP]] as const) {
    test.describe(name, () => {
      test.use({ viewport });

      test("sorting works with 'Filters' closed and keeps the filters; filtering keeps the sort", async ({ page }) => {
        await page.goto("/wonen?min=5&max=200&brand=InnovaGoods&q=");
        const sortForm = page.getByRole("form", { name: "Sorteren" });
        await expect(sortForm.getByLabel("Sorteren")).toBeVisible();
        // The filter panel is closed on a phone: nothing in it is visible.
        if (name === "phone") await expect(page.locator("details", { hasText: "Filters" }).first()).not.toHaveAttribute("open", "");
        // 3.2.2: choosing an option sends nothing by itself.
        await sortForm.getByLabel("Sorteren").selectOption("price-desc");
        await page.waitForTimeout(300);
        expect(page.url()).not.toContain("sort=");
        await sortForm.getByRole("button", { name: "Sorteer" }).click();
        await expect(page).toHaveURL(/sort=price-desc/);
        const url = new URL(page.url());
        expect(url.searchParams.get("min")).toBe("5");
        expect(url.searchParams.get("max")).toBe("200");
        expect(url.searchParams.getAll("brand")).toEqual(["InnovaGoods"]);
        expect(url.searchParams.has("pagina")).toBe(false);
        // Sorted from high to low.
        const prices = await page.locator("article").evaluateAll((els) => els.map((e) => Number(/€\s*([\d.]+),(\d\d)/.exec(e.textContent ?? "")?.slice(1).join(".").replace(/\./g, "") ?? NaN)));
        const copy = [...prices];
        expect(prices).toEqual(copy.sort((a, b) => b - a));
        // D-40: a sorted variant is noindex,follow with the plain canonical.
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex, ?follow/);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/wonen$/);
      });

      test("applying a filter keeps the chosen sort; each form has one 'sort' field", async ({ page }) => {
        await page.goto("/wonen?sort=price-asc");
        if (name === "phone") await page.locator("details", { hasText: "Filters" }).first().locator("summary").click();
        const filter = page.getByRole("form", { name: "Filters" }).filter({ visible: true });
        await filter.getByLabel("Vanaf").fill("10");
        // Per form: the filter forms hold a hidden sort, the sort form the select; never both in one form.
        const perForm = await page.locator("form").evaluateAll((forms) => forms.map((f) => f.querySelectorAll('[name="sort"]').length));
        expect(perForm.every((n) => n <= 1)).toBe(true);
        expect(await page.locator('select[name="sort"]').count()).toBe(1);
        await filter.getByRole("button", { name: "Toon resultaten" }).click();
        await expect(page).toHaveURL(/sort=price-asc/);
        expect(new URL(page.url()).searchParams.get("min")).toBe("10");
        await expect(page.getByRole("form", { name: "Sorteren" }).getByLabel("Sorteren")).toHaveValue("price-asc");
      });

      test("the select has its own background and text colour", async ({ page }) => {
        await darkTheme(page);
        await page.goto("/wonen");
        const colours = await page.locator("#listing-sort").evaluate((el) => {
          const o = el.querySelector("option")!;
          return { bg: getComputedStyle(el).backgroundColor, fg: getComputedStyle(el).color, obg: getComputedStyle(o).backgroundColor, ofg: getComputedStyle(o).color };
        });
        for (const c of Object.values(colours)) expect(c).not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
        expect(colours.bg).toBe(colours.obg);
        expect(colours.fg).toBe(colours.ofg);
      });
    });
  }

  test("the search page sorts the same way and keeps the query", async ({ page }) => {
    await page.goto("/zoeken?q=stoel");
    const sortForm = page.getByRole("form", { name: "Sorteren" });
    await sortForm.getByLabel("Sorteren").selectOption("price-asc");
    await sortForm.getByRole("button", { name: "Sorteer" }).click();
    await expect(page).toHaveURL(/q=stoel/);
    await expect(page).toHaveURL(/sort=price-asc/);
  });
});

test.describe("S-6: the table of the buying guide on a phone", () => {
  test.use({ baseURL: MANY, viewport: PHONE });

  test("hint above the table, first column stays while scrolling, links at least 24 px", async ({ page }) => {
    await page.goto("/gids/opbergen-en-organiseren");
    const table = page.locator("table").first();
    await expect(table).toBeVisible();
    await expect(page.getByText("Schuif opzij voor afmetingen, prijs en levertijd").first()).toBeVisible();
    // Still a real table, with a caption and header cells.
    await expect(table.locator("caption")).toHaveCount(1);
    await expect(table.locator('th[scope="row"]').first()).toBeVisible();
    const region = page.getByRole("region").filter({ has: table }).first();
    await region.evaluate((el) => (el.scrollLeft = 120));
    const before = await table.locator('tbody th[scope="row"]').first().boundingBox();
    const regionBox = await region.boundingBox();
    // The first column sits at the left edge of the scroll area although the table was scrolled.
    expect(Math.abs(before!.x - regionBox!.x)).toBeLessThanOrEqual(2);
    expect(before!.width).toBeLessThanOrEqual(regionBox!.width * 0.6);
    const cell = await table.locator('tbody th[scope="row"]').first().evaluate((el) => ({ position: getComputedStyle(el).position, bg: getComputedStyle(el).backgroundColor, shadow: getComputedStyle(el).boxShadow }));
    expect(cell.position).toBe("sticky");
    expect(cell.bg).not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
    expect(cell.shadow).not.toBe("none");
    // The first column is narrow on a phone (w-32 = 128 px), so the next column has room.
    expect(before!.width).toBeLessThanOrEqual(140);
    for (const link of await table.getByRole("link").all()) {
      const box = await link.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(24);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(PHONE.width);
  });

  test("English hint, and none on a sheet where the table fits", async ({ page }) => {
    await page.goto("/en/guide/storage-and-organising");
    await expect(page.getByText("Scroll sideways for dimensions, price and delivery").first()).toBeVisible();
    await page.setViewportSize(DESKTOP);
    await expect(page.getByText("Scroll sideways for dimensions, price and delivery").first()).toBeHidden();
  });
});

test.describe("S-7: ways to pay (only while checking out is on)", () => {
  // The test shops run with CHECKOUT_ENABLED=false (playwright.config.ts) and no database or payment key, so
  // here the OFF state is tested: no logos and no "Betalen kan met …" anywhere. The ON state is a unit test
  // (tests/unit/payment-methods.test.ts): the footer and the component rendered with the flag on.
  // The full sentence, not "Pay with iDEAL": the info bar already says that (a short line of its own).
  const TEXT = /Betalen kan met iDEAL|Pay with iDEAL, Apple Pay/;

  test("with checking out off: no logos or text in the cart, the footer and on /zo-werkt-wonzo", async ({ page }) => {
    await page.goto("/wonen");
    await page.locator("article a").first().click();
    await page.waitForURL(/\/product\//);
    await page.getByRole("button", { name: "In winkelwagen" }).click();
    await page.getByRole("link", { name: "Bekijk je winkelwagen" }).click();
    await expect(page.getByRole("list", { name: "Producten in je winkelwagen" })).toBeVisible();
    await expect(page.locator('img[src*="betaalmethodes"]')).toHaveCount(0);
    await expect(page.getByText(TEXT)).toHaveCount(0);
    for (const path of ["/", "/en", "/zo-werkt-wonzo", "/en/how-wonzo-works"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator('img[src*="betaalmethodes"]'), path).toHaveCount(0);
      await expect(page.getByText(TEXT), path).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 2, name: /Hoe kan ik betalen|How can I pay/ }), path).toHaveCount(0);
    }
  });

  test("/zo-werkt-wonzo has a fresh date, and the logo files are served", async ({ page, request }) => {
    await page.goto("/zo-werkt-wonzo");
    await expect(page.getByText("Bijgewerkt op 18 december 2026")).toBeVisible();
    for (const f of ["ideal-wero", "apple-pay", "google-pay"]) {
      const res = await request.get(`/brand/betaalmethodes/${f}.svg`);
      expect(res.status()).toBe(200);
    }
  });
});

test.describe("G-1: the buy block before the shop's own introduction", () => {
  test("without an own introduction there is no empty element, and the buy block follows the heading", async ({ page }) => {
    await page.goto("/wonen");
    await page.locator("article a").first().click();
    await page.waitForURL(/\/product\//);
    await expect(page.getByTestId("product-intro")).toHaveCount(0);
    const order = await page.evaluate(() => {
      const h1 = document.querySelector("main h1")!;
      const buy = document.querySelector('main section[aria-label="In winkelwagen"]')!;
      return { follows: !!(h1.compareDocumentPosition(buy) & Node.DOCUMENT_POSITION_FOLLOWING), top1: h1.getBoundingClientRect().top, topBuy: buy.getBoundingClientRect().top };
    });
    expect(order.follows).toBe(true);
    expect(order.topBuy).toBeGreaterThan(order.top1);
  });

  test.describe("with an own introduction (scenario many, product 2300103)", () => {
    test.use({ baseURL: MANY });
    const PATH = "/product/verstelbare-schoenenorganizer-sholzzer-innovagoods-2-2300103";

    test("the buy block comes first in the DOM, on a phone and on a desktop", async ({ page }) => {
      for (const viewport of [PHONE, DESKTOP]) {
        await page.setViewportSize(viewport);
        await page.goto(PATH);
        await expect(page.getByTestId("product-intro")).toBeVisible();
        const order = await page.evaluate(() => {
          const buy = document.querySelector('main section[aria-label="In winkelwagen"]')!;
          const intro = document.querySelector('[data-testid="product-intro"]')!;
          return { buyFirst: !!(buy.compareDocumentPosition(intro) & Node.DOCUMENT_POSITION_FOLLOWING), buyTop: buy.getBoundingClientRect().top, introTop: intro.getBoundingClientRect().top };
        });
        expect(order.buyFirst, `${viewport.width}px`).toBe(true);
        expect(order.buyTop).toBeLessThan(order.introTop);
      }
    });

    test("the introduction is in the server's HTML, after the buy block, and the headings still step down", async ({ page, request }) => {
      const res = await request.get(PATH);
      expect(res.status()).toBe(200);
      const html = await res.text();
      // After <main: the same text is also in the meta description in the head.
      const intro = html.indexOf('data-testid="product-intro"');
      const buy = html.indexOf('aria-label="In winkelwagen"');
      expect(intro).toBeGreaterThan(-1);
      expect(buy).toBeGreaterThan(-1);
      expect(buy).toBeLessThan(intro);
      expect(html.slice(intro)).toContain("Tweede alinea van de inleiding.");
      await page.goto(PATH);
      const levels = await page.locator("main h1, main h2, main h3").evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
      expect(levels[0]).toBe(1);
      levels.forEach((l, i) => {
        if (i > 0) expect(l - levels[i - 1]!, `heading ${i}`).toBeLessThanOrEqual(1);
      });
    });
  });
});

test.describe("UX-08: the current pill in the dark theme", () => {
  test.use({ viewport: PHONE });

  test("the chosen subcategory has a 2 px ring in the text colour", async ({ page }) => {
    await darkTheme(page);
    await page.goto("/wonen/opslag-en-organisatie");
    const pill = page.getByRole("navigation", { name: "Wonen" }).locator('a[aria-current="page"]');
    const ring = await pill.evaluate((el) => {
      const probe = document.createElement("span");
      probe.style.color = "var(--foreground)";
      document.body.append(probe);
      const fg = getComputedStyle(probe).color;
      probe.remove();
      return { shadow: getComputedStyle(el).boxShadow, fg };
    });
    expect(ring.shadow).toContain(ring.fg);
    expect(ring.shadow).toMatch(/0px 0px 0px 2px/);
  });

  test("the current page number on a long list has it too", async ({ page }) => {
    await darkTheme(page);
    await page.goto(`${MANY}/wonen`);
    const current = page.getByRole("navigation", { name: "Paginering" }).locator('[aria-current="page"]');
    expect(await current.evaluate((el) => getComputedStyle(el).boxShadow)).toMatch(/0px 0px 0px 2px/);
  });
});

test.describe("S-8: the brand filter", () => {
  test.use({ baseURL: MANY, viewport: DESKTOP });

  test("shows the 8 brands with most products, the rest behind 'Toon alle merken (n)', ids unique per form", async ({ page }) => {
    await page.goto("/wonen");
    const form = page.getByRole("form", { name: "Filters" }).filter({ visible: true });
    const visibleBoxes = form.locator('fieldset > label input[name="brand"]');
    await expect(visibleBoxes).toHaveCount(8);
    const counts = await form.locator("fieldset > label").evaluateAll((els) => els.map((e) => Number(/\((\d+)\)/.exec(e.textContent ?? "")?.[1])));
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    const summary = form.locator("details > summary");
    await expect(summary).toHaveText(/Toon nog (\d+) merken/);
    // n is the number of folded brands: 8 shown + n = all.
    const folded = Number(/(\d+)/.exec((await summary.textContent())!)![1]);
    const total = 8 + folded;
    expect(folded).toBeGreaterThan(0);
    const ids = await page.locator("details[id]").evaluateAll((els) => els.map((e) => e.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(2);
    await summary.click();
    await expect(form.locator('input[name="brand"]')).toHaveCount(total);
  });

  test("a box from the folded part submits, and then that brand is shown outside the fold, ticked", async ({ page }) => {
    await page.goto("/wonen");
    const form = page.getByRole("form", { name: "Filters" }).filter({ visible: true });
    await form.locator("details > summary").click();
    const hidden = form.locator("details input[name=brand]").last();
    const value = (await hidden.getAttribute("value"))!;
    await hidden.check();
    await form.getByRole("button", { name: "Toon resultaten" }).click();
    await expect.poll(() => new URL(page.url()).searchParams.getAll("brand")).toEqual([value]);
    const again = page.getByRole("form", { name: "Filters" }).filter({ visible: true });
    await expect(again.locator(`fieldset > label input[value="${value}"]`)).toBeChecked();
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("the folded brands are in the form the server sends", async ({ request }) => {
      // Only the markup is proven here: every brand box, folded or not, is a field of a plain GET form.
      const html = await (await request.get("/wonen")).text();
      expect(html).toMatch(/Toon nog \d+ merken/);
      expect((html.match(/name="brand"/g) ?? []).length).toBeGreaterThan(8);
    });

    // Known gap from before WZ-4 (measured 2026-12-18): the list sits in a Suspense boundary that a script swaps
    // in, so without script the page shows the fallback and no filter form at all. Not fixed in WZ-4 (reported
    // separately); this test turns green once the list is visible without script.
    test.fixme("a folded brand can be ticked and sent without script", async ({ page }) => {
      await page.goto("/wonen");
      const form = page.getByRole("form", { name: "Filters" }).filter({ visible: true });
      await form.locator("details > summary").click();
      const hidden = form.locator("details input[name=brand]").last();
      const value = (await hidden.getAttribute("value"))!;
      await hidden.check();
      await form.getByRole("button", { name: "Toon resultaten" }).click();
      await expect.poll(() => new URL(page.url()).searchParams.getAll("brand")).toEqual([value]);
    });
  });
});

test.describe("S-8: eight brands or fewer", () => {
  test.use({ viewport: DESKTOP });

  test("the normal mock has 3 brands: all shown, no folded part", async ({ page }) => {
    await page.goto("/wonen");
    const form = page.getByRole("form", { name: "Filters" }).filter({ visible: true });
    await expect(form.locator('fieldset > label input[name="brand"]').first()).toBeVisible();
    expect(await form.locator('input[name="brand"]').count()).toBeLessThanOrEqual(8);
    await expect(page.locator("details[id$='-brands']")).toHaveCount(0);
    await expect(page.getByText(/Toon nog \d+ merken/)).toHaveCount(0);
  });
});

test.describe("S-9: the product name in the cart", () => {
  test("is underlined at rest and at least 24 px high", async ({ page }) => {
    await page.goto("/wonen");
    await page.locator("article a").first().click();
    await page.waitForURL(/\/product\//);
    await page.getByRole("button", { name: "In winkelwagen" }).click();
    await page.getByRole("link", { name: "Bekijk je winkelwagen" }).click();
    const link = page.getByRole("list", { name: "Producten in je winkelwagen" }).locator('a:not([aria-hidden="true"])').first();
    await expect(link).toBeVisible();
    expect(await link.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe("underline");
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(24);
  });
});

test.describe("UX-14: price fields", () => {
  test.use({ viewport: DESKTOP });

  test("a fixed hint is tied to both fields", async ({ page }) => {
    await page.goto("/wonen");
    const form = page.getByRole("form", { name: "Filters" }).filter({ visible: true });
    await expect(form.getByText("Hele euro's, bijvoorbeeld 25")).toBeVisible();
    for (const label of ["Vanaf", "Tot en met"]) {
      const id = await form.getByLabel(label).getAttribute("aria-describedby");
      expect(id).toBeTruthy();
      await expect(page.locator(`[id="${id}"]`)).toHaveText("Hele euro's, bijvoorbeeld 25");
    }
  });

  test("an ignored value and a minimum above the maximum are said on the result page", async ({ page }) => {
    await page.goto("/wonen?min=abc");
    await expect(page.getByText('Bij "Vanaf" staat geen heel bedrag')).toBeVisible();
    // The field with the ignored value is marked and points at the message and the hint.
    const min = page.getByRole("form", { name: "Filters" }).filter({ visible: true }).getByLabel("Vanaf");
    await expect(min).toHaveAttribute("aria-invalid", "true");
    expect(await min.getAttribute("aria-describedby")).toContain("price-problems");
    await expect(page.locator("#price-problems")).not.toHaveAttribute("role", /.+/);
    await page.goto("/wonen?max=2.5");
    await expect(page.getByText('Bij "Tot en met" staat geen heel bedrag')).toBeVisible();
    await expect(page.getByRole("form", { name: "Filters" }).filter({ visible: true }).getByLabel("Tot en met")).toHaveAttribute("aria-invalid", "true");
    await page.goto("/wonen?min=50&max=10");
    await expect(page.getByText(/"Vanaf" \(€\s50\) is hoger dan "Tot en met" \(€\s10\)/)).toBeVisible();
    await page.goto("/en/home?min=50&max=10");
    await expect(page.getByText("is higher than")).toBeVisible();
    await page.goto("/wonen?min=5&max=500");
    await expect(page.locator("#price-problems")).toHaveCount(0);
  });
});

test.describe("SEO stays as it was (baseline WZ-4)", () => {
  const cases: [string, string, string | null, boolean][] = [
    ["/wonen", "Wonen", "/wonen", false],
    ["/en/home", "Home", "/en/home", false],
    ["/wonen/opslag-en-organisatie", "Opslag en organisatie", "/wonen/opslag-en-organisatie", false],
    ["/gids/opbergen-en-organiseren", "Opbergen en organiseren: wat past bij jouw ruimte?", "/gids/opbergen-en-organiseren", false],
    ["/zo-werkt-wonzo", "Zo werkt WonZo", "/zo-werkt-wonzo", false],
    ["/winkelwagen", "Winkelwagen", null, true],
  ];
  for (const [path, h1, canonical, noindex] of cases) {
    test(`${path}: h1, canonical and robots`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("main h1")).toHaveCount(1);
      await expect(page.locator("main h1")).toHaveText(h1);
      if (canonical) await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${canonical}$`));
      else await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
      const robotsTag = page.locator('meta[name="robots"]');
      const robots = (await robotsTag.count()) ? await robotsTag.getAttribute("content") : null;
      if (noindex) expect(robots).toContain("noindex");
      else expect(robots ?? "").not.toContain("noindex");
    });
  }

  test("the product page keeps its JSON-LD types", async ({ page }) => {
    await page.goto("/product/kledingorganizer-voor-40-items-plusrobe-innovagoods-1300101");
    const types = await page.locator('script[type="application/ld+json"]').evaluateAll((els) => {
      const out = new Set<string>();
      const walk = (x: unknown) => {
        if (Array.isArray(x)) x.forEach(walk);
        else if (x && typeof x === "object") {
          const o = x as Record<string, unknown>;
          if (typeof o["@type"] === "string") out.add(o["@type"]);
          Object.values(o).forEach(walk);
        }
      };
      els.forEach((e) => walk(JSON.parse(e.textContent ?? "null")));
      return [...out].sort();
    });
    expect(types).toEqual(["Brand", "BreadcrumbList", "DefinedRegion", "ListItem", "MonetaryAmount", "Offer", "OfferShippingDetails", "Product", "QuantitativeValue", "ShippingDeliveryTime", "ContactPoint", "Country", "MerchantReturnPolicy", "OnlineStore", "PostalAddress", "PropertyValue"].sort());
  });
});

test.describe("axe: the changed pages, light and dark (WZ-4)", () => {
  for (const [themeName, dark] of [["light", false], ["dark", true]] as const) {
    for (const [sizeName, viewport] of [["375", PHONE], ["1280", DESKTOP]] as const) {
      test.describe(`${themeName} ${sizeName}`, () => {
        test.use({ viewport });

        test("category and subcategory", async ({ page }) => {
          if (dark) await darkTheme(page);
          for (const path of ["/wonen", "/wonen/opslag-en-organisatie?sort=price-asc&min=abc"]) {
            await page.goto(path);
            await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
            expect(await axeViolations(page), path).toEqual([]);
          }
        });

        test("product and the buying guide", async ({ page }) => {
          if (dark) await darkTheme(page);
          await page.goto("/wonen");
          await page.locator("article a").first().click();
          await page.waitForURL(/\/product\//);
          await expect(page).toHaveTitle(/ \| WonZo$/);
          expect(await axeViolations(page), "product").toEqual([]);
          // WZ-5: a product page with the "Meer in" block, so axe also sees that block.
          await page.goto("/wonen/opslag-en-organisatie");
          await page.locator("article a").first().click();
          await page.waitForURL(/\/product\//);
          await expect(page.getByRole("heading", { level: 2, name: /^Meer in / })).toBeVisible();
          // Next streams the metadata of a dynamic page after the shell, so right after a client-side navigation the
          // title is briefly empty (WZ-5: the layout has no default title any more; before, it was briefly the
          // homepage title). axe checks the page as it ends up, so first wait for the product's own title.
          await expect(page).toHaveTitle(/ \| WonZo$/);
          expect(await axeViolations(page), "product with related").toEqual([]);
          await page.goto(`${MANY}/gids/opbergen-en-organiseren`);
          await expect(page.locator("table").first()).toBeVisible();
          expect(await axeViolations(page), "guide").toEqual([]);
        });

        test("six photos, the cart and a long list", async ({ page }) => {
          if (dark) await darkTheme(page);
          await page.goto(`${MANY}/wonen/opslag-en-organisatie`);
          await page.locator('article a[href$="-2300103"]').first().click();
          await page.waitForURL(/-2300103$/);
          await expect(page).toHaveTitle(/ \| WonZo$/);
          expect(await axeViolations(page), "six photos").toEqual([]);
          await page.goto(`${MANY}/wonen`);
          await expect(page.getByRole("navigation", { name: "Paginering" })).toBeVisible();
          expect(await axeViolations(page), "many brands").toEqual([]);
          await page.goto("/wonen");
          await page.locator("article a").first().click();
          await page.waitForURL(/\/product\//);
          await page.getByRole("button", { name: "In winkelwagen" }).click();
          await page.getByRole("link", { name: "Bekijk je winkelwagen" }).click();
          await expect(page.getByRole("list", { name: "Producten in je winkelwagen" })).toBeVisible();
          expect(await axeViolations(page), "cart").toEqual([]);
        });
      });
    }
  }
});

// Reflow with a long product name (found in the WZ-4 after-check, 2026-12-18): "Verstelbare schoenenorganizer …"
// made the product page 350px wide at 320px. The older reflow test opens a product with a short name.
test.describe("reflow: product with a long word in its name (WCAG 1.4.10)", () => {
  test.use({ viewport: { width: 320, height: 800 } });
  test("the page does not scroll sideways", async ({ page }) => {
    await page.goto("/zoeken?q=schoenenorganizer");
    await page.locator("article a").first().click();
    await page.waitForURL(/\/product\//);
    await expect(page.getByRole("heading", { level: 1, name: /schoenenorganizer/i })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
});
