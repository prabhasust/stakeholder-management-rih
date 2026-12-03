// CON-08's mapping for the compliance reviewer's list of access log entries (F-006 T087; RS-15,
// record-store-access.openapi.yaml listAccessLogEntries; data-model section 8). Builds the `$filter` from checked
// values only, so nothing a caller sends can change the filter's shape, and turns a stored row back into the
// canonical entry (`srih_<field>` columns, `createdon` the time, `_createdby_value` the writer).
import type { AccessLogEntryRow } from "../../packages/canonical-model/types";
import { FieldError } from "./mapping";
import type { AccessLogListQuery } from "./port";

const TABLE_PATTERN = /^[a-z][a-z0-9_]{0,63}$/;
const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** An OData date-time literal in UTC, as the store sends `createdon`. */
const TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

/** The canonical fields of an entry; each is stored as `srih_` and its name in lower case (as accessLogBodyOf writes it). */
const ENTRY_FIELDS: ReadonlyArray<keyof AccessLogEntryRow> = [
  "actingUser", "requestId", "action", "outcome", "receipt", "recordTable", "recordIds", "recordCount", "partNumber",
  "partCount", "page", "documentsHeld", "fieldNames", "settingKey", "oldValueHash", "newValueHash", "oldScope", "newScope",
  "oldSensitivity", "newSensitivity", "childrenReset", "linksReset", "queryRecord", "queryFrom", "queryTo",
  "entriesReturned", "detail",
];

function checked(value: string | undefined, pattern: RegExp, fieldName: string): string | undefined {
  if (value === undefined) return undefined;
  if (!pattern.test(value)) throw new FieldError(fieldName, `${fieldName} is not in the accepted form`);
  return value;
}

/** A UTC time literal for the filter; any ISO 8601 time with an offset is turned into UTC first. */
function utcTimeOf(value: string | undefined, fieldName: string): string | undefined {
  if (value === undefined) return undefined;
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) throw new FieldError(fieldName, `${fieldName} is not a date-time`);
  return checked(new Date(parsed).toISOString(), TIME_PATTERN, fieldName);
}

/** The `$filter` of a list query, or undefined for no filter. Throws FieldError naming a value outside its form. */
export function accessLogFilterOf(query: AccessLogListQuery): string | undefined {
  const table = checked(query.recordTable, TABLE_PATTERN, "recordTable");
  const id = checked(query.recordId, ID_PATTERN, "recordId");
  const from = utcTimeOf(query.from, "from");
  const to = utcTimeOf(query.to, "to");
  const terms = [
    ...(table === undefined ? [] : [`srih_recordtable eq '${table}'`]),
    ...(id === undefined ? [] : [`contains(srih_recordids,'${id}')`]),
    ...(from === undefined ? [] : [`createdon ge ${from}`]),
    ...(to === undefined ? [] : [`createdon lt ${to}`]),
  ];
  return terms.length === 0 ? undefined : terms.join(" and ");
}

/** Whether `createdon` is a date-time, as AccessLogEntryRow types it. */
export function isStoreTime(value: unknown): boolean {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

/** Whether `_createdby_value` is a uuid, as AccessLogEntryRow types it. */
export function isStoreWriter(value: unknown): boolean {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

/** A stored row as the canonical entry. Columns the entry does not name are left out. */
export function accessLogEntryOfRow(row: Record<string, unknown>): AccessLogEntryRow {
  const entry: Record<string, unknown> = {
    id: row.srih_accesslogentryid, time: row.createdon, writer: row._createdby_value,
  };
  for (const field of ENTRY_FIELDS) {
    const value = row[`srih_${field.toLowerCase()}`];
    if (value !== undefined && value !== null) entry[field] = value;
  }
  return entry as AccessLogEntryRow;
}
