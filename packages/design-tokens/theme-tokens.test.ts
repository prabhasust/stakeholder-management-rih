// F-051 T004 and F-052 T010 (TS-02, TS-03; FR-001 to FR-003, FR-006, FR-007, FR-010, FR-015): token contract 2.2.0
// holds theme version 3 (F-052 data-model.md sections 1 and 2), in sentence case, and every pair passes in every set.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { ContrastReportOptions } from "./contrast";
import {
  COMPONENT_TOKENS, DESIGN_TOKENS, TOKEN_PAIRS, TOKEN_SET_NAMES, buildContrastReport, isSafeTokenValue, resolveColour,
  type TokenPair, type TokenSetName,
} from "./index";

const valueOf = (set: TokenSetName, name: string) => (DESIGN_TOKENS.sets[set] as Record<string, { value: string }>)[name]?.value;
const light = (name: string) => valueOf("light", name);
const pair = (foreground: string, background: string): TokenPair | undefined =>
  TOKEN_PAIRS.find((candidate) => candidate.foreground === foreground && candidate.background === background);

/** data-model.md 1.1 to 1.5: role, light, dark, contrast. */
const VERSION_3: ReadonlyArray<readonly [string, string, string, string]> = [
  ["color.text.heading", "#405473", "#E4E9F2", "#FFFFFF"], ["color.text", "#5D6D83", "#C3CCDB", "#FFFFFF"],
  ["color.text.muted", "#667085", "#A3AEC1", "#E6E6E6"],
  ["color.canvas", "#F6F8FB", "#111620", "#000000"], ["color.surface", "#FFFFFF", "#1A2130", "#000000"],
  ["color.surface.alt", "#EDF0F6", "#232B3C", "#0A0A0A"], ["color.border.hairline", "#D9E3EE", "#333D52", "#8C8C8C"],
  ["elevation.1", "0 0 0 1px #D9E3EE", "0 0 0 1px #333D52", "none"], ["color.border", "#7A8499", "#7C879D", "#FFFFFF"],
  ["color.table.header", "#ECEFF5", "#232B3C", "#0A0A0A"], ["color.avatar.background", "#EBEEF5", "#2F394E", "#262626"],
  ["color.brand.primary", "#20365D", "#A9BCEB", "#FFFF66"], ["color.brand.onPrimary", "#FFFFFF", "#101A33", "#000000"],
  ["color.brand.dark", "#1C2745", "#C3D1F2", "#FFD400"], ["color.brand.light", "#E8EFF8", "#26334D", "#1F1F00"],
  ["color.brand.line", "#CCD9EB", "#1C2745", "#000000"], ["color.link", "#28375D", "#A9BCEB", "#8CD9FF"],
  ["color.focus.ring", "#28375D", "#A9BCEB", "#FFFF66"], ["color.brand.accent", "#F47721", "#E3A081", "#FFC857"],
  ["color.brand.accentHover", "#E0661A", "#EDB79E", "#FFD98A"], ["color.brand.onAccent", "#141C4E", "#101A33", "#000000"],
  ["color.sidebar.background", "#8491A5", "#151C29", "#000000"], ["color.sidebar.text", "#091D3C", "#C3CCDB", "#FFFFFF"],
  ["color.sidebar.muted", "#1C263B", "#A3AEC1", "#E6E6E6"], ["color.sidebar.hover", "#8D9AAE", "#1F2839", "#262626"],
  ["color.sidebar.rule", "#727F93", "#2A3346", "#8C8C8C"], ["color.sidebar.current.background", "#DDEAF8", "#26334D", "#FFFF66"],
  ["color.sidebar.current.text", "#405473", "#E4E9F2", "#000000"], ["color.sidebar.current.bar", "#D35D0E", "#E3A081", "#000000"],
  ["color.tile.background", "#EDF0F6", "#2A3346", "#000000"], ["color.tile.icon", "#465469", "#C3CCDB", "#FFFF66"],
  ["color.tint.good.background", "#EDF0F6", "#2A3346", "#000000"], ["color.tint.good.text", "#465469", "#D5DCE8", "#66FF8C"],
  ["color.tint.neutral.background", "#EDF0F6", "#2A3346", "#000000"], ["color.tint.neutral.text", "#465469", "#D5DCE8", "#FFFFFF"],
  ["color.tint.warn.background", "#FBF1D7", "#3A2D14", "#000000"], ["color.tint.warn.text", "#6B4A0B", "#F6D29B", "#FFC857"],
  ["color.status.good", "#53955B", "#7CC686", "#66FF8C"], ["color.status.cooling", "#B07D36", "#F5BC66", "#FFC857"],
  ["color.status.steady", "#7F8895", "#9BA6B6", "#CCE0F5"], ["color.progress.track", "#E8EEF2", "#232B3C", "#0A0A0A"],
  ["color.band.ink", "#000000", "#101A33", "#000000"], ["color.band.ink.risk", "#FFFFFF", "#101A33", "#000000"],
  // Kept exactly as before (FR-007).
  ["color.status.risk", "#C93B3A", "#FF8A80", "#FF9494"], ["color.alert.overdue", "#8E1B1B", "#FF9E9E", "#FFB3B3"],
  ["color.ai", "#5B4B9A", "#B8A9F0", "#D9CCFF"], ["color.tint.bad.background", "#FCEBEB", "#3D1818", "#000000"],
  ["color.tint.bad.text", "#791F1F", "#F7BDBD", "#FF9494"],
];

