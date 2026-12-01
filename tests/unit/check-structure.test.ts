// Structural checker tests for FR-017 and FR-002: the pack contract refuses undeclared properties.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkStructure } from "../../data/synthetic/check-structure";

const schema = JSON.parse(readFileSync("specs/048-local-data-pack-at/contracts/local-pack.schema.json", "utf8")) as Record<string, unknown>;

function validScreening(): Record<string, unknown> {
  return {
    listKind: "test list",
    mark: "screened against a test list only",
    clearedForClientShowcase: false,
    clearanceStatus: "not cleared for a client showcase",
    clearanceCheckedAt: "F-036",
    suppliedList: null,
    counts: { namesScreened: 1, rejectedTotal: 0, rejectedExact: 0, rejectedPartial: 0, rejectedCollision: 0, regenerated: 0, entriesWithNoOrganisation: 0 },
    result: "passed",
  };
}

function validPack(): Record<string, unknown> {
  return {
    packId: "srih-local-pack",
    packKind: "local",
    packVersion: "2.0.0",
    fixedSeed: "2026-12-01",
    calendarAnchorT: "2026-12-01",
    items: [],
    worldFacts: [],
    organisations: [],
    syntheticPersons: [],
    rebasingRules: [],
    review: { tier: 1, status: "pending", organisationNamesConfirmed: false, storylineConfirmed: false, tier1SourceFactsAccepted: [], tier1NameChangesAccepted: [] },
    screening: validScreening(),
  };
}

describe("FR-017 structural check of the pack contract", () => {
  it("accepts a valid pack", () => {
    expect(checkStructure(schema, validPack())).toEqual([]);
  });

  it("names the path of an undeclared property", () => {
    const pack = validPack();
    (pack.screening as Record<string, unknown>).extra = 1;
    const errors = checkStructure(schema, pack);
    expect(errors.some((error) => error.includes("screening") && error.includes("extra"))).toBe(true);
  });

  it("names the path of a missing required property", () => {
    const pack = validPack();
    delete pack.calendarAnchorT;
    expect(checkStructure(schema, pack).some((error) => error.includes("calendarAnchorT"))).toBe(true);
  });

  it("names the path of a value of the wrong type", () => {
    const pack = validPack();
    pack.fixedSeed = 12;
    expect(checkStructure(schema, pack).some((error) => error.includes("fixedSeed"))).toBe(true);
  });

  it("FR-002 refuses a pack that claims clearance for a client showcase", () => {
    const pack = validPack();
    (pack.screening as Record<string, unknown>).clearedForClientShowcase = true;
    expect(checkStructure(schema, pack).some((error) => error.includes("clearedForClientShowcase"))).toBe(true);
  });
});
