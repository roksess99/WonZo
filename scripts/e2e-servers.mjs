#!/usr/bin/env node
// The servers of the browser tests (playwright.config.ts): one production build, started twice: the normal shop on
// 3100 and, on 3101, the same build with CATALOG_MOCK_SCENARIO=many (the fixtures repeated, so a category has more
// than one page of 48; only the pagination tests use it). One build and one folder, so nothing else changes in the
// project (a second build folder makes Next rewrite tsconfig.json). The scenario is read when the server starts,
// not at build time, and never set in production.

import { spawn, spawnSync } from "node:child_process";

const MAIN = 3100;
const MANY = 3101;
const shell = process.platform === "win32";

const build = spawnSync("pnpm", ["exec", "next", "build", "--webpack"], { stdio: "inherit", env: process.env, shell });
if (build.status !== 0) process.exit(build.status ?? 1);

const start = (port, scenario, stdio) =>
  spawn("pnpm", ["exec", "next", "start", "--port", String(port)], {
    stdio,
    shell,
    env: { ...process.env, CATALOG_MOCK_SCENARIO: scenario, NEXT_PUBLIC_SITE_URL: `http://localhost:${port}` },
  });

const many = start(MANY, "many", "ignore");
const stop = () => {
  many.kill();
  process.exit(0);
};
process.on("SIGTERM", stop);
process.on("SIGINT", stop);

// The "many" shop must answer before the main one starts: Playwright only waits for the main address.
for (let i = 0; i < 120; i++) {
  try {
    if ((await fetch(`http://localhost:${MANY}/`)).ok) break;
  } catch {
    // not up yet
  }
  await new Promise((r) => setTimeout(r, 500));
}
const main = start(MAIN, "", "inherit");
main.on("exit", (code) => {
  many.kill();
  process.exit(code ?? 0);
});
