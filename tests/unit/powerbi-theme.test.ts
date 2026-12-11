// F-027 T040 (T-UI-01; FR-024, NFR-UX-07): the dashboard screens take every value from tokens, and the Power BI theme
// file is made from the same tokens, so a brand change in a profile reaches the file with no code change.
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildPowerBiTheme, runPowerBiTheme } from "../../packages/design-tokens/powerbi-theme";
import { DESIGN_TOKENS } from "../../packages/design-tokens";
import { findTokenUseProblems } from "../../scripts/check-token-use";

const DASHBOARDS = "apps/web/src/features/dashboards";
const PERSONAL_VIEWS = "apps/web/src/shared/records/personal-views";
const CATEGORIES = [1, 2, 3, 4, 5, 6, 7, 8] as const;
const light = DESIGN_TOKENS.sets.light;

describe("F-027 token use", () => {
  it("t_ui_01 the dashboard screens hold no colour, size or spacing literal", () => {
    // The count first: a missing folder would pass the lint by having nothing to read.
    expect(readdirSync(DASHBOARDS).filter((name) => name.endsWith(".tsx")).length).toBeGreaterThan(0);
    expect(findTokenUseProblems([DASHBOARDS, PERSONAL_VIEWS])).toEqual([]);
  });
});

describe("F-027 Power BI theme file", () => {
  it("t_ui_01 takes its data colours from the eight chart category tokens, in order", () => {
    expect(buildPowerBiTheme().dataColors).toEqual(CATEGORIES.map((number) => light[`color.chart.category.${number}`].value));
  });

  it("t_ui_01 takes its page, text and accent colours from the tokens", () => {
    expect(buildPowerBiTheme()).toMatchObject({
      background: light["color.surface"].value,
      foreground: light["color.text"].value,
      tableAccent: light["color.brand.primary"].value,
    });
  });

  it("t_ui_01 writes a changed brand token of a profile into the file with no code change", () => {
    const folder = mkdtempSync(join(tmpdir(), "srih-powerbi-theme-"));
    const profile = join(folder, "profile.json");
    const output = join(folder, "theme.json");
    writeFileSync(profile, JSON.stringify({ shell: { theme: { light: { "color.brand.primary": "#123456", "color.chart.category.1": "#654321" } } } }));
    try {
      expect(runPowerBiTheme(["--profile", profile, "--output", output])).toBe(0);
      const written = JSON.parse(readFileSync(output, "utf8"));
      expect(written.tableAccent).toBe("#123456");
      expect(written.dataColors[0]).toBe("#654321");
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  it("t_ui_01 writes nothing when the named profile cannot be read", () => {
    expect(runPowerBiTheme(["--profile", "no-such-profile.json"])).toBe(1);
  });
});
