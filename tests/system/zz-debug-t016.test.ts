// Temporary debug probe for T016; deleted before the task is ticked.
import { writeFileSync } from "node:fs";
import { it } from "vitest";
import { startSystem } from "../helpers/started-system";
import { registerDoors } from "../support/register-doors";

it("debug", async () => {
  const system = await startSystem({ write: () => undefined });
  try {
    const token = await system.tokenFor("0e5a1000-0000-5000-8000-52ba8824e709");
    const person = await registerDoors.getPersonRecord(system, token, "5eed0002-0000-4000-8000-000000003004");
    const search = await registerDoors.searchStakeholders(system, token, { keyword: "Cecily Faraday", kind: "person" });
    const log = system.records.requestLog().slice(-40).map((entry) => `${entry.outcome} ${entry.fieldNames.join(",")}`);
    writeFileSync("test-results/debug-t016-doors.txt", [person.status, person.text, search.status, search.text, ...log].join("\n"));
  } finally {
    await system.stop();
  }
}, 120_000);
