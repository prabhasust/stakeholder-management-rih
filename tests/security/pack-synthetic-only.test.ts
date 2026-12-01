// Safety scan of the Local pack outputs for NFR-002 (NV-02) and SYN-SAF-08: no real names, identifiers or production-data
// markers, and opinion fields (sentiment) only on invented people.
import { describe, expect, it } from "vitest";
import { validatePackSafety } from "../../data/synthetic/validate-safety";
import { builtLocalPack } from "../helpers/built-local-pack";

const built = builtLocalPack();
const isFixture = (record: { mockSeedForm: Record<string, unknown> }) => typeof record.mockSeedForm.faultFixtureId === "string";

describe("NFR-002 the Local pack is synthetic only", () => {
  it("passes the safety scan on the pack items and people", () => {
    expect(validatePackSafety({ items: built.pack.items, syntheticPersons: built.pack.syntheticPersons }).reasons).toEqual([]);
  });

  it("passes the safety scan on plants.json, the name-screen report, the fault fixtures and the seeds", () => {
    const fixtures = built.seeds.flatMap((seed) => seed.records.filter(isFixture));
    const texts = [JSON.stringify(built.plants), built.report, JSON.stringify(fixtures), JSON.stringify(built.seeds)];
    expect(validatePackSafety({ texts }).reasons).toEqual([]);
  });

  it("refuses a plant holding a real-style email domain", () => {
    const planted = JSON.stringify({ ...built.plants, canaries: [{ canaryId: "CANARY-001", phrase: "write to someone@example.gov.au now", itemId: "INT-001" }] });
    expect(validatePackSafety({ texts: [planted] }).isSafe).toBe(false);
  });

  it("refuses a report or fixture holding a government identifier or production marker", () => {
    expect(validatePackSafety({ texts: ["report mentions a production extract"] }).isSafe).toBe(false);
    expect(validatePackSafety({ texts: ["fixture with a passport number"] }).isSafe).toBe(false);
  });
});
