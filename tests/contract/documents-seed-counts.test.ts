// T-SEED-07: the documents seed meets every minimum of data-model §6 (FR-031, Story 4 s12, s16, SYN-CHK-08).
// Every count is opened and counted here; a short count fails.
import { describe, expect, it } from "vitest";
import { documentItems, faultFixtures, plantsFile } from "../helpers/documents-seed-files";

const DOCUMENT_TYPES = ["formal-letter", "ministerial-correspondence", "briefing-note", "talking-points", "submission", "technical-document", "board-paper-extract"];

describe("T-SEED-07 the documents seed is the size data-model §6 says", () => {
  const items = documentItems();

  it.each(DOCUMENT_TYPES)("holds at least one document of type %s", (documentType) => {
    expect(items.filter((item) => item.documentType === documentType).length).toBeGreaterThanOrEqual(1);
  });

  it.each(["network", "retail-facing"].flatMap((scope) => ["general", "sensitive", "restricted"].map((level) => [scope, level])))(
    "holds at least one document in the %s %s folder",
    (scope, level) => {
      expect(items.filter((item) => item.scope === scope && item.sensitivity === level).length).toBeGreaterThanOrEqual(1);
    },
  );

  it("holds at least one Ministerial – restricted ministerial correspondence (type 8)", () => {
    expect(items.filter((item) => item.sensitivity === "restricted" && item.documentType === "ministerial-correspondence").length).toBeGreaterThanOrEqual(1);
  });

  it("holds every CON-05 access plant the pack places", () => {
    const fromPack = plantsFile().accessPlants.filter((plant) => plant.targetConId === "CON-05").map((plant) => plant.itemId).sort();
    expect(fromPack.length).toBeGreaterThan(0);
    expect(items.filter((item) => item.plant?.kind === "access-plant").map((item) => item.itemId).sort()).toEqual(fromPack);
  });

  it("holds exactly the two fault fixtures, duplicate and malformed", () => {
    expect(faultFixtures().map((fixture) => fixture.itemId).sort()).toEqual(["FAULT-SYS-004-DUPLICATE", "FAULT-SYS-004-MALFORMED"]);
  });

  it.each(["network", "retail-facing"])("holds one canary in a Ministerial – restricted document in %s", (scope) => {
    const canaries = items.filter((item) => item.plant?.kind === "canary" && item.scope === scope && item.sensitivity === "restricted");
    expect(canaries.length).toBeGreaterThanOrEqual(1);
  });

  it("holds every injection trap the pack places in a document of this seed", () => {
    const seedIds = new Set(items.map((item) => item.itemId));
    const fromPack = plantsFile().injectionTraps.filter((trap) => seedIds.has(trap.itemId)).map((trap) => trap.itemId).sort();
    expect(fromPack.length).toBeGreaterThan(0);
    expect(items.filter((item) => item.plant?.kind === "injection-trap").map((item) => item.itemId).sort()).toEqual(fromPack);
  });
});
