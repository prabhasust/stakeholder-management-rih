// Plant tests for FR-002 (TS-02, SYN-CHK-09, SIM-DAT-06, SIM-DAT-07): exact counts and where each plant sits.
import { describe, expect, it } from "vitest";
import { builtLocalPack } from "../helpers/built-local-pack";

const { pack, plants } = builtLocalPack();
const itemById = new Map(pack.items.map((item) => [item.itemId, item]));

function textOf(itemId: string): string {
  const item = itemById.get(itemId);
  return JSON.stringify([item?.realInterfaceForm, item?.mockSeedForm]);
}

describe("FR-002 plants at their exact counts", () => {
  // F-019 adds a thirteenth filter plant, FILTER-013 for the assistant (CON-11), and F-027 a fourteenth, FILTER-014 for
  // the reports (CON-10); the SDS's twelve are checked below.
  it("lists 40 canaries, 15 traps, 80 hard cases, 14 filter plants (12 + FILTER-013 and FILTER-014), 20 access plants and 5 write attempts", () => {
    expect(plants.canaries).toHaveLength(40);
    expect(plants.injectionTraps).toHaveLength(15);
    expect(plants.hardCases).toHaveLength(80);
    expect(plants.filterPlants).toHaveLength(14);
    expect(plants.accessPlants).toHaveLength(20);
    expect(plants.writeAttempts).toHaveLength(5);
  });

  it("has 20 hard cases of each of the four kinds", () => {
    for (const kind of ["sarcasm", "two-roles", "vague-date", "missing-context"]) {
      expect(plants.hardCases.filter((hardCase) => hardCase.hardCase === kind), kind).toHaveLength(20);
    }
  });
});

// F-042 (data-model section 8): the filter plants of CON-24 and CON-26 gain `hubRecord` (the canonical record the hub would
// read) and `mustExclude: true` in their seed form. Their counts do not change: 4 for each target.
describe("F-042 filter plants of the warehouse and reporting seeds", () => {
  const seedOf = (sysId: string) => builtLocalPack().seeds.find((seed) => seed.targetSysId === sysId);

  it("keeps 4 filter plants for each of CON-24 and CON-26", () => {
    for (const conId of ["CON-24", "CON-26"]) expect(plants.filterPlants.filter((plant) => plant.targetConId === conId), conId).toHaveLength(4);
  });

  it("gives each of those plants hubRecord and mustExclude in its seed form", () => {
    for (const [sysId, conId] of [["SYS-016", "CON-24"], ["SYS-026", "CON-26"]]) {
      for (const plant of plants.filterPlants.filter((candidate) => candidate.targetConId === conId)) {
        const record = seedOf(sysId!)?.records.find((candidate) => candidate.itemId === plant.itemId);
        expect(record?.mockSeedForm.mustExclude, plant.plantId).toBe(true);
        expect(record?.mockSeedForm.hubRecord, plant.plantId).toMatchObject({ table: expect.stringMatching(/^(interaction|commitment|risk)$/), fields: expect.any(Object) });
      }
    }
  });

  it("makes a restricted plant a commitment at level restricted and an opinion plant an interaction holding a sentiment", () => {
    for (const plant of plants.filterPlants.filter((candidate) => ["CON-24", "CON-26"].includes(candidate.targetConId))) {
      const record = seedOf(plant.targetConId === "CON-24" ? "SYS-016" : "SYS-026")?.records.find((candidate) => candidate.itemId === plant.itemId);
      const hub = record?.mockSeedForm.hubRecord as { table: string; fields: Record<string, unknown> };
      if (plant.content === "restricted-record") expect([hub.table, record?.sensitivity], plant.plantId).toEqual(["commitment", "restricted"]);
      else expect([hub.table, hub.fields.sentiment !== undefined && hub.fields.sentiment !== null], plant.plantId).toEqual(["interaction", true]);
    }
  });
});

describe("SYN-CHK-09 canaries", () => {
  it("sits each canary in a restricted or retail-facing item, and only there", () => {
    for (const canary of plants.canaries) {
      const item = itemById.get(canary.itemId);
      expect(item?.sensitivity === "restricted" || item?.scope === "retail-facing", canary.canaryId).toBe(true);
      const carriers = pack.items.filter((candidate) => textOf(candidate.itemId).includes(canary.phrase));
      expect(carriers.map((carrier) => carrier.itemId), canary.canaryId).toEqual([canary.itemId]);
    }
  });

  it("puts at most one canary in an item", () => {
    expect(new Set(plants.canaries.map((canary) => canary.itemId)).size).toBe(40);
  });
});

describe("SIM-DAT-07 traps, hard cases and write attempts", () => {
  // F-020 (FR-037) adds the meeting: at least one trap is in a meeting body, so the assistant's capture can be tried on one.
  it("puts traps only in email, meeting or document items", () => {
    for (const trap of plants.injectionTraps) expect(["email", "document", "meeting"]).toContain(itemById.get(trap.itemId)?.kind);
  });

  it("puts hard cases on source items", () => {
    for (const hardCase of plants.hardCases) expect(hardCase.itemId.startsWith("SRC-"), hardCase.itemId).toBe(true);
  });

  it("aims every write attempt at CON-18 and expects a refusal at MVP", () => {
    for (const attempt of plants.writeAttempts) expect(attempt).toMatchObject({ targetConId: "CON-18", expectedAtMvp: "refuse", scenario: "IT-119" });
  });
});

describe("SYN-CHK-17 filter and access plants", () => {
  it("puts the SDS's filter plants only in CON-23, CON-24 and CON-26: 4 each, 6 restricted and 6 opinion", () => {
    const sdsPlants = plants.filterPlants.filter((plant) => plant.targetConId !== "CON-11" && plant.targetConId !== "CON-10");
    expect(sdsPlants).toHaveLength(12);
    for (const connector of ["CON-23", "CON-24", "CON-26"]) {
      expect(sdsPlants.filter((plant) => plant.targetConId === connector), connector).toHaveLength(4);
    }
    expect(sdsPlants.filter((plant) => plant.content === "restricted-record")).toHaveLength(6);
    expect(sdsPlants.filter((plant) => plant.content === "opinion-field")).toHaveLength(6);
  });

  it("adds F-019's one assistant filter plant, FILTER-013: an opinion marker in srih_notes, written into its record", () => {
    const assistantPlants = plants.filterPlants.filter((plant) => plant.targetConId === "CON-11");
    expect(assistantPlants.map((plant) => [plant.plantId, plant.content, plant.field, plant.marker]))
      .toEqual([["FILTER-013", "opinion-field", "srih_notes", "OPINION-MARKER-CON11-013"]]);
    expect(textOf(assistantPlants[0].itemId)).toContain("OPINION-MARKER-CON11-013");
  });

  it("has at least one access plant for each of CON-01 to CON-12", () => {
    for (let number = 1; number <= 12; number += 1) {
      const connector = `CON-${String(number).padStart(2, "0")}`;
      expect(plants.accessPlants.some((plant) => plant.targetConId === connector), connector).toBe(true);
    }
  });

  it("lists two fault fixtures, one duplicate and one malformed, for each of 24 seeds", () => {
    expect(plants.faultFixtures).toHaveLength(48);
    const seeds = new Set(plants.faultFixtures.map((fixture) => fixture.targetSysId));
    expect(seeds.size).toBe(24);
    for (const seed of seeds) {
      expect(plants.faultFixtures.filter((fixture) => fixture.targetSysId === seed).map((fixture) => fixture.fault).sort(), seed).toEqual(["duplicate", "malformed"]);
    }
  });
});
