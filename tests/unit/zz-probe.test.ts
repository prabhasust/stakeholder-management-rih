import { it } from "vitest";
import { seedTable } from "../support/seed-rows";

it("probe", () => {
  const commitment = seedTable("srih_commitments")[0];
  console.log(JSON.stringify(commitment.row), commitment.record.scope, commitment.record.sensitivity);
  const person = seedTable("contacts").find((candidate) => candidate.row._srih_hubuser_value);
  console.log(JSON.stringify(person?.row));
  const all = seedTable("srih_commitments");
  console.log(all.length, all.filter((candidate) => candidate.record.sensitivity === "general").length);
});
