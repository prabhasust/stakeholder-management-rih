// T006 part A (F-050 TS-03; FR-004, FR-006, NFR-UX-03, SC-001): the contrast report.
// A row for every used pair x 3 sets x 2 densities, each with ratio, required, passes and usedBy; allPass; no used
// pair missing and no listed pair unused; chart colours at least 3:1 on the card surface and unlike any meaning
// colour; the focus ring at least 3:1 on both surfaces; a fixture profile with a failing colour makes the script exit 1
// and name the pair.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { COMPONENT_TOKENS, DESIGN_TOKENS, PAIRS_NOT_CHECKED, TOKEN_PAIRS, TOKEN_SET_NAMES, buildContrastReport, contrastRatio, resolveColour } from "./index";
import { runContrastReport } from "./write-contrast-report";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";

const DENSITIES = ["comfortable", "compact"] as const;
const UI_CONTRACT = readFileSync("specs/050-design-system-and-modern/contracts/design-system-ui.md", "utf8");
const report = buildContrastReport({ profileId: null });

// ----- F-052 T012 (TS-04; data-model.md section 4) -----

const on = (foreground: string, ...backgrounds: string[]) => backgrounds.map((background) => `color.${foreground} on color.${background}`);
const SURFACES = ["surface", "canvas", "surface.alt"];
const TINTS = [...SURFACES, "table.header", "brand.light", "avatar.background"];
const MEANING = ["status.good", "status.steady", "status.cooling", "status.risk", "alert.overdue", "ai"];
const CHARTS = [...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `chart.category.${n}`), ...[1, 2, 3, 4, 5].map((n) => `chart.sequence.${n}`)];

const TEXT_PAIRS = [
  ...on("text.heading", ...TINTS), ...on("text", ...TINTS), ...on("text.muted", "surface", "canvas"),
  ...on("sidebar.text", "sidebar.background", "sidebar.hover"), ...on("sidebar.muted", "sidebar.background"),
  ...on("sidebar.current.text", "sidebar.current.background"), ...on("link", ...SURFACES),
  ...on("status.risk", "surface", "canvas"), ...on("brand.onPrimary", "brand.primary", "brand.dark"),
  ...on("brand.primary", "brand.light"), ...on("brand.dark", "brand.light"),
  // Owner palette (FU-F052-06): the orange primary action and its hover, and the labels of the navy summary strip.
  ...on("brand.onAccent", "brand.accent", "brand.accentHover"), ...on("brand.line", "brand.primary"),
  ...["good", "warn", "bad", "neutral"].flatMap((tone) => on(`tint.${tone}.text`, `tint.${tone}.background`)),
];
// design-system.md 0.8 and 0.9: on the dark sidebar the focus ring and the product mark take the sidebar text
// colour, so the data model's navy ring and navy mark on the sidebar are no longer drawn there.
const PART_PAIRS = [
  ...on("border", ...SURFACES), ...on("focus.ring", ...SURFACES, "brand.light"),
  ...on("sidebar.current.bar", "sidebar.current.background", "sidebar.background"),
  ...on("brand.primary", "brand.light"), ...on("tile.icon", "tile.background"),
  ...MEANING.flatMap((colour) => on(colour, "surface", "surface.alt")),
  ...["status.good", "status.cooling", "status.steady"].flatMap((colour) => on(colour, "progress.track")),
  ...CHARTS.flatMap((colour) => on(colour, "surface")),
];
/** Pairs of the base commit that no screen draws any more (data-model.md section 4, "Removed pairs"). */
const REMOVED = [
  ...on("text.muted", "surface.alt", "table.header", "brand.light", "avatar.background"),
  ...on("sidebar.current.background", "sidebar.background"),
  ...on("brand.primary", "surface", "canvas"), ...on("brand.onPrimary", "status.good", "status.cooling", "status.risk"),
  // The risk matrix is tinted (F-023), so its words are the tint pairs above.
  ...on("band.ink", "status.good", "status.cooling"), ...on("band.ink.risk", "status.risk"),
];

const named = (pair: { foreground: string; background: string }) => `${pair.foreground} on ${pair.background}`;

