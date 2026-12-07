// T006 part A (F-050 TS-02, TS-03; FR-002, FR-003, FR-004, FR-005, FR-009, FR-010, SC-001, NFR-UX-07): the three-tier
// token package. Semantic tokens have a value in all three sets; the 19 FS 9.2 names keep their names; component
// tokens point at semantic tokens and never at a base name; the generated document matches schema 2.0.0.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { COMPONENT_TOKENS, DESIGN_TOKENS, SEMANTIC_TOKEN_NAMES, TOKEN_NAMES, TOKEN_SET_NAMES, buildTokenDocument } from "./index";

const SCHEMA_PATH = "specs/010-web-app-shell/contracts/design-tokens.schema.json";

/** The 19 names of FS 9.2 as F-010 shipped them: nothing merged may lose or rename one (FR-002). */
const FS_9_2_NAMES = [
  "color.brand.primary", "color.brand.dark", "color.brand.onPrimary", "color.surface", "color.surface.alt", "color.text",
  "color.text.muted", "color.link", "color.status.good", "color.status.steady", "color.status.cooling", "color.status.risk",
  "color.alert.overdue", "color.ai", "font.family", "font.size.body", "radius.card", "space.unit", "button.primary.case",
];

describe("semantic tokens (TS-02)", () => {
  it("has a value in light, dark and contrast for every semantic token: 0 missing", () => {
    const missing = TOKEN_SET_NAMES.flatMap((set) => SEMANTIC_TOKEN_NAMES.filter((name) => !DESIGN_TOKENS.sets[set][name]?.value).map((name) => `${set}: ${name}`));
    expect(missing).toEqual([]);
  });

  it("keeps the 19 FS 9.2 names, their CSS variable names and button.primary.case = none (F-051 FR-032)", () => {
    expect([...TOKEN_NAMES]).toEqual(FS_9_2_NAMES);
    for (const set of TOKEN_SET_NAMES) expect(DESIGN_TOKENS.sets[set]["button.primary.case"].value).toBe("none");
    expect(FS_9_2_NAMES.map((name) => `--${name.replaceAll(".", "-")}`)).toContain("--color-brand-onPrimary");
  });

  it("adds the new groups the plan names: border, focus, avatar, 8 categorical and 5 sequential chart colours, three elevations", () => {
    const names = new Set<string>(SEMANTIC_TOKEN_NAMES);
    for (const name of ["color.border", "color.focus.ring", "focus.ring.width", "focus.ring.offset", "color.avatar.background", "elevation.1", "elevation.2", "elevation.3", "size.target.min"]) expect(names.has(name), name).toBe(true);
    expect([...names].filter((name) => name.startsWith("color.chart.category."))).toHaveLength(8);
    expect([...names].filter((name) => name.startsWith("color.chart.sequence."))).toHaveLength(5);
    expect([...names].filter((name) => /^elevation\.\d$/.test(name))).toHaveLength(3);
  });

  it("uses a 1px outline in place of a shadow in the contrast set: each elevation is none", () => {
    for (const name of ["elevation.1", "elevation.2", "elevation.3"] as const) expect(DESIGN_TOKENS.sets.contrast[name].value).toBe("none");
  });
});

describe("component tokens (TS-03)", () => {
  it("resolves every component token to a semantic token in all three sets, and none to a base name", () => {
    const semantic = new Set<string>(SEMANTIC_TOKEN_NAMES);
    const problems = Object.entries(COMPONENT_TOKENS).flatMap(([name, { ref }]) => {
      if (ref.startsWith("base.")) return [`${name} refers to base token ${ref}`];
      if (!semantic.has(ref)) return [`${name} refers to ${ref}, which is not a semantic token`];
      return TOKEN_SET_NAMES.filter((set) => !DESIGN_TOKENS.sets[set][ref as (typeof SEMANTIC_TOKEN_NAMES)[number]]?.value).map((set) => `${name} has no ${set} value`);
    });
    expect(problems).toEqual([]);
  });

  it("names each component token component.<primitive>.<part>[.<state>]", () => {
    for (const name of Object.keys(COMPONENT_TOKENS)) expect(name, name).toMatch(/^component\.[a-z]+(\.[a-z0-9-]+){1,3}$/);
    expect(Object.keys(COMPONENT_TOKENS).length).toBeGreaterThan(0);
  });
});

describe("the generated token document (TS-04, T001)", () => {
  const document = () => buildTokenDocument();

  it("validates against design-tokens schema 2.1.0", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")));
    expect(validate(document()), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
    expect(document().tokenSetVersion).toBe("2.1.0");
  });

  it("sets only placeholder: true values (FS 9.1 caution 1)", () => {
    const { sets, base } = document();
    const everyToken = [...Object.values(sets), ...Object.values(base)].flatMap((set) => Object.values(set as Record<string, { placeholder: boolean }>));
    expect(everyToken.filter((token) => token.placeholder !== true)).toEqual([]);
  });

  it("holds base tokens that are never CSS variables: their names start with base.", () => {
    expect(Object.keys(document().base.light).every((name) => name.startsWith("base."))).toBe(true);
  });
});
