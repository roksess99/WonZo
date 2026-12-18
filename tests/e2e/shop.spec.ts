import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// WCAG 2.x A and AA rules, including the 2.1 and 2.2 additions axe knows (docs/ACCESSIBILITY.md, D-28).
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Opens the first product of the first card grid and returns its page. */
async function openFirstProduct(page: Page) {
  await page.goto("/wonen");
  await page.locator("article a").first().click();
  // Wait for the product address: the category's own h1 is still on screen during the soft navigation, and axe
  // then ran while the document title was being swapped ("document-title" with no title).
  await page.waitForURL(/\/product\//);
  // The title of a page streams in after the content; axe needs it ("document-title").
  await expect(page).toHaveTitle(/ \| WonZo$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

test.describe("funnel: home to checkout", () => {
  test("a visitor can go from home to the cart and to the checkout page", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // Category from the header, then a product from the grid.
    await page.getByRole("navigation", { name: "Categorieën" }).getByRole("link", { name: "Wonen" }).click();
    await expect(page).toHaveURL(/\/wonen$/);
    await page.locator("article a").first().click();

    // Add to cart; the confirmation is announced in a status region.
    await page.getByRole("button", { name: "In winkelwagen" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Toegevoegd aan je winkelwagen" })).toBeVisible();
    await page.getByRole("link", { name: "Bekijk je winkelwagen" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Winkelwagen" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Producten in je winkelwagen" })).toBeVisible();

    // Checkout page: the slim header (docs/SCHERMEN.md): logo, theme and language, no way into the shop's categories or search.
    await page.goto("/afrekenen");
    await expect(page.getByRole("heading", { level: 1, name: "Afrekenen" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Categorieën" })).toHaveCount(0);
    await expect(page.getByRole("search")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "WonZo, naar de startpagina" })).toBeVisible();
    // The footer stays complete.
    await expect(page.getByRole("contentinfo")).toBeVisible();
  });

  test("the English checkout has the slim header too, and the shop pages keep the full one", async ({ page }) => {
    await page.goto("/en/checkout");
    await expect(page.getByRole("navigation", { name: "Categories" })).toHaveCount(0);
    await page.goto("/en");
    await expect(page.getByRole("navigation", { name: "Categories" })).toBeVisible();
  });

  test("headings step down one level at a time: h1, the section h2, then the cards' h3 (WZ-1, WZ-2 S-02)", async ({ page }) => {
    await page.goto("/wonen");
    await expect(page.locator("article h3").first()).toBeVisible();
    await expect(page.locator("article h2")).toHaveCount(0);
    // The h2 above the list is in the first HTML and comes before the first card.
    const levels = await page.locator("main h1, main h2, main h3").evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
    expect(levels[0]).toBe(1);
    levels.forEach((level, i) => {
      if (i > 0) expect(level - levels[i - 1]!, `heading ${i} of ${levels.join("")}`).toBeLessThanOrEqual(1);
    });
  });

  test("a category page has one h1 and at most four h2 (WZ-2 S-02)", async ({ page }) => {
    for (const path of ["/wonen", "/wonen/opslag-en-organisatie", "/en/home", "/zoeken?q=a"]) {
      await page.goto(path);
      await expect(page.locator("main h1")).toHaveCount(1);
      expect(await page.locator("main h2").count(), path).toBeLessThanOrEqual(4);
    }
    await page.goto("/wonen");
    await expect(page.getByRole("heading", { level: 2, name: "Alle producten in Wonen" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: /Waar let je op/ })).toBeVisible();
  });

  test("the 404 has its own title, in the language of the page (WZ-2 S-01)", async ({ page }) => {
    await page.goto("/");
    const home = await page.title();
    const nl = await page.goto("/bestaat-niet-xyz");
    expect(nl?.status()).toBe(404);
    // Next streams the title of a page into the document; wait for it instead of reading it at once.
    await expect(page).toHaveTitle(/Pagina niet gevonden/);
    expect(await page.title()).not.toBe(home);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    const en = await page.goto("/en/does-not-exist-xyz");
    expect(en?.status()).toBe(404);
    await expect(page).toHaveTitle(/Page not found/);
    // The first <title> is ours; the layout's is added after hydration (src/app/[lang]/not-found.tsx).
    expect(await page.locator("head title").count()).toBeLessThanOrEqual(2);
    // An unknown product is a real 404, not indexable.
    const product = await page.goto("/product/bestaat-niet-999999999");
    expect(product?.status()).toBe(404);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("search, cart and checkout are noindex without canonical or language links (WZ-2 S-11)", async ({ page }) => {
    for (const path of ["/zoeken?q=a", "/winkelwagen", "/afrekenen"]) {
      await page.goto(path);
      await expect(page.locator('meta[name="robots"]'), path).toHaveAttribute("content", /noindex/);
      await expect(page.locator('link[rel="canonical"]'), path).toHaveCount(0);
      await expect(page.locator('link[rel="alternate"]'), path).toHaveCount(0);
    }
  });

  test("pagination: a short list has none; a page past the end offers the way back (WZ-2 S-04, D-40)", async ({ page }) => {
    // The mock has fewer than 48 products per category, so only the edge cases can be seen here;
    // the window, the canonical and the noindex rules are unit-tested (tests/unit/wz2-seo.test.ts).
    await page.goto("/wonen");
    await expect(page.getByRole("navigation", { name: "Paginering" })).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/wonen$/);
    for (const bad of ["2", "99", "0", "-1", "abc"]) {
      const res = await page.goto(`/wonen?pagina=${bad}`);
      expect(res?.status(), bad).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
    await page.goto("/wonen?pagina=2");
    await expect(page.getByRole("link", { name: "Naar de laatste pagina" })).toHaveAttribute("href", "/wonen");
    // A page that does not exist is not for the index: noindex, with the canonical of the plain list.
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/wonen$/);
    // 0, negative and text are ignored: the plain list.
    await page.goto("/wonen?pagina=0");
    await expect(page.locator("article").first()).toBeVisible();
  });

  test("the quantity buttons at their limit stay focusable and say why", async ({ page }) => {
    await openFirstProduct(page);
    const less = page.getByRole("button", { name: "Eén minder" });
    await expect(less).toHaveAttribute("aria-disabled", "true");
    // Playwright counts aria-disabled as "not enabled" and would wait forever; a real user can press it.
    await less.click({ force: true });
    await expect(page.getByText("Minder dan 1 kan niet.")).toBeVisible();
  });

  test("the keyboard reaches a product card and the focus ring surrounds the whole card", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard only");
    await page.goto("/wonen");
    const link = page.locator("article a").first();
    await link.focus();
    // The ring is drawn on the link's ::after overlay, which covers the card.
    const outline = await link.evaluate((el) => getComputedStyle(el, "::after").outlineStyle);
    expect(outline).toBe("solid");
  });
});

test.describe("reflow at 320px (WCAG 1.4.10)", () => {
  test.use({ viewport: { width: 320, height: 640 } });
  for (const path of ["/", "/wonen", "/zoeken?q=stoel", "/winkelwagen", "/afrekenen"]) {
    test(`${path} has no horizontal scrolling`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width).toBeLessThanOrEqual(320);
    });
  }
  test("a product page has no horizontal scrolling", async ({ page }) => {
    await openFirstProduct(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
});

// UX-01 (WZ-3): with an item in the cart the count made the header row 404px wide on every phone (measured live
// 2026-12-14). The test above runs with an empty cart and missed it, so here the cart is filled first.
test.describe("reflow with a filled cart (WCAG 1.4.10, UX-01)", () => {
  for (const width of [320, 360, 375]) {
    test.describe(`${width}px`, () => {
      test.use({ viewport: { width, height: 800 } });
      test("the header fits on shop and checkout pages", async ({ page }) => {
        await openFirstProduct(page);
        await page.getByRole("button", { name: "In winkelwagen" }).click();
        await expect(page.getByRole("status").filter({ hasText: "Toegevoegd aan je winkelwagen" })).toBeVisible();
        for (const path of ["/", "/wonen", "/winkelwagen", "/afrekenen"]) {
          await page.goto(path);
          await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
          expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
        }
        // The count is still there, and still read out.
        await page.goto("/");
        await expect(page.getByRole("link", { name: /Winkelwagen.*aantal artikelen: 1/ })).toBeVisible();
      });
    });
  }
});

test.describe("axe: WCAG 2.x A and AA", () => {
  const pages: [string, string][] = [
    ["home", "/"],
    ["category", "/wonen"],
    ["search", "/zoeken?q=stoel"],
    ["checkout", "/afrekenen"],
  ];
  for (const [name, path] of pages) {
    test(`${name} has no violations`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
    });
  }

  test("product has no violations", async ({ page }) => {
    await openFirstProduct(page);
    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });

  test("cart with a product has no violations", async ({ page }) => {
    await openFirstProduct(page);
    await page.getByRole("button", { name: "In winkelwagen" }).click();
    await page.getByRole("link", { name: "Bekijk je winkelwagen" }).click();
    await expect(page.getByRole("list", { name: "Producten in je winkelwagen" })).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
});