const INTERFACE_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

describe("theme version 3 values (F-052 data-model.md section 1)", () => {
  // The contrast column is the base commit's for every role that existed there (FR-010).
  it.each(VERSION_3)("%s", (name, lightValue, darkValue, contrastValue) => {
    expect([valueOf("light", name), valueOf("dark", name), valueOf("contrast", name)]).toEqual([lightValue, darkValue, contrastValue]);
  });

  it.each([
    ["button.primary.case", "none"], ["button.secondary.case", "none"], ["tab.label.case", "none"], ["menu.item.case", "none"],
    ["font.weight.medium", "500"], ["font.size.body", "12px"], ["font.size.title.1", "18px"], ["font.size.title.2", "13px"],
    ["font.size.title.3", "12px"], ["font.size.small", "11px"], ["font.size.chip", "11px"], ["font.size.number", "20px"],
    ["font.size.input.touch", "16px"], ["radius.card", "16px"],
    ["radius.small", "10px"], ["radius.tile", "12px"], ["focus.ring.width", "2px"], ["density.control.comfortable", "44px"],
    ["density.control.compact", "36px"], ["density.row.comfortable", "44px"], ["density.list.comfortable", "72px"],
  ])("%s is %s in every set", (name, value) => {
    for (const set of TOKEN_SET_NAMES) expect(valueOf(set, name), set).toBe(value);
  });

  it("holds no serif family: titles use the interface stack, with no font file (FR-002)", () => {
    expect(light("font.family")).toBe(INTERFACE_STACK);
    expect(light("font.family.display")).toBe(INTERFACE_STACK);
  });

  it.each([
    ["component.button.primary.background", "color.brand.accent"], ["component.button.primary.background-dark", "color.brand.accentHover"],
    ["component.button.primary.foreground", "color.brand.onAccent"], ["component.button.secondary.foreground", "color.text.heading"],
    ["component.title.text", "color.text.heading"], ["component.avatar.text", "color.text.heading"],
    ["component.sidebar.current.bar", "color.sidebar.current.bar"], ["component.mark.text", "color.brand.primary"],
    ["component.nav.current.background", "color.sidebar.current.background"],
    ["component.type.page-title.weight", "font.weight.medium"], ["component.type.heading.weight", "font.weight.medium"],
    ["component.type.label.size", "font.size.body"], ["component.type.meta.size", "font.size.small"],
    ["component.type.meta.weight", "font.weight.regular"], ["component.type.input.touch", "font.size.input.touch"],
    ["component.progress.track", "color.progress.track"],
  ])("%s takes %s (data-model.md section 2)", (name, ref) => expect(COMPONENT_TOKENS[name]?.ref).toBe(ref));

  // F-023's risk matrix is tinted, not banded, so nothing draws the band inks.
  it("gives no component the band inks", () => {
    expect(Object.keys(COMPONENT_TOKENS).filter((name) => name.startsWith("component.band."))).toEqual([]);
  });
});

// FR-015, ADR-F052-01: one rule decides a colour, used by the apply step and the contrast report.
describe("resolveColour: the selected-item bar follows a profile's accent", () => {
  const bar = (overrides: Record<string, string>) => resolveColour("light", "color.sidebar.current.bar", { light: overrides });

  it("takes the accent when the profile sets only the accent", () => {
    expect(bar({ "color.brand.accent": "#112233" })).toBe("#112233");
  });

  it("takes the profile's own bar when it sets both", () => {
    expect(bar({ "color.brand.accent": "#112233", "color.sidebar.current.bar": "#445566" })).toBe("#445566");
  });

  it("takes the package value when the profile sets neither, or sets something unsafe", () => {
    expect(bar({})).toBe("#D35D0E");
    expect(bar({ "color.brand.accent": "url(x)" })).toBe("#D35D0E");
    expect(resolveColour("contrast", "color.sidebar.current.bar", {})).toBe("#000000");
  });
});

describe("what a profile may set", () => {

  it("accepts sentence case from a profile and refuses capitals", () => {
    expect(isSafeTokenValue("button.primary.case", "none")).toBe(true);
    expect(isSafeTokenValue("button.primary.case", "uppercase")).toBe(false);
  });

  it("refuses a profile that overrides a component token (T-51-15)", () => {
    expect(isSafeTokenValue("component.sidebar.background", "#000000")).toBe(false);
  });

  it("refuses a text size, whatever its value (F-052 FR-027)", () => {
    expect(isSafeTokenValue("font.size.body", "12px")).toBe(false);
    expect(isSafeTokenValue("font.size.input.touch", "16px")).toBe(false);
  });
});

describe("the new contrast pairs (G3 decisions 1 to 3)", () => {
  it.each([
    ["color.sidebar.text", "color.sidebar.background"], ["color.sidebar.muted", "color.sidebar.background"],
    ["color.sidebar.current.text", "color.sidebar.current.background"],
  ])("checks %s on %s as text", (foreground, background) => {
    expect(pair(foreground, background)?.kind).toBe("text");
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
