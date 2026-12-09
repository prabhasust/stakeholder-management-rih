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

  // F-052 FR-015 (ADR-F052-01): changing the accent changes the selected-item bar with no code change.
  it("gives the selected-item bar a profile's accent, unless the profile names the bar", () => {
    applyTokens("light", { light: { "color.brand.accent": "#102030" } }, target());
    expect(target().style.getPropertyValue("--component-sidebar-current-bar")).toBe("#102030");
    applyTokens("light", { light: { "color.brand.accent": "#102030", "color.sidebar.current.bar": "#405060" } }, target());
    expect(target().style.getPropertyValue("--component-sidebar-current-bar")).toBe("#405060");
  });

  // The sidebar is the owner's dark navy (design-system.md 0.9), where the heading colour cannot be read, so the product
  // name always takes the sidebar's own text colour: the package's, or a profile's.
  it("draws the product name in the sidebar text colour", () => {
    const name = () => target().style.getPropertyValue("--color-sidebar-product-name");
    applyTokens("light", { light: { "color.sidebar.background": "#3D1A00", "color.sidebar.text": "#FBEBE0" } }, target());
    expect(name()).toBe("#FBEBE0");
    applyTokens("light", {}, target());
    expect(name()).toBe(DESIGN_TOKENS.sets.light["color.sidebar.text"].value);
    applyTokens("light", { light: { "color.sidebar.background": "url(x)" } }, target());
    expect(name()).toBe(DESIGN_TOKENS.sets.light["color.sidebar.text"].value);
  });

  // F-052 threat T-52-01 (TS-05): the new roles take a hex colour and nothing that could carry CSS.
  it.each(["color.text.heading", "color.sidebar.current.bar", "color.progress.track", "color.band.ink", "color.band.ink.risk"] as const)(
    "applies %s only as a hex colour",
    (role) => {
      const property = cssVariableName(role);
      for (const unsafe of ["url(x)", "#102030;", "#102030}"]) {
        applyTokens("light", { light: { [role]: unsafe } }, target());
        expect(target().style.getPropertyValue(property), unsafe).toBe(DESIGN_TOKENS.sets.light[role].value);
      }
      applyTokens("light", { light: { [role]: "#102030" } }, target());
      expect(target().style.getPropertyValue(property)).toBe("#102030");
    },
  );

  it.each(["url(https://x)", "red;}body{display:none", "#12345", "var(--x)", "expression(1)", "#102030; color: red"])(
    "refuses an override holding %s: the package value stays",
    (unsafe) => {
      applyTokens("light", { light: { "color.border": unsafe } }, target());
      expect(target().style.getPropertyValue("--color-border")).toBe(DESIGN_TOKENS.sets.light["color.border"].value);
    },
  );
});
