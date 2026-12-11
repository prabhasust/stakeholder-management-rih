// F-027: how many restricted records of the viewer's own reading are left out of a report (data-model section 4.6;
// DEC-F027-09). The number goes to the access log only, never to a reply (FR-049). Role, topic and organisation filters
// are not applied to it, so it is an upper bound.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { UserAccess } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { problemOfStoreFailure } from "../api/register-problems";
import { isRemoved } from "../interactions/interaction-view";
import type { RegisterReader } from "../register/register-reads";
import { dayOfColumn, isInPeriod, type ReportFilters } from "./filters";
import { failedWith, succeeded, type Result } from "./report-types";

const MOST_PAGES = 100;

interface Counted {
  table: "interaction" | "commitment" | "risk";
  fields: string[];
  /** The day the period applies to; undefined for a record in every period. */
  dayOf(row: StoredRecord, filters: ReportFilters): string | undefined;
  /** True for a commitment: with no end date, one due after today counts too. */
  runsOn?: boolean;
  counts(row: StoredRecord): boolean;
}

const KINDS: readonly Counted[] = [
  {
    table: "interaction",
    fields: ["occurredAt", "status", "removal"],
    dayOf: (row) => dayOfColumn(row.occurredAt),
    counts: (row) => row.status === "confirmed" && !isRemoved(row),
  },
  { table: "commitment", fields: ["dueDate"], dayOf: (row) => dayOfColumn(row.dueDate), runsOn: true, counts: () => true },
  // The records store has no "raised on" date; the day the risk was recorded stands for it (ASSUMPTION). With no end
  // date, an open or still-flagged risk counts however old, as in the areas.
  {
    table: "risk",
    fields: ["createdOn", "status", "escalated"],
    dayOf: (row, { noEndDate }) => (noEndDate && (row.status === "open" || row.escalated === true) ? undefined : dayOfColumn(row.createdOn)),
    counts: () => true,
  },
];

/** True when the viewer may be given a restricted record in at least one team scope. */
const mayOpenRestricted = (viewer: UserAccess) => Object.values(viewer.clearance).includes("restricted");

export async function countRestrictedLeftOut(reader: RegisterReader, viewer: UserAccess, filters: ReportFilters): Promise<Result<number>> {
  if (!mayOpenRestricted(viewer)) return succeeded(0);
  const where: Record<string, string> = { sensitivity: "restricted" };
  if (filters.owner === "me") where.responsiblePerson = viewer.hubUserId;
  const counts = KINDS.map(async (kind) => {
    const read = await reader.listAll(kind.table as TableName, { where, fields: kind.fields }, MOST_PAGES);
    if (!read.ok) return read;
    const inPeriod = read.value.rows.filter((row) => kind.counts(row) && isInPeriod(filters, kind.dayOf(row, filters), kind.runsOn));
    return { ok: true as const, count: inPeriod.length };
  });
  let leftOut = 0;
  for (const read of await Promise.all(counts)) {
    if (!read.ok) return failedWith(problemOfStoreFailure(reader.settingsStoreFailure() ?? read.failure, "many"));
    leftOut += read.count;
  }
  return succeeded(leftOut);
}
