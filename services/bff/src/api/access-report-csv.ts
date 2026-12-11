// One page of the access report as CSV (F-006 T089; FR-018; contracts/access-bff.openapi.yaml exportAccessReport:
// "one line per entry, the columns of AccessLogEntry"). The columns are the contract's AccessLogEntry properties, in
// the contract's order. ASSUMPTION: no header line, because the contract counts "at most 10,000 lines, one line per
// entry"; the column order is fixed here and in the contract.
import type { AccessLogEntryView } from "../access/access-log-query";

/** The contract's AccessLogEntry properties, in its order. */
export const REPORT_COLUMNS: ReadonlyArray<keyof AccessLogEntryView> = [
  "id", "time", "user", "requestId", "action", "outcome", "receipt", "recordTable", "recordIds", "partNumber", "partCount",
  "page", "documentsHeld", "recordCount", "fieldNames", "settingKey", "oldValue", "newValue", "oldValueHash", "newValueHash", "oldScope", "newScope",
  "oldSensitivity", "newSensitivity", "childrenReset", "linksReset", "queryRecord", "queryFrom", "queryTo", "entriesReturned",
  "detail",
];

/** A cell that a spreadsheet would read as a formula starts with one of these (CSV injection). */
const FORMULA_START = /^[=+\-@]/;
const NEEDS_QUOTES = /[",\r\n]/;

/** One cell: a list becomes its items joined by spaces; a text a spreadsheet would run is prefixed with `'`. */
function cellOf(value: unknown): string {
  if (value === undefined || value === null) return "";
  const text = Array.isArray(value) ? value.join(" ") : String(value);
  const safe = FORMULA_START.test(text) ? `'${text}` : text;
  return NEEDS_QUOTES.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** The page's lines, one per entry, each ending with a line break. */
export function reportPageOf(entries: readonly AccessLogEntryView[]): string {
  return entries.map((entry) => `${REPORT_COLUMNS.map((column) => cellOf(entry[column])).join(",")}\n`).join("");
}
