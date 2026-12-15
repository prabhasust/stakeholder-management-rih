// F-010 FR-017, threat T-08: a profile can change a token only to a safe value, so a value can never carry CSS.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseEnvironmentProfile } from "../../services/bff/src/config/environment-profile";

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- the test mutates nested fixture fields

const COLOUR_TOKENS = [
  "color.brand.primary", "color.brand.dark", "color.brand.onPrimary", "color.surface", "color.surface.alt",
  "color.text", "color.text.muted", "color.link", "color.status.good", "color.status.steady", "color.status.cooling",
  "color.status.risk", "color.alert.overdue", "color.ai",
];
const OTHER_TOKENS = ["font.family", "font.size.body", "radius.card", "space.unit", "button.primary.case"];

/** The simulated fixture with one token override in the light set. */
function profileWithOverride(token: string, value: string): Json {
  const profile = JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")) as Json;
  profile.shell.theme = { light: { [token]: value } };
  return profile;
}

const accepts = (token: string, value: string): boolean => {
  try {
    parseEnvironmentProfile(profileWithOverride(token, value));
    return true;
  } catch {
    return false;
  }
};

describe("token overrides in the profile (T-08)", () => {
  for (const token of COLOUR_TOKENS) {
    it(`${token} accepts #0A1B2c`, () => {
      expect(accepts(token, "#0A1B2c")).toBe(true);
    });

    const refused = ["url(https://x)", "red", "#FFF", "#GGGGGG", "#12345678", "rgb(0,0,0)", "var(--x)", " #0A1B2c", "red;}body{display:none"];
    for (const value of refused) {
      it(`${token} refuses ${JSON.stringify(value)}`, () => {
        expect(accepts(token, value)).toBe(false);
      });
    }
  }

  it("the other tokens refuse values that carry url(, a bracket, a semicolon, a brace or an angle bracket", () => {
    for (const token of OTHER_TOKENS) {
      for (const value of ["url(x)", "a(b)", "a;b", "a{b", "a}b", "a<b", "a>b"]) {
        expect(accepts(token, value), `${token} ${value}`).toBe(false);
      }
    }
  });

  it("space.unit accepts only 8px", () => {
    expect(accepts("space.unit", "8px")).toBe(true);
    expect(accepts("space.unit", "9px")).toBe(false);
  });

  // F-052 FR-027 (ADR-F052-02): text sizes belong to the theme, so a profile may not set one at all.
  it("font.size.body is refused whatever its value", () => {
    for (const value of ["12px", "14px", "15px", "16px", "1em"]) expect(accepts("font.size.body", value), value).toBe(false);
  });

  it("refuses a token name that is not one of the 19", () => {
    expect(accepts("color.invented", "#112233")).toBe(false);
  });
});
