import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Pagination (WZ-2 S-04, D-40) on the second test shop: the same mock with CATALOG_MOCK_SCENARIO=many, where
// Wonen has 90 products, so two pages of 48 (playwright.config.ts). The window, canonical and noindex rules are
// also unit-tested (tests/unit/wz2-seo.test.ts).

const MANY = "http://localhost:3101";
test.use({ baseURL: MANY });

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test.describe("pagination on a category with more than 48 products", () => {
  test("page 1 shows 48 cards and a navigation to page 2", async ({ page }) => {
    await page.goto("/wonen");
    await expect(page.locator("article")).toHaveCount(48);
    const nav = page.getByRole("navigation", { name: "Paginering" });
    await expect(nav).toBeVisible();
    await expect(nav.getByText("Pagina 1 van 2")).toBeVisible();
    await expect(nav.locator('[aria-current="page"]')).toHaveText("1");
    await expect(nav.getByRole("link", { name: "Vorige" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Volgende" })).toHaveAttribute("href", "/wonen?pagina=2");
    await expect(page.getByRole("status").filter({ hasText: "pagina 1 van 2" })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/wonen$/);
  });

  test("next and previous lead to page 2 and back, with their own canonical", async ({ page }) => {
    await page.goto("/wonen");
    await page.getByRole("navigation", { name: "Paginering" }).getByRole("link", { name: "Volgende" }).click();
    await expect(page).toHaveURL(/\/wonen\?pagina=2$/);
    await expect(page.locator("article")).toHaveCount(42); // 90 - 48
    const nav = page.getByRole("navigation", { name: "Paginering" });
    await expect(nav.locator('[aria-current="page"]')).toHaveText("2");
    await expect(nav.getByRole("link", { name: "Volgende" })).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/wonen\?pagina=2$/);
    await expect(page).toHaveTitle(/Wonen — pagina 2/);
    await expect(page.locator("main h1")).toHaveCount(1);
    await nav.getByRole("link", { name: "Vorige" }).click();
    await expect(page).toHaveURL(/\/wonen$/);
  });

  test("every link of the navigation is at least 44 px and reachable with Tab", async ({ page }) => {
    await page.goto("/wonen");
    const nav = page.getByRole("navigation", { name: "Paginering" });
    for (const link of await nav.getByRole("link").all()) {
      const box = await link.boundingBox();
      expect(box?.width, await link.innerText()).toBeGreaterThanOrEqual(44);
      expect(box?.height, await link.innerText()).toBeGreaterThanOrEqual(44);
    }
    const next = nav.getByRole("link", { name: "Volgende" });
    // From the last filter control to the end of the page, the keyboard passes the card links and then the navigation.
    await page.locator("article a").last().focus();
    for (let i = 0; i < 6 && !(await next.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press("Tab");
    await expect(next).toBeFocused();
  });

  test("a page beyond the last is noindex,follow with the canonical of page 1", async ({ page }) => {
    const res = await page.goto("/wonen?pagina=3");
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("link", { name: "Naar de laatste pagina" })).toHaveAttribute("href", "/wonen?pagina=2");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/wonen$/);
  });

  test("a sorted or filtered page 2 is noindex with the plain canonical", async ({ page }) => {
    await page.goto("/wonen?pagina=2&sort=price-asc");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/wonen$/);
  });

  for (const path of ["/wonen", "/wonen?pagina=2"]) {
    test(`${path} has no axe violations`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("navigation", { name: "Paginering" })).toBeVisible();
      const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
    });
  }
});