describe("theme version 3 pairs (F-052 FR-008, FR-018)", () => {
  const rowsOf = (kind: string) => new Set(report.rows.filter((row) => row.kind === kind).map(named));

  it("checks every text pair of the data model, and no removed pair", () => {
    expect(TEXT_PAIRS.filter((pair) => !rowsOf("text").has(pair))).toEqual([]);
    expect(report.rows.map(named).filter((pair) => REMOVED.includes(pair))).toEqual([]);
  });

  it("checks every interface part pair of the data model at 3 to 1", () => {
    expect(PART_PAIRS.filter((pair) => !rowsOf("large-text-or-interface").has(pair))).toEqual([]);
  });

  it("requires 7 to 1 of text in the contrast set, 4.5 elsewhere, and 3 of every interface part", () => {
    for (const row of report.rows) {
      const expected = row.kind !== "text" ? 3 : row.set === "contrast" ? 7 : 4.5;
      expect(row.required, `${row.set} ${named(row)}`).toBe(expected);
    }
  });

  // design-system.md 0.7 to 0.9: on the owner's dark sidebar the light bar, like the contrast one, lies wholly on its item.
  it("checks the selected-item bar against the sidebar in dark only: in light and contrast it lies on its item", () => {
    const sets = report.rows.filter((row) => named(row) === "color.sidebar.current.bar on color.sidebar.background").map((row) => row.set);
    expect([...new Set(sets)]).toEqual(["dark"]);
  });

  it("lists what it does not check, with the reason", () => {
    const listed = report.notChecked.map((entry) => `${named(entry)}${entry.set ? ` (${entry.set})` : ""}: ${entry.reason}`);
    for (const expected of [
      "color.border.hairline on color.surface: decorative", "color.border.hairline on color.canvas: decorative",
      "color.sidebar.rule on color.sidebar.background: decorative",
      "color.sidebar.current.background on color.sidebar.background: decorative",
      "color.focus.ring on color.sidebar.current.background: not-drawn",
      "color.sidebar.current.bar on color.sidebar.background (contrast): not-drawn",
      "color.sidebar.current.bar on color.sidebar.background (light): not-drawn",
      "color.status.risk on color.surface.alt: not-drawn",
    ]) expect(listed).toContain(expected);
    const undrawn = ["band.ink", "band.ink.risk", "kind.interaction", "kind.commitment", "kind.issue", "kind.risk"];
    for (const name of undrawn) expect(report.notChecked.some((entry) => entry.foreground === `color.${name}` && entry.reason === "not-drawn"), name).toBe(true);
    expect(report.notChecked.some((entry) => entry.reason === "disabled-exempt")).toBe(true);
    for (const entry of report.notChecked) expect(entry.note.length).toBeGreaterThan(20);
    expect(report.notChecked).toEqual(PAIRS_NOT_CHECKED);
  });

  it("gives the bar the colour the apply step gives it, for a profile that sets only the accent (T-52-03)", () => {
    const overrides = { light: { "color.brand.accent": "#102030" } };
    const written = new Map<string, string>();
    const target = { style: { setProperty: (name: string, value: string) => written.set(name, value) } } as unknown as HTMLElement;
    applyTokens("light", overrides, target);
    expect(written.get("--color-sidebar-current-bar")).toBe(resolveColour("light", "color.sidebar.current.bar", overrides));
    const row = buildContrastReport({ profileId: "accent", overrides }).rows
      .find((candidate) => candidate.set === "light" && named(candidate) === "color.sidebar.current.bar on color.sidebar.current.background")!;
    expect(row.ratio).toBe(contrastRatio("#102030", DESIGN_TOKENS.sets.light["color.sidebar.current.background"].value));
  });
});

describe("the report holds a row for every used pair", () => {
  it("has one row per pair x its sets x 2 densities, each with ratio, required, passes and usedBy", () => {
    const sets = TOKEN_PAIRS.reduce((total, pair) => total + (pair.sets ?? TOKEN_SET_NAMES).length, 0);
    expect(report.rows).toHaveLength(sets * DENSITIES.length);
    for (const row of report.rows) {
      expect(typeof row.ratio).toBe("number");
      expect([3, 4.5, 7]).toContain(row.required);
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
    // F-051 and F-052: a colour in no pair is listed with its reason instead (report `notChecked`).
    const decorative = new Set<string>(PAIRS_NOT_CHECKED.map((entry) => entry.foreground));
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
