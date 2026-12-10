// F-010 FR-019, NFR-UX-03, SC-005: every token pair meets WCAG 2.1 AA, and the report says so.
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { compileJsonSchema, F010_CONTRACT_FOLDER } from "../../helpers/contract-validator";
import { buildContrastReport, contrastRatio, TOKEN_PAIRS } from "../../../packages/design-tokens";
import { runContrastReport } from "../../../packages/design-tokens/write-contrast-report";

describe("contrastRatio (WCAG 2.1 relative luminance)", () => {
  it("is 21 for black on white and 1 for a colour on itself", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBe(21);
    expect(contrastRatio("#777777", "#777777")).toBe(1);
  });

  it("does not depend on which colour is the foreground", () => {
    expect(contrastRatio("#1F2933", "#FFFFFF")).toBe(contrastRatio("#FFFFFF", "#1F2933"));
  });

  it("rounds down to two decimals, so a rounded value never passes a pair that fails", () => {
    // #777777 on white is 4.478:1. Rounded to nearest it is 4.48; rounded down it is 4.47. Neither reaches 4.5.
    expect(contrastRatio("#777777", "#FFFFFF")).toBe(4.47);
  });
});

describe("the nine token pairs of data-model.md 2.3", () => {
  // F-050 (CR-F050-01 B) keeps F-010's pairs first. F-052 removes one: secondary text is no longer drawn on a tint.
  it("still lists the eight F-010 pairs that are drawn first, six as text and two as interface", () => {
    const first = TOKEN_PAIRS.slice(0, 8);
    expect(first.filter((pair) => pair.kind === "text")).toHaveLength(6);
    expect(first.filter((pair) => pair.kind === "large-text-or-interface")).toHaveLength(2);
    expect(TOKEN_PAIRS.length).toBeGreaterThan(8);
  });

  it("passes every pair in every value set with the package values", () => {
    const report = buildContrastReport({ profileId: null });
    // One row per pair per set per density; F-052 checks one pair in light and dark only.
    const sets = TOKEN_PAIRS.reduce((total, pair) => total + (pair.sets?.length ?? 3), 0);
    expect(report.rows).toHaveLength(sets * 2);
    const failing = report.rows.filter((row) => !row.passes);
    expect(failing, JSON.stringify(failing)).toEqual([]);
    expect(report.allPass).toBe(true);
  });

  it("requires 4.5:1 for text (7:1 in the contrast set) and 3:1 for large text and interface parts", () => {
    const report = buildContrastReport({ profileId: null });
    for (const row of report.rows) expect(row.required).toBe(row.kind !== "text" ? 3 : row.set === "contrast" ? 7 : 4.5);
  });
});

describe("the button background token (FR-019)", () => {
  it("is color.brand.primary when white text on it passes", () => {
    expect(buildContrastReport({ profileId: null, overrides: { light: { "color.brand.primary": "#3F5B73" } } }).buttonBackgroundToken).toBe("color.brand.primary");
  });

  it("is color.brand.dark when white text on color.brand.primary fails", () => {
    expect(buildContrastReport({ profileId: null, overrides: { light: { "color.brand.primary": "#9DB4C8" } } }).buttonBackgroundToken).toBe("color.brand.dark");
  });
});

describe("a profile override", () => {
  it("reports passes false for a deliberately low-contrast colour", () => {
    const report = buildContrastReport({ profileId: "low", overrides: { light: { "color.text": "#EEEEEE" } } });
    expect(report.allPass).toBe(false);
    expect(report.rows.some((row) => row.set === "light" && row.foreground === "color.text" && !row.passes)).toBe(true);
    expect(report.generatedFrom.profileId).toBe("low");
  });
});

describe("runContrastReport (npm run tokens:contrast)", () => {
  const folder = mkdtempSync(join(tmpdir(), "srih-contrast-"));

  it("writes a report that validates against contrast-report.schema.json and returns 0 when every pair passes", () => {
    const output = join(folder, "pass.json");
    expect(runContrastReport(["--output", output])).toBe(0);
    expect(existsSync(output)).toBe(true);
    const validate = compileJsonSchema("contrast-report.schema.json", F010_CONTRACT_FOLDER);
    expect(validate(JSON.parse(readFileSync(output, "utf8")))).toBe(true);
  });

  it("returns non-zero, and still writes the report, for a profile with a low-contrast override", () => {
    const profile = join(folder, "low-contrast-profile.json");
    writeFileSync(profile, JSON.stringify({ profileId: "low-contrast", shell: { theme: { light: { "color.text": "#EEEEEE" } } } }));
    const output = join(folder, "fail.json");
    expect(runContrastReport(["--profile", profile, "--output", output])).not.toBe(0);
    expect(JSON.parse(readFileSync(output, "utf8")).allPass).toBe(false);
  });

  it("checks the overrides of the second-brand fixture and writes a report for the new values", () => {
    const output = join(folder, "second-brand.json");
    expect(runContrastReport(["--profile", "tests/fixtures/environment-profiles/second-brand.json", "--output", output])).toBe(0);
    expect(JSON.parse(readFileSync(output, "utf8")).generatedFrom.profileId).toBe("fixture-simulated");
  });

  it("writes to test-results/contrast-report.json by default", () => {
    expect(readFileSync("packages/design-tokens/write-contrast-report.ts", "utf8")).toContain("test-results/contrast-report.json");
  });
});
