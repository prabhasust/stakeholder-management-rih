// F-051 T004 (TS-02, TS-03; FR-024, FR-032, FR-033, FR-053, FR-054; SC-006, SC-013): token contract 2.1.0 holds the
// theme of design/design-system.md sections 5 to 7, in sentence case, and every new pair passes in every set.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { ContrastReportOptions } from "./contrast";
import {
  COMPONENT_TOKENS, DESIGN_TOKENS, PAIRS_LEFT_OUT, TOKEN_PAIRS, TOKEN_SET_NAMES, buildContrastReport, isSafeTokenValue, type TokenPair,
} from "./index";

const light = (name: string) => (DESIGN_TOKENS.sets.light as Record<string, { value: string }>)[name]?.value;
const pair = (foreground: string, background: string): TokenPair | undefined =>
  TOKEN_PAIRS.find((candidate) => candidate.foreground === foreground && candidate.background === background);

describe("the theme's light values (design-system.md version 2, section 6)", () => {
  it.each([
    ["color.sidebar.background", "#0E3B2E"], ["color.sidebar.hover", "#164C3C"], ["color.sidebar.text", "#E7F0EB"],
    ["color.sidebar.muted", "#A9C3B7"], ["color.sidebar.current.background", "#DCEFE3"], ["color.brand.primary", "#0E3B2E"],
    ["color.brand.light", "#DCEFE3"], ["color.brand.accent", "#F2A93B"], ["color.brand.onAccent", "#1E2A25"],
    ["color.canvas", "#F6F4EE"], ["color.surface", "#FFFFFF"], ["color.border.hairline", "#E6E2D8"], ["color.text", "#1E2A25"],
    ["color.text.muted", "#5E6862"], ["color.table.header", "#EEF0EC"], ["color.tile.background", "#E6F0EA"],
    ["color.tile.icon", "#1F5A45"], ["color.tint.good.background", "#E4EEE7"], ["color.tint.warn.background", "#FCE7B3"],
    ["color.focus.ring", "#0E3B2E"],
  ])("%s is %s", (name, value) => expect(light(name)).toBe(value));

  it.each([
    ["button.primary.case", "none"], ["button.secondary.case", "none"], ["tab.label.case", "none"], ["menu.item.case", "none"],
    ["font.weight.medium", "500"], ["font.size.body", "15px"], ["font.size.title.1", "40px"], ["font.size.title.2", "20px"],
    ["font.size.small", "14px"], ["font.size.chip", "13px"], ["font.size.number", "32px"], ["radius.card", "16px"],
    ["radius.small", "10px"], ["radius.tile", "12px"], ["focus.ring.width", "2px"], ["density.control.comfortable", "44px"],
    ["density.control.compact", "36px"], ["density.row.comfortable", "44px"], ["density.list.comfortable", "72px"],
  ])("%s is %s", (name, value) => expect(light(name)).toBe(value));

  it("has a system serif for page titles, with no font file", () => {
    expect(light("font.family.display")).toBe('ui-serif, "New York", Georgia, Cambria, "Times New Roman", serif');
  });

  it("uses the system font stack: no font file", () => {
    expect(light("font.family")).toBe('system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif');
  });

  it("accepts sentence case from a profile and refuses capitals", () => {
    expect(isSafeTokenValue("button.primary.case", "none")).toBe(true);
    expect(isSafeTokenValue("button.primary.case", "uppercase")).toBe(false);
  });

  it("refuses a profile that overrides a component token (T-51-15)", () => {
    expect(isSafeTokenValue("component.sidebar.background", "#000000")).toBe(false);
  });
});

describe("the new contrast pairs (G3 decisions 1 to 3)", () => {
  it.each([
    ["color.sidebar.text", "color.sidebar.background"], ["color.sidebar.muted", "color.sidebar.background"],
    ["color.brand.onAccent", "color.brand.accent"], ["color.sidebar.current.text", "color.sidebar.current.background"],
  ])("checks %s on %s at 4.5 to 1", (foreground, background) => {
    expect(pair(foreground, background)?.kind).toBe("text");
  });

  it.each(["color.status.good", "color.status.cooling", "color.status.risk"])("checks the white count on %s at 3 to 1", (fill) => {
    expect(pair("color.brand.onPrimary", fill)?.kind).toBe("large-text-or-interface");
  });

  it("leaves the undrawn colours and decorative dividers out, and says why", () => {
    const decorative = ["color.brand.line", "color.sidebar.rule", "color.kind.interaction", "color.kind.commitment", "color.kind.issue", "color.kind.risk", "color.border.hairline"];
    expect(PAIRS_LEFT_OUT.map((entry) => entry.token).sort()).toEqual([...decorative].sort());
    for (const entry of PAIRS_LEFT_OUT) expect(entry.reason.length).toBeGreaterThan(20);
    expect(TOKEN_PAIRS.filter((candidate) => decorative.includes(candidate.foreground))).toEqual([]);
  });

  it("passes every pair in 3 sets and 2 densities", () => {
    const failing = buildContrastReport({ profileId: null }).rows.filter((row) => !row.passes);
    expect(failing.map((row) => `${row.set}: ${row.foreground} on ${row.background} ${row.ratio}`)).toEqual([]);
  });

  it("gives every new component token a value in each set", () => {
    for (const set of TOKEN_SET_NAMES) {
      const missing = Object.values(COMPONENT_TOKENS).filter(({ ref }) => !DESIGN_TOKENS.sets[set][ref]?.value);
      expect(missing).toEqual([]);
    }
  });
});

// F-051 T031 (TS-16; FR-024, FR-054): the final check, for the second brand too, and proof that a gap would show.
describe("every themed colour has a value and passes, for both brands", () => {
  const secondBrand = JSON.parse(readFileSync("tests/fixtures/environment-profiles/second-brand.json", "utf8")) as {
    profileId: string; shell: { theme: ContrastReportOptions["overrides"] };
  };
  type Sets = Record<string, Record<string, { value: string } | undefined>>;

  /** The component colours with no value in a set. */
  const colourGaps = (sets: Sets) => TOKEN_SET_NAMES.flatMap((set) =>
    Object.values(COMPONENT_TOKENS)
      .filter(({ ref }) => ref.startsWith("color.") && !sets[set][ref]?.value)
      .map(({ ref }) => `${set}: ${ref}`));

  it("has no gap in light, dark or contrast, and finds a planted one", () => {
    expect(colourGaps(DESIGN_TOKENS.sets)).toEqual([]);
    const planted: Sets = { ...DESIGN_TOKENS.sets, dark: { ...DESIGN_TOKENS.sets.dark, "color.sidebar.text": undefined } };
    expect(colourGaps(planted)).toContain("dark: color.sidebar.text");
  });

  it("passes every pair in 3 sets and 2 densities with the second brand", () => {
    const report = buildContrastReport({ profileId: secondBrand.profileId, overrides: secondBrand.shell.theme });
    expect(new Set(report.rows.map((row) => `${row.set} ${row.density}`)).size).toBe(6);
    expect(report.rows.filter((row) => !row.passes).map((row) => `${row.set}: ${row.foreground} on ${row.background} ${row.ratio}`)).toEqual([]);
  });
});
