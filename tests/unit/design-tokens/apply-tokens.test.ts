// @vitest-environment jsdom
// F-010 FR-017, threat T-08: tokens reach the page as CSS custom properties, one per token, and a hostile value is never applied.
import { afterEach, describe, expect, it } from "vitest";
import { DESIGN_TOKENS } from "../../../packages/design-tokens";
import { applyTokens, cssVariableName } from "../../../apps/web/src/shared/theme/apply-tokens";

afterEach(() => {
  document.documentElement.removeAttribute("style");
});

const probe = (): HTMLElement => document.documentElement;
const value = (name: string): string => probe().style.getPropertyValue(name);

describe("cssVariableName", () => {
  it("turns dots into hyphens and prefixes two hyphens", () => {
    expect(cssVariableName("color.brand.primary")).toBe("--color-brand-primary");
    expect(cssVariableName("font.size.body")).toBe("--font-size-body");
  });
});

describe("applyTokens", () => {
  it("sets one custom property per token from the package set", () => {
    applyTokens("light", {}, probe());
    for (const [token, entry] of Object.entries(DESIGN_TOKENS.sets.light)) {
      expect(value(cssVariableName(token)), token).toBe(entry.value);
    }
  });

  it("uses the dark set when asked for it", () => {
    applyTokens("dark", {}, probe());
    expect(value("--color-surface")).toBe(DESIGN_TOKENS.sets.dark["color.surface"].value);
    expect(value("--color-surface")).not.toBe(DESIGN_TOKENS.sets.light["color.surface"].value);
  });

  it("lets a profile override change a value", () => {
    applyTokens("light", { light: { "color.brand.primary": "#7A2E00" } }, probe());
    expect(value("--color-brand-primary")).toBe("#7A2E00");
    expect(value("--color-brand-dark")).toBe(DESIGN_TOKENS.sets.light["color.brand.dark"].value);
  });

  it("uses only the overrides of the set being applied", () => {
    applyTokens("dark", { light: { "color.brand.primary": "#7A2E00" } }, probe());
    expect(value("--color-brand-primary")).toBe(DESIGN_TOKENS.sets.dark["color.brand.primary"].value);
  });

  it("never applies a hostile value, and keeps the package value instead", () => {
    const hostile = ["red;}body{display:none", "url(https://x.example/a.png)", "var(--x)", "javascript:alert(1)", "#FFF", "rgb(0,0,0)"];
    for (const text of hostile) {
      applyTokens("light", { light: { "color.surface": text } }, probe());
      expect(value("--color-surface"), text).toBe(DESIGN_TOKENS.sets.light["color.surface"].value);
    }
  });

  it("never applies a token name that is not one of the 19", () => {
    applyTokens("light", { light: { "color.invented": "#112233" } }, probe());
    expect(value("--color-invented")).toBe("");
  });

  it("never applies a font size outside 14 to 16 pixels or a space unit other than 8px", () => {
    applyTokens("light", { light: { "font.size.body": "40px", "space.unit": "20px" } }, probe());
    expect(value("--font-size-body")).toBe(DESIGN_TOKENS.sets.light["font.size.body"].value);
    expect(value("--space-unit")).toBe("8px");
  });
});
