// Access plant tests for FR-002: who can and cannot see each plant. This is metadata only and early warning,
// never proof: the F-002 persona filter cannot apply permittedViewers (DEC-07, carried to F-036).
import { describe, expect, it } from "vitest";
import { builtLocalPack } from "../helpers/built-local-pack";

const { pack, plants } = builtLocalPack();
const itemById = new Map(pack.items.map((item) => [item.itemId, item]));

describe("FR-002 access plants", () => {
  it("shows each plant to the test persona and hides it from the read-only persona", () => {
    for (const plant of plants.accessPlants) {
      expect(plant.visibleTo).toBe("MOCK-TEST-PERSONA");
      expect(plant.hiddenFrom).toBe("MOCK-READONLY-PERSONA");
      expect(itemById.get(plant.itemId)?.permittedViewers, plant.plantId).toEqual(["MOCK-TEST-PERSONA"]);
    }
  });

  // Exception: a flow run (F-012) is seen by the background service identity alone, because the flows mock
  // serves it only to that caller. No persona is meant to see it, so an item whose viewers are all service
  // identities is left out of the rule; every other item must still be seen by both personas.
  it("lets both personas see every ordinary item, except an item only service identities may see", () => {
    const plantItemIds = new Set([...plants.accessPlants, ...plants.filterPlants].map((plant) => plant.itemId));
    const isServiceIdentity = (viewer: string) => viewer.endsWith("-SERVICE-PERSONA");
    const ordinary = pack.items.filter((candidate) => !plantItemIds.has(candidate.itemId));
    const forServiceIdentitiesOnly = ordinary.filter((item) => item.permittedViewers.every(isServiceIdentity));
    expect(forServiceIdentitiesOnly.length, "the exception covers the flow runs and nothing else").toBeGreaterThan(0);
    expect(forServiceIdentitiesOnly.every((item) => item.kind === "flow-run")).toBe(true);
    for (const item of ordinary.filter((candidate) => !forServiceIdentitiesOnly.includes(candidate))) {
      expect(item.permittedViewers, item.itemId).toEqual(["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"]);
    }
  });
});
