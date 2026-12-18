import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// WCAG 2.x A and AA rules, including the 2.1 and 2.2 additions axe knows (docs/ACCESSIBILITY.md, D-28).
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Opens the first product of the first card grid and returns its page. */
async function openFirstProduct(page: Page) {
  await page.goto("/wonen");
  await page.locator("article a").first().click();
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

  test("a card has one heading level below the page title (no jump from h1 to h3)", async ({ page }) => {
    await page.goto("/wonen");
    await expect(page.locator("article h2").first()).toBeVisible();
    await expect(page.locator("article h3")).toHaveCount(0);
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
