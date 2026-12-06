// Scratch exploration of the records seed; replaced by the T002 tests.
import { readFileSync } from "node:fs";
import { it } from "vitest";

it("explore", () => {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8"));
  const rows = (set: string) => seed.records.filter((record: any) => record.mockSeedForm?.["@srih.entitySet"] === set).map((record: any) => ({ ...record.mockSeedForm, scope: record.scope, sensitivity: record.sensitivity, itemId: record.itemId }));
  const contacts = rows("contacts");
  const accounts = rows("accounts");
  process.stdout.write(`no org: ${contacts.filter((row: any) => !row._parentcustomerid_value).map((row: any) => `${row.fullname} ${row.scope} ${row.sensitivity} ${row.statecode}`)}\n`);
  process.stdout.write(`archived people: ${contacts.filter((row: any) => row.statecode === 1).length} orgs: ${accounts.filter((row: any) => row.statecode === 1).length}\n`);
  const types: Record<string, number> = {};
  for (const row of accounts) types[`${row.srih_organisationtype} ${row.scope} ${row.sensitivity}`] = (types[`${row.srih_organisationtype} ${row.scope} ${row.sensitivity}`] ?? 0) + 1;
  process.stdout.write(`${JSON.stringify(types, null, 1)}\n`);
  for (const row of rows("srih_categories")) process.stdout.write(`${row.srih_categoryid} ${row.srih_name} ${row._srih_parent_value ?? ""} ${row.scope} ${row.sensitivity}\n`);
});
