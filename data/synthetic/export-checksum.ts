// F-042 (FR-029, SYN-KEY-06; data-model section 9.2): `contentChecksum`, used by the generator and the tests only, never by a
// connector, a mock or the hub. It says whether the right content was sent. (`loadChecksum` in `connectors/shared` is a different
// check: it says whether the target holds what was sent.)
//
// A date or date-time value is replaced by its distance from T, the pack's anchor date. A seed is moved to a new day by whole
// days, and the anchor moves with it, so the checksum stays the same from one day to the next. `loadTime` is left out for the
// same reason: it is the moment of the load, not content.
import { createHash } from "node:crypto";
import { canonicalJson } from "./canonical-json";

export type ExportTable = "interaction" | "commitment" | "risk";

/**
 * The fields sent when the approved list is `["general"]`: the bold fields of data-model section 3.2. Tests and the generator
 * use this one list, so the answer key and the check of it cannot drift apart.
 */
export const GENERAL_FIELDS: Record<ExportTable, readonly string[]> = {
  interaction: ["subject", "interactionType", "occurredAt", "sourceType", "status"],
  commitment: ["title", "dueDate", "status", "sourceInteraction"],
  risk: ["title", "category", "likelihood", "consequence", "rating", "status", "escalated", "escalatedOn"],
};

/** A row as the checksum reads it. A warehouse row's id is `sourceRecordId`; a report row's `rowId` is passed in the same place. */
export interface ChecksumRow {
  sourceRecordId: string;
  sourceTable: string;
  scope: string;
  sensitivity: string;
  fields: Record<string, unknown>;
  /** Ignored, so a test that loads on another day gets the same checksum. */
  loadTime?: string;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}(T[0-9:.]+(Z|[+-]\d{2}:?\d{2})?)?$/;

/** "T+<milliseconds>ms" or "T-<milliseconds>ms": how far a date is from the anchor. */
function offsetFromT(value: string, anchorT: string): string {
  const distance = Date.parse(value) - Date.parse(anchorT);
  return `T${distance < 0 ? "-" : "+"}${Math.abs(distance)}ms`;
}

function withoutDates(fields: Record<string, unknown>, anchorT: string): Record<string, unknown> {
  return Object.fromEntries(Object.entries(fields).map(([name, value]) => [name, typeof value === "string" && DATE_PATTERN.test(value) ? offsetFromT(value, anchorT) : value]));
}

/** SHA-256 over the rows sorted by id, each with its id, table, scope, sensitivity and fields (dates as offsets from T). */
export function contentChecksum(rows: readonly ChecksumRow[], anchorT: string): string {
  const content = [...rows]
    .sort((a, b) => (a.sourceRecordId < b.sourceRecordId ? -1 : a.sourceRecordId > b.sourceRecordId ? 1 : 0))
    .map((row) => ({ sourceRecordId: row.sourceRecordId, sourceTable: row.sourceTable, scope: row.scope, sensitivity: row.sensitivity, fields: withoutDates(row.fields, anchorT) }));
  return createHash("sha256").update(canonicalJson(content)).digest("hex");
}
