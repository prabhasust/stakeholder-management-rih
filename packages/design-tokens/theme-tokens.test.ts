// F-051 T004 (TS-02, TS-03; FR-024, FR-032, FR-033, FR-053, FR-054; SC-006, SC-013): token contract 2.1.0 holds the
// theme of design/design-system.md sections 5 to 7, in sentence case, and every new pair passes in every set.
import { describe, expect, it } from "vitest";
import {
  COMPONENT_TOKENS, DESIGN_TOKENS, PAIRS_LEFT_OUT, TOKEN_PAIRS, TOKEN_SET_NAMES, buildContrastReport, isSafeTokenValue, type TokenPair,
} from "./index";

const light = (name: string) => (DESIGN_TOKENS.sets.light as Record<string, { value: string }>)[name]?.value;
const pair = (foreground: string, background: string): TokenPair | undefined =>
  TOKEN_PAIRS.find((candidate) => candidate.foreground === foreground && candidate.background === background);

describe("the theme's light values (design-system.md section 6)", () => {
  it.each([
    ["color.brand.primary", "#0F6E56"], ["color.brand.dark", "#085041"], ["color.brand.light", "#E1F5EE"],
    ["color.brand.accent", "#EF9F27"], ["color.canvas", "#F1F3F4"], ["color.surface", "#FFFFFF"], ["color.text", "#1F2A2E"],
    ["color.text.muted", "#5F6B70"], ["color.border.hairline", "#E3E6E8"], ["color.kind.interaction", "#1D9E75"],
    ["color.kind.commitment", "#378ADD"], ["color.kind.issue", "#D4537E"], ["color.kind.risk", "#EF9F27"],
  ])("%s is %s", (name, value) => expect(light(name)).toBe(value));

  it.each([
    ["button.primary.case", "none"], ["button.secondary.case", "none"], ["tab.label.case", "none"], ["menu.item.case", "none"],
    ["font.weight.medium", "500"], ["font.size.body", "14px"], ["font.size.title.1", "24px"], ["font.size.title.2", "18px"],
    ["font.size.small", "12px"], ["font.size.number", "22px"], ["radius.card", "10px"], ["radius.small", "8px"],
    ["focus.ring.width", "2px"], ["density.control.comfortable", "36px"], ["density.row.comfortable", "48px"],
  ])("%s is %s", (name, value) => expect(light(name)).toBe(value));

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
  it("checks the sidebar group title at 4.5 to 1", () => {
    expect(pair("color.brand.light", "color.brand.primary")?.kind).toBe("text");
  });

  it.each(["color.status.good", "color.status.cooling", "color.status.risk"])("checks the white count on %s at 3 to 1", (fill) => {
    expect(pair("color.brand.onPrimary", fill)?.kind).toBe("large-text-or-interface");
  });

  it("leaves the decorative accent line, kind strips and dividers out, and says why", () => {
    const decorative = ["color.brand.accent", "color.kind.interaction", "color.kind.commitment", "color.kind.issue", "color.kind.risk", "color.border.hairline"];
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
