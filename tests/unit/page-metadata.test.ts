// The layout has no default title or description (WZ-5 T-7), so a page without its own would get an empty title.
// Every page under src/app/[lang] must therefore set its own metadata.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return pages(path);
    return name === "page.tsx" ? [path] : [];
  });
}

describe("every shop page sets its own metadata", () => {
  const files = pages(join(process.cwd(), "src", "app", "[lang]"));

  it("finds the pages", () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it.each(files.map((f) => [f.slice(f.indexOf("src")).replaceAll("\\", "/"), f]))("%s", (_name, file) => {
    expect(readFileSync(file, "utf-8")).toMatch(/export (async )?function generateMetadata|export const metadata\b/);
  });
});
