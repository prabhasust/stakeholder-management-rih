// F-027: "Me" (data-model section 4.5). The viewer's own record ids are read from the hub's records as the viewer, so no
// person's identifier ever goes to, or comes from, the reporting service (DEC-F027-05).
import type { TableName } from "../../../../packages/canonical-model/types";
import { problemOfStoreFailure } from "../api/register-problems";
import type { RegisterReader } from "../register/register-reads";
import type { OwnRecords } from "./filters";
import { failedWith, succeeded, type Result } from "./report-types";

// 100 rows a page: 10,000 records of each kind. More than that gives no view rather than a part of one.
const MOST_PAGES = 100;
const TOO_MANY = "Too many of your records to filter by Me. Clear the owner filter.";

export async function readOwnRecords(reader: RegisterReader, hubUserId: string): Promise<Result<OwnRecords>> {
  const own: OwnRecords = { interaction: new Set(), commitment: new Set(), risk: new Set() };
  const reads = (Object.keys(own) as Array<keyof OwnRecords>).map(async (kind) => {
    const read = await reader.listAll(kind as TableName, { where: { responsiblePerson: hubUserId }, fields: ["state"] }, MOST_PAGES);
    if (read.ok) for (const row of read.value.rows) own[kind].add(row.id);
    return read;
  });
  const answered = await Promise.all(reads);
  const failed = answered.find((read) => !read.ok);
  if (failed && !failed.ok) return failedWith(problemOfStoreFailure(reader.settingsStoreFailure() ?? failed.failure, "many"));
  if (answered.some((read) => read.ok && !read.value.complete)) return failedWith({ kind: "bad_data", detail: TOO_MANY });
  return succeeded(own);
}
