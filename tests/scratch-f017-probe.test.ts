// Scratch probe (deleted after use): prints the structure problems of the regenerated pack and plants.
import { readFileSync } from "node:fs";
import { it } from "vitest";
import { checkStructure } from "../data/synthetic/check-structure";

it("prints", () => {
  const read = (name: string) => JSON.parse(readFileSync(`specs/048-local-data-pack-at/contracts/${name}`, "utf8"));
  const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8"));
  const plants = JSON.parse(readFileSync("data/synthetic/generated/plants.json", "utf8"));
  console.log(JSON.stringify(checkStructure(read("local-pack.schema.json"), pack)).slice(0, 1500));
  console.log(JSON.stringify(checkStructure(read("plants.schema.json"), plants)).slice(0, 1500));
});
