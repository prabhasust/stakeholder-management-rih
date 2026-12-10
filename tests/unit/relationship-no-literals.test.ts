// F-025 T087 (TS-30; FR-024, NFR-UX-07, SC-010): the relationship screens take every colour, length and duration from tokens and
// every status colour from the one tone table.
// - F-050's token-use check finds nothing under apps/web/src/features/relationships, and finds a planted literal (so it can fail).
// - No rule in relationships.css targets a class a shared part defines: F-025 restyles no shared part (UI-01).
// - No file there names a status colour: status colours come from RELATIONSHIP_STATUS_TONES in shared/components/status-tones.ts.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { findTokenUseProblems } from "../../scripts/check-token-use";

const FEATURE = "apps/web/src/features/relationships";
const SHARED = "apps/web/src/shared";

function filesUnder(folder: string, keep: (name: string) => boolean): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    return entry.isDirectory() ? filesUnder(path, keep) : keep(entry.name) ? [path] : [];
  });
}

const classesIn = (css: string): Set<string> => new Set([...css.matchAll(/\.([a-z][a-z0-9-]*)/gi)].map((match) => match[1]));

describe("TS-30 the relationship screens use tokens and shared parts only (FR-024)", () => {
  it("nfr_ux_07 the token-use check finds no literal under the relationships folder", () => {
    expect(findTokenUseProblems([FEATURE])).toEqual([]);
  });

  it("nfr_ux_07 the same check finds a planted literal in a copy of the folder, so it can fail", () => {
    const root = mkdtempSync(join(tmpdir(), "f025-token-use-"));
    mkdirSync(join(root, "web"), { recursive: true });
    writeFileSync(join(root, "web", "Planted.css"), ".heat-cell { color: #123456; margin: 12px; }\n");
    expect(findTokenUseProblems([join(root, "web")]).map((problem) => problem.kind).sort()).toEqual(["colour", "length"]);
  });

  it("fr_024 no rule in relationships.css targets a class a shared part defines", () => {
    const shared = new Set<string>();
    for (const file of filesUnder(SHARED, (name) => name.endsWith(".css"))) for (const name of classesIn(readFileSync(file, "utf8"))) shared.add(name);
    const own = readFileSync(`${FEATURE}/relationships.css`, "utf8");
    // A class F-025 defines for itself is not a shared part's; a rule may name a shared class only to be placed beside it, never to restyle it.
    const selectors = [...own.matchAll(/(^|\})\s*([^{}@]+)\{/g)].map((match) => match[2].trim()).filter((selector) => selector !== "");
    const restyled = selectors.flatMap((selector) => [...classesIn(selector)].filter((name) => shared.has(name)).map((name) => `${selector} → .${name}`));
    expect(restyled).toEqual([]);
  });

  it("fr_024 no relationship file names a status colour or draws one of its own", () => {
    const files = filesUnder(FEATURE, (name) => /\.(tsx?|css)$/.test(name) && !name.includes(".test.") && name !== "relationship-types.ts");
    expect(files.length).toBeGreaterThan(10);
    const offenders = files.filter((file) => /--(color|component)-status|color\.status|status-tone-|#[0-9a-f]{3,8}\b/i.test(readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });
});
