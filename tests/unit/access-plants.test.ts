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

  it("lets both personas see every ordinary item", () => {
    const plantItemIds = new Set([...plants.accessPlants, ...plants.filterPlants].map((plant) => plant.itemId));
    for (const item of pack.items.filter((candidate) => !plantItemIds.has(candidate.itemId))) {
      expect(item.permittedViewers, item.itemId).toEqual(["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"]);
    }
  });
});
