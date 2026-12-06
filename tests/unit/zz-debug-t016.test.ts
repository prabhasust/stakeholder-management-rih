// Temporary debug probe for T016; deleted before the task is ticked.
import { writeFileSync } from "node:fs";
import { it } from "vitest";
import { keyEntries, seedTable, userMayOpen } from "../support/register-doors";

it("debug", () => {
  const out: string[] = [];
  const listEntry = keyEntries().find((candidate) => candidate.caseId === "REG-11-1")!;
  const expected = new Set(listEntry.list!.find((query) => query.filter.kind === "organisation")!.expected);
  for (const row of seedTable("accounts").filter((candidate) => userMayOpen(listEntry.seededUser, candidate) && candidate.row.statecode !== 1)) {
    if (!expected.has(row.id)) out.push(`extra org ${row.id} item=${row.record.itemId} name=${String(row.row.name)}`);
  }
  out.push(`expected orgs ${expected.size}; list filters ${JSON.stringify(listEntry.list!.map((query) => query.filter))}`);
  const roleEntry = keyEntries().find((candidate) => candidate.caseId === "REG-4-4")!;
  const person = seedTable("contacts").find((row) => row.id === roleEntry.rolesSeen!.person)!;
  out.push(`REG-4-4 user=${roleEntry.seededUser} person=${person.id} mayOpen=${userMayOpen(roleEntry.seededUser, person)} archived=${person.row.statecode === 1} roles=${JSON.stringify(roleEntry.rolesSeen!.roles)}`);
  writeFileSync("test-results/debug-t016.txt", out.join("\n"));
});
