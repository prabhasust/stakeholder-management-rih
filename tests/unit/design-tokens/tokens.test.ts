// F-010 FR-017, FR-018: the placeholder design token set in packages/design-tokens (FS §9.2).
import { describe, expect, it } from "vitest";
import { compileJsonSchema, F010_CONTRACT_FOLDER } from "../../helpers/contract-validator";
import { buildTokenDocument, DESIGN_TOKENS, TOKEN_NAMES } from "../../../packages/design-tokens";

const FS_92_NAMES = [
  "color.brand.primary", "color.brand.dark", "color.brand.onPrimary", "color.surface", "color.surface.alt",
  "color.text", "color.text.muted", "color.link", "color.status.good", "color.status.steady", "color.status.cooling",
  "color.status.risk", "color.alert.overdue", "color.ai", "font.family", "font.size.body", "radius.card",
  "space.unit", "button.primary.case",
];
const SETS = ["light", "dark", "contrast"] as const;

describe("design tokens", () => {
  it("holds exactly the 19 FS §9.2 names", () => {
    expect([...TOKEN_NAMES].sort()).toEqual([...FS_92_NAMES].sort());
  });

  it("holds three value sets, each with the 19 tokens (and, since F-050, the new semantic tokens besides)", () => {
    expect(Object.keys(DESIGN_TOKENS.sets).sort()).toEqual(["contrast", "dark", "light"]);
    for (const set of SETS) expect(Object.keys(DESIGN_TOKENS.sets[set]), set).toEqual(expect.arrayContaining([...FS_92_NAMES]));
  });

  it("marks every value as a placeholder, with the note that it is not a brand", () => {
    expect(DESIGN_TOKENS.valueStatusNote).toMatch(/^Placeholder values, not a brand/);
    for (const set of SETS) {
      for (const name of FS_92_NAMES) {
        expect(DESIGN_TOKENS.sets[set][name as keyof (typeof DESIGN_TOKENS.sets)["light"]].placeholder, `${set} ${name}`).toBe(true);
      }
    }
  });

  it("keeps the FS §9.2 constraints in every set", () => {
    for (const set of SETS) {
      const tokens = DESIGN_TOKENS.sets[set];
      const size = Number.parseInt(tokens["font.size.body"].value, 10);
      expect(size, set).toBeGreaterThanOrEqual(14);
      expect(size, set).toBeLessThanOrEqual(16);
      expect(tokens["space.unit"].value, set).toBe("8px");
      expect(tokens["button.primary.case"].value, set).toBe("uppercase");
      expect(tokens["font.family"].value.endsWith('"Segoe UI"'), set).toBe(true);
    }
  });

  it("validates against design-tokens.schema.json", () => {
    const validate = compileJsonSchema("design-tokens.schema.json", F010_CONTRACT_FOLDER);
    // The schema is 2.0.0 since F-050: it describes the whole token document, not only the sets.
    expect(validate(JSON.parse(JSON.stringify(buildTokenDocument())))).toBe(true);
  });

  it("uses no value taken from an organisation's brand: every colour is a plain six-digit hex", () => {
    for (const set of SETS) {
      for (const name of FS_92_NAMES.filter((token) => token.startsWith("color."))) {
        expect(DESIGN_TOKENS.sets[set][name as keyof (typeof DESIGN_TOKENS.sets)["light"]].value, `${set} ${name}`).toMatch(/^#[0-9A-Fa-f]{6}$/);
      }
    }
  });
});
