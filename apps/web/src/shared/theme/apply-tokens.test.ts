// @vitest-environment jsdom
// T006 part A (F-050 TS-04; FR-002, FR-005, FR-009; threat T-01, T-08): the theme step writes semantic and component
// tokens as custom properties and a profile override only for an overridable token and only through
// `style.setProperty`. A base token is never a custom property. An unsafe override value is left out.
import { afterEach, describe, expect, it } from "vitest";
import { COMPONENT_TOKENS, DESIGN_TOKENS, SEMANTIC_TOKEN_NAMES } from "../../../../../packages/design-tokens";
import { applyTokens, cssVariableName } from "./apply-tokens";

afterEach(() => document.documentElement.removeAttribute("style"));

const target = (): HTMLElement => document.documentElement;
const customProperties = (): string[] =>
  Array.from({ length: target().style.length }, (_, index) => target().style.item(index));

describe("applyTokens (F-050)", () => {
  it("sets no property whose name starts --base-", () => {
    applyTokens("light", {}, target());
    expect(customProperties().filter((name) => name.startsWith("--base-"))).toEqual([]);
  });

  it("sets every semantic token and every component token", () => {
    applyTokens("light", {}, target());
    const missing = [...SEMANTIC_TOKEN_NAMES, ...Object.keys(COMPONENT_TOKENS)].filter((name) => target().style.getPropertyValue(cssVariableName(name)) === "");
    expect(missing).toEqual([]);
  });

  it("gives a component token the value of the semantic token it refers to, in each set", () => {
    for (const set of ["light", "dark", "contrast"] as const) {
      applyTokens(set, {}, target());
      for (const [name, { ref }] of Object.entries(COMPONENT_TOKENS)) {
        expect(target().style.getPropertyValue(cssVariableName(name)), `${set} ${name}`).toBe(target().style.getPropertyValue(cssVariableName(ref)));
      }
    }
  });

  it("applies an override for an overridable colour token, and the component token follows it", () => {
    applyTokens("light", { light: { "color.avatar.background": "#102030" } }, target());
    expect(target().style.getPropertyValue("--color-avatar-background")).toBe("#102030");
    expect(target().style.getPropertyValue("--component-avatar-background")).toBe("#102030");
  });

  it("ignores an override for a token that is not overridable (elevation, a base name)", () => {
    applyTokens("light", { light: { "elevation.1": "#102030", "base.grey.10": "#102030", "color.nonsense": "#102030" } }, target());
    expect(target().style.getPropertyValue("--elevation-1")).toBe(DESIGN_TOKENS.sets.light["elevation.1"].value);
    expect(customProperties().filter((name) => name.startsWith("--base-") || name === "--color-nonsense")).toEqual([]);
  });

  it.each(["url(https://x)", "red;}body{display:none", "#12345", "var(--x)", "expression(1)", "#102030; color: red"])(
    "refuses an override holding %s: the package value stays",
    (unsafe) => {
      applyTokens("light", { light: { "color.border": unsafe } }, target());
      expect(target().style.getPropertyValue("--color-border")).toBe(DESIGN_TOKENS.sets.light["color.border"].value);
    },
  );
});
