import { defineConfig, devices } from "@playwright/test";

// Own port, so a `pnpm dev` on 3000 is left alone.
const PORT = 3100;
// A second shop on the same build, with the scenario "many" (scripts/e2e-servers.mjs); port 3101, in the pagination tests.

/** Every secret and service blanked, for both test servers. */
function blankedEnv(port: number, distDir: string, scenario: string): Record<string, string> {
  return {
    NEXT_DIST_DIR: distDir,
    NEXT_PUBLIC_SITE_URL: `http://localhost:${port}`,
    CATALOG_SOURCE: "mock",
    CATALOG_MOCK_SCENARIO: scenario,
    CHECKOUT_ENABLED: "false",
    MOLLIE_API_KEY: "",
    SUPPLIER_API_TOKEN: "",
    SUPPLIER_BASE_URL: "",
    SUPPLIER_ORDERING: "",
    DATABASE_HOST: "",
    DATABASE_PORT: "",
    DATABASE_NAME: "",
    DATABASE_USER: "",
    DATABASE_PASSWORD: "",
    JOB_TOKEN: "",
    INDEXNOW_KEY: "",
    ADMIN_DEV_LOGIN: "false",
    // Every other key of .env.example too: Next does not overwrite a variable that is already set (even empty),
    // so these keep a developer's mail, admin and other database settings out of the test server.
    SMTP_HOST: "",
    SMTP_PORT: "",
    SMTP_USER: "",
    SMTP_PASSWORD: "",
    MAIL_FROM: "",
    MAIL_ORDERS_TO: "",
    MAIL_REDIRECT_TO: "",
    ADMIN_TOTP_KEY: "",
    ADMIN_SETUP_TOKEN: "",
    ADMIN_RECOVER_EMAIL: "",
    TEST_DATABASE_HOST: "",
    TEST_DATABASE_PORT: "",
    TEST_DATABASE_NAME: "",
    TEST_DATABASE_USER: "",
    TEST_DATABASE_PASSWORD: "",
    LIVE_DATABASE_HOST: "",
    LIVE_DATABASE_PORT: "",
    LIVE_DATABASE_NAME: "",
    LIVE_DATABASE_USER: "",
    LIVE_DATABASE_PASSWORD: "",
  };
}

/**
 * Browser tests (D-17). They run against a local production build on the mock
 * catalogue, with every secret and service blanked: variables set here win
 * over the developer's local settings file, so its database, Mollie and BigBuy
 * values are never used and no real payment or supplier call is possible.
 * `pnpm test` (Vitest) does not pick this folder up; run these with
 * `pnpm test:e2e`.
 */
export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  retries: 0,
  // The dev server compiles a page on its first visit.
  timeout: 60_000,
  expect: { timeout: 20_000 },
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Dutch visitors; the shop's default language.
    locale: "nl-NL",
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    // A production build, not `next dev`: the dev server flaked here ("Unexpected end of JSON input" overlay on
    // some first visits, different page each run) and a built shop is what visitors get. Not `pnpm build`: that
    // migrates the database first. The build goes to .next-e2e, away from a developer's own build folder. The
    // script builds once and starts two shops (3100 normal, 3101 with the scenario "many").
    command: "node scripts/e2e-servers.mjs",
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: false,
    timeout: 600_000,
    env: blankedEnv(PORT, ".next-e2e", ""),
  },
});
