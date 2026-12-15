// F-035 T073 (TS-26; FR-027, NFR-UX-07, SC-010): the activity screens and the feed parts take every colour, length and duration from
// tokens, and restyle no shared part.
// - F-050's token-use check finds nothing under the activity folder or the shared feed folder, and finds a planted literal (so it can fail).
// - No rule in the activity or feed style sheets targets a class that another shared part defines (UI-01): they place and
//   compose shared parts, they never restyle them.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { findTokenUseProblems } from "../../scripts/check-token-use";

const FEATURE = "apps/web/src/features/activity";
const FEED_PARTS = "apps/web/src/shared/feed";
const SHARED = "apps/web/src/shared";

function filesUnder(folder: string, keep: (name: string) => boolean): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    return entry.isDirectory() ? filesUnder(path, keep) : keep(entry.name) ? [path] : [];
  });
}

const classesIn = (css: string): Set<string> => new Set([...css.matchAll(/\.([a-z][a-z0-9-]*)/gi)].map((match) => match[1]));

describe("TS-26 the activity screens use tokens and shared parts only (FR-027)", () => {
  it("nfr_ux_07 the token-use check finds no literal under the activity folder or the feed parts", () => {
    expect(findTokenUseProblems([FEATURE, FEED_PARTS])).toEqual([]);
  });

  it("nfr_ux_07 the same check finds a planted literal in a copy of the folder, so it can fail", () => {
    const root = mkdtempSync(join(tmpdir(), "f035-token-use-"));
    mkdirSync(join(root, "web"), { recursive: true });
    writeFileSync(join(root, "web", "Planted.css"), ".feed-cell { color: #123456; margin: 12px; }\n");
    expect(findTokenUseProblems([join(root, "web")]).map((problem) => problem.kind).sort()).toEqual(["colour", "length"]);
  });

  it("fr_027 no rule in the activity or feed style sheets targets a class another shared part defines", () => {
    // The classes of the shared parts other than the feed's own (the feed parts define their own classes).
    const others = new Set<string>();
    for (const file of filesUnder(SHARED, (name) => name.endsWith(".css")).filter((file) => !file.startsWith(FEED_PARTS))) {
      for (const name of classesIn(readFileSync(file, "utf8"))) others.add(name);
    }
    const sheets = [...filesUnder(FEATURE, (name) => name.endsWith(".css")), ...filesUnder(FEED_PARTS, (name) => name.endsWith(".css"))];
    expect(sheets.length).toBeGreaterThan(0);
    // The feed's own sheets may share a class name with another sheet only by defining it themselves; those names are not "targeted".
    const own = new Set<string>();
    for (const file of sheets) for (const name of classesIn(readFileSync(file, "utf8"))) own.add(name);
    const restyled = sheets.flatMap((file) => {
      // Comments are dropped first: a file name in a comment ("ui.md") is not a class.
      const selectors = [...readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(^|\})\s*([^{}@]+)\{/g)].map((match) => match[2].trim()).filter((selector) => selector !== "");
      return selectors.flatMap((selector) => [...classesIn(selector)].filter((name) => others.has(name)).map((name) => `${file}: ${selector} → .${name}`));
    });
    expect(restyled).toEqual([]);
    expect(own.size).toBeGreaterThan(0);
  });
});
