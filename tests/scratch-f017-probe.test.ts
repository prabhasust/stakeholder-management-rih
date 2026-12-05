// Scratch probe (deleted after use): prints calendar seed records the T025 tests use.
import { readFileSync } from "node:fs";
import { it } from "vitest";

it("prints", () => {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-021.json", "utf8"));
  const pick = (id: string) => seed.records.find((record: { itemId: string }) => record.itemId === id);
  for (const id of ["CAL-ENDED-001-U001", "CAL-PRIVATE-001-U001", "PLANT-ACCESS-005-U001"]) {
    const record = pick(id);
    console.log(id, JSON.stringify({ owner: record.ownerUserId, plant: record.plant, real: record.realInterfaceForm }).slice(0, 1400));
  }
  const users = JSON.parse(readFileSync("data/synthetic/config/pack.json", "utf8")).outlook.castToHubUser;
  console.log(JSON.stringify(users));
});
