// F-052 T010 (TS-03; FR-007; research R-14): no version 2 colour is left in theme version 3. A token that kept its old
// value would draw one part of one screen in the old green and amber, which is easy to miss by eye, so it fails here.
//   (a) every role whose version 3 value differs must no longer hold its version 2 value, in light and dark;
//   (b) the version 2 greens, mint, amber and warm canvas appear nowhere, in any set, base tier included.
import { describe, expect, it } from "vitest";
import { BASE_TOKENS, DESIGN_TOKENS, TOKEN_SET_NAMES, type TokenSetName } from "./index";

/** Each role's value on the base commit `0f299759`, as light and dark. `null`: unchanged in that set, so not looked at. */
const VERSION_2: ReadonlyArray<readonly [role: string, light: string | null, dark: string | null]> = [
  ["color.text", "#1E2A25", "#EEF3F0"], ["color.text.muted", "#5E6862", "#B6C2BB"],
  ["color.canvas", "#F6F4EE", "#111613"], ["color.surface", null, "#1A201D"], ["color.surface.alt", "#F2F1EB", "#242C28"],
  ["color.border.hairline", "#E6E2D8", "#333D38"], ["elevation.1", "0 0 0 1px #E6E2D8", "0 0 0 1px #333D38"],
  ["color.border", "#8A877B", "#7F8C85"], ["color.table.header", "#EEF0EC", "#242C28"], ["color.avatar.background", "#E3EDE6", "#34403A"],
  ["color.brand.primary", "#0E3B2E", "#8FCFB2"], ["color.brand.onPrimary", null, "#06140F"], ["color.brand.dark", "#164C3C", "#B3E2CC"],
  ["color.brand.light", "#DCEFE3", "#1B3A2E"], ["color.brand.line", "#A9C3B7", "#06231B"], ["color.link", "#0E3B2E", "#8FCFB2"],
  ["color.focus.ring", "#0E3B2E", "#8FCFB2"], ["color.brand.accent", "#F2A93B", "#F2B35A"], ["color.brand.accentHover", "#E39A2C", "#F6C27A"],
  ["color.brand.onAccent", "#1E2A25", "#1E1500"],
  ["color.sidebar.background", "#0E3B2E", "#0A2A21"], ["color.sidebar.text", "#E7F0EB", "#E7F0EB"], ["color.sidebar.muted", "#A9C3B7", "#A9C3B7"],
  ["color.sidebar.hover", "#164C3C", "#143B2F"], ["color.sidebar.rule", "#2C5A4B", "#24493C"],
  ["color.sidebar.current.background", "#DCEFE3", "#DCEFE3"], ["color.sidebar.current.text", "#0E3B2E", "#0E3B2E"],
  ["color.tile.background", "#E6F0EA", "#1F332A"], ["color.tile.icon", "#1F5A45", "#9BD3B8"],
  ["color.tint.good.background", "#E4EEE7", "#1F3A2E"], ["color.tint.good.text", "#23463A", "#CDE9DA"],
  ["color.tint.neutral.background", "#ECEFF1", "#2C333A"], ["color.tint.neutral.text", "#37474F", "#D5DEE4"],
  ["color.tint.warn.background", "#FCE7B3", "#3A2A0E"], ["color.tint.warn.text", "#5A3B00", null],
  ["color.status.good", "#3E9A57", "#6FCF74"], ["color.status.cooling", "#A96A12", "#F2B35A"], ["color.status.steady", "#546E7A", "#9DB4C0"],
];

/** The version 2 greens, mint, amber and warm canvas. */
const GONE_FOR_GOOD = ["#0E3B2E", "#164C3C", "#DCEFE3", "#E3EDE6", "#E4EEE7", "#F2A93B", "#F6F4EE"];

type Sets = Record<TokenSetName, Record<string, { value: string }>>;
type Base = Record<string, readonly string[]>;

function stillVersion2(sets: Sets): string[] {
  return VERSION_2.flatMap(([role, light, dark]) => ([["light", light], ["dark", dark]] as const)
    .filter(([set, old]) => old !== null && sets[set][role]?.value.toUpperCase() === old.toUpperCase())
    .map(([set]) => `${role} in ${set}`));
}

function goneValuesFound(sets: Sets, base: Base): string[] {
  const holds = (value: string) => GONE_FOR_GOOD.some((old) => value.toUpperCase().includes(old));
  const semantic = TOKEN_SET_NAMES.flatMap((set) => Object.entries(sets[set]).filter(([, token]) => holds(token.value)).map(([role]) => `${role} in ${set}`));
  const raw = Object.entries(base).flatMap(([name, values]) => values.map((value, position) => [value, TOKEN_SET_NAMES[position]] as const)
    .filter(([value]) => holds(value)).map(([, set]) => `${name} in ${set}`));
  return [...semantic, ...raw];
}

const sets = DESIGN_TOKENS.sets as unknown as Sets;

describe("no version 2 value is left (FR-007)", () => {
  it("(a) every changed role has left its version 2 value, in light and dark", () => {
    expect(stillVersion2(sets)).toEqual([]);
  });

  it("(b) the version 2 greens, amber and warm canvas are in no set and no base token", () => {
    expect(goneValuesFound(sets, BASE_TOKENS as unknown as Base)).toEqual([]);
  });

  const plantedIn = (set: TokenSetName, value: string): Sets => ({ ...sets, [set]: { ...sets[set], "color.sidebar.background": { value } } });

  it.each(TOKEN_SET_NAMES)("finds a version 2 green planted in the %s set, naming the role and the set", (set) => {
    expect(goneValuesFound(plantedIn(set, "#0E3B2E"), {})).toContain(`color.sidebar.background in ${set}`);
  });

  it.each([["light", "#0E3B2E"], ["dark", "#0A2A21"]] as const)("finds a role still at its own version 2 value in the %s set", (set, old) => {
    expect(stillVersion2(plantedIn(set, old))).toContain(`color.sidebar.background in ${set}`);
  });
});
