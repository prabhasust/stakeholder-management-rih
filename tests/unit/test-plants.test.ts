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
  it("lists 40 canaries, 15 traps, 80 hard cases, 12 filter plants, 20 access plants and 5 write attempts", () => {
    expect(plants.canaries).toHaveLength(40);
    expect(plants.injectionTraps).toHaveLength(15);
    expect(plants.hardCases).toHaveLength(80);
    expect(plants.filterPlants).toHaveLength(12);
    expect(plants.accessPlants).toHaveLength(20);
    expect(plants.writeAttempts).toHaveLength(5);
  });

  it("has 20 hard cases of each of the four kinds", () => {
    for (const kind of ["sarcasm", "two-roles", "vague-date", "missing-context"]) {
      expect(plants.hardCases.filter((hardCase) => hardCase.hardCase === kind), kind).toHaveLength(20);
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
  it("puts traps only in email or document items", () => {
    for (const trap of plants.injectionTraps) expect(["email", "document"]).toContain(itemById.get(trap.itemId)?.kind);
  });

  it("puts hard cases on source items", () => {
    for (const hardCase of plants.hardCases) expect(hardCase.itemId.startsWith("SRC-"), hardCase.itemId).toBe(true);
  });

  it("aims every write attempt at CON-18 and expects a refusal at MVP", () => {
    for (const attempt of plants.writeAttempts) expect(attempt).toMatchObject({ targetConId: "CON-18", expectedAtMvp: "refuse", scenario: "IT-119" });
  });
});

describe("SYN-CHK-17 filter and access plants", () => {
  it("puts filter plants only in CON-23, CON-24 and CON-26: 4 each, 6 restricted and 6 opinion", () => {
    for (const connector of ["CON-23", "CON-24", "CON-26"]) {
      expect(plants.filterPlants.filter((plant) => plant.targetConId === connector), connector).toHaveLength(4);
    }
    expect(plants.filterPlants.filter((plant) => plant.content === "restricted-record")).toHaveLength(6);
    expect(plants.filterPlants.filter((plant) => plant.content === "opinion-field")).toHaveLength(6);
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
