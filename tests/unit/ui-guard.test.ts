// Guards for the shop's UI rules that a browser would only show later (WZ-1, P3-7):
// they read the source, so a reverted fix fails here without a browser.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const css = readFileSync(join(root, "src/app/globals.css"), "utf8");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(tsx|ts)$/.test(name) ? [path] : [];
  });
}
const files = sourceFiles(join(root, "src")).map((path) => ({ path, text: readFileSync(path, "utf8") }));

describe("typography classes", () => {
  it("every text-* size class in src exists as a token in globals.css", () => {
    const used = new Set<string>();
    for (const f of files) for (const m of f.text.matchAll(/\btext-(display|h\d|body-sm|body|label|price)\b/g)) used.add(m[1]!);
    expect(used.size).toBeGreaterThan(0);
    // text-h3 once was used without a token: Tailwind then generates nothing and the heading is body size (P1-2).
    const missing = [...used].filter((name) => !new RegExp(`--text-${name}:`).test(css));
    expect(missing).toEqual([]);
  });

  it("label text is at least 14px (docs/SCHERMEN.md)", () => {
    const px = Number(/--text-label:\s*(\d+)px/.exec(css)?.[1]);
    expect(px).toBeGreaterThanOrEqual(14);
  });
});

describe("focus", () => {
  it("outline-none only with a visible replacement, or on a programmatic focus target", () => {
    const offenders: string[] = [];
    for (const f of files) {
      for (const m of f.text.matchAll(/outline-none/g)) {
        const around = f.text.slice(Math.max(0, m.index! - 400), m.index! + 400);
        const replaced = around.includes("after:outline-[var(--focus)]") || around.includes("tabIndex={-1}");
        if (!replaced) offenders.push(`${f.path.replace(root, "")}:${f.text.slice(0, m.index!).split("\n").length}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("the product card ring sits on the whole card (after: overlay), as on the hero", () => {
    const card = readFileSync(join(root, "src/components/catalog/ProductCard.tsx"), "utf8");
    expect(card).toContain("focus-visible:after:outline");
    expect(card).toContain("after:inset-0");
  });
});

describe("messages", () => {
  it("nl and en have the same keys", () => {
    const keys = (value: unknown, prefix = ""): string[] =>
      value && typeof value === "object" ? Object.entries(value).flatMap(([k, v]) => keys(v, `${prefix}${k}.`)) : [prefix];
    const nl = JSON.parse(readFileSync(join(root, "messages/nl.json"), "utf8"));
    const en = JSON.parse(readFileSync(join(root, "messages/en.json"), "utf8"));
    expect(keys(en).sort()).toEqual(keys(nl).sort());
  });
});
