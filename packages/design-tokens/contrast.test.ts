// T006 part A (F-050 TS-03; FR-004, FR-006, NFR-UX-03, SC-001): the contrast report.
// A row for every used pair x 3 sets x 2 densities, each with ratio, required, passes and usedBy; allPass; no used
// pair missing and no listed pair unused; chart colours at least 3:1 on the card surface and unlike any meaning
// colour; the focus ring at least 3:1 on both surfaces; a fixture profile with a failing colour makes the script exit 1
// and name the pair.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { COMPONENT_TOKENS, DESIGN_TOKENS, PAIRS_LEFT_OUT, TOKEN_PAIRS,TOKEN_SET_NAMES, buildContrastReport, contrastRatio } from "./index";
import { runContrastReport } from "./write-contrast-report";

const DENSITIES = ["comfortable", "compact"] as const;
const UI_CONTRACT = readFileSync("specs/050-design-system-and-modern/contracts/design-system-ui.md", "utf8");
const report = buildContrastReport({ profileId: null });

describe("the report holds a row for every used pair", () => {
  it("has one row per pair x 3 sets x 2 densities, each with ratio, required, passes and usedBy", () => {
    expect(report.rows).toHaveLength(TOKEN_PAIRS.length * TOKEN_SET_NAMES.length * DENSITIES.length);
    for (const row of report.rows) {
      expect(typeof row.ratio).toBe("number");
      expect([3, 4.5]).toContain(row.required);
      expect(typeof row.passes).toBe("boolean");
      expect(row.usedBy.length, `${row.foreground} on ${row.background}`).toBeGreaterThan(0);
    }
  });

  it("names, in usedBy, only ids that design-system-ui.md defines", () => {
    const ids = new Set(report.rows.flatMap((row) => row.usedBy));
    const unknown = [...ids].filter((id) => !UI_CONTRACT.includes(id));
    expect(unknown).toEqual([]);
  });

  it("passes every pair: allPass is true", () => {
    expect(report.rows.filter((row) => !row.passes).map((row) => `${row.set}/${row.density}: ${row.foreground} on ${row.background} ${row.ratio}:1`)).toEqual([]);
    expect(report.allPass).toBe(true);
  });

  it("finds 0 colour component tokens whose semantic token is in no pair, and 0 listed pairs no component or primitive uses", () => {
    const inPairs = new Set(TOKEN_PAIRS.flatMap((pair) => [pair.foreground, pair.background]));
    const colourRefs = [...new Set(Object.values(COMPONENT_TOKENS).map((token) => token.ref))].filter((ref) => ref.startsWith("color.") && !ref.startsWith("color.chart."));
    // F-051: the decorative colours are listed with their reason instead of in a pair (G3 decision 1).
    const decorative = new Set<string>(PAIRS_LEFT_OUT.map((entry) => entry.token));
    expect(colourRefs.filter((ref) => !inPairs.has(ref as never) && !decorative.has(ref))).toEqual([]);
    expect(TOKEN_PAIRS.filter((pair) => pair.usedBy.length === 0)).toEqual([]);
  });
});

describe("chart colours and the focus ring (FR-006)", () => {
  const charts = (set: (typeof TOKEN_SET_NAMES)[number]) =>
    Object.keys(DESIGN_TOKENS.sets[set]).filter((name) => name.startsWith("color.chart.")) as Array<keyof (typeof DESIGN_TOKENS.sets)[typeof set]>;

  it("each chart colour is at least 3:1 on the card surface", () => {
    for (const set of TOKEN_SET_NAMES) {
      const surface = DESIGN_TOKENS.sets[set]["color.surface"].value;
      for (const name of charts(set)) expect(contrastRatio(DESIGN_TOKENS.sets[set][name].value, surface), `${set} ${String(name)}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("equals no status, overdue, sensitivity or AI colour", () => {
    for (const set of TOKEN_SET_NAMES) {
      const meaning = ["color.status.good", "color.status.steady", "color.status.cooling", "color.status.risk", "color.alert.overdue", "color.ai"] as const;
      const meaningValues = new Set(meaning.map((name) => DESIGN_TOKENS.sets[set][name].value.toLowerCase()));
      for (const name of charts(set)) expect(meaningValues.has(DESIGN_TOKENS.sets[set][name].value.toLowerCase()), `${set} ${String(name)}`).toBe(false);
    }
  });

  it("the focus ring is at least 3:1 on both surfaces in every set", () => {
    for (const set of TOKEN_SET_NAMES) {
      const ring = DESIGN_TOKENS.sets[set]["color.focus.ring"].value;
      for (const surface of ["color.surface", "color.surface.alt"] as const) expect(contrastRatio(ring, DESIGN_TOKENS.sets[set][surface].value), `${set} on ${surface}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("npm run tokens:contrast with a profile", () => {
  it("exits 1 and names the pair when a profile colour fails", () => {
    const folder = mkdtempSync(join(tmpdir(), "f050-contrast-"));
    const profile = join(folder, "failing.json");
    writeFileSync(profile, JSON.stringify({ profileId: "failing-fixture", shell: { theme: { light: { "color.text": "#F2F4F6" } } } }));
    const output = join(folder, "report.json");
    const written: string[] = [];
    const original = process.stderr.write.bind(process.stderr);
    process.stderr.write = ((text: string) => { written.push(String(text)); return true; }) as typeof process.stderr.write;
    let code: number;
    try {
      code = runContrastReport(["--profile", profile, "--output", output]);
    } finally {
      process.stderr.write = original;
    }
    expect(code).toBe(1);
    expect(written.join("")).toContain("color.text");
    expect(JSON.parse(readFileSync(output, "utf8")).allPass).toBe(false);
  });
});
