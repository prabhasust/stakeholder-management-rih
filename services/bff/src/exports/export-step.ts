// F-033 T074 (FR-030 to FR-033, NFR-003; contracts/migration-bff.openapi.yaml exportListToExcel and refreshListWorkbook): the steps
// an export and a refresh share. The list is read as the user through F-006 `exportAllRows`, which decides every row, masks the
// fields the user may not see, writes one access-log entry and sends one `record.export` event with the row count. This file then
// applies the one rule of what a workbook may hold (Q5 option A, final): a column is written when its class is `general` or
// `general-personal`, and a row when its level is `general` and its scope is not ring-fenced. Whatever is not written is counted and
// named in the About table, never written. Nothing here holds a token, starts a timer or keeps anything between calls.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { AllowedColumn, CellValue } from "../../../../connectors/excel-workbooks/port";
import { exportAllRows } from "../access/access-reads";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { problem, problemOfWrite, refused } from "../api/register-write-doors";
import type { RegisterReader } from "../register/register-reads";
import { exportListOf, storeQueryOf, type ExportColumn, type ExportList, type ExportQuery } from "./export-lists";
import type { UserWorkbooks } from "./workbooks-gateway";

/** A workbook holds at most this many list rows (the connector's own limit, FR-030). */
export const MAX_EXPORT_ROWS = 10_000;
/** The classes a workbook may carry (FS-ACC-03; Q5 option A). */
const WORKBOOK_CLASSES: readonly string[] = ["general", "general-personal"];
/** A scope that is ring-fenced is never written to a workbook (FS-ACC-04). */
const RING_FENCED_SCOPES: readonly string[] = ["retail-facing"];
/** The words in the About table while the connector is simulated (P-09). */
export const SIMULATED_NOTE = "SIMULATED DATA – not real records";

const ABOUT_COLUMNS: readonly AllowedColumn[] = [{ header: "item", dataClass: "general" }, { header: "value", dataClass: "general" }];
const LIST_KEY_COLUMN: readonly AllowedColumn[] = [{ header: "Record id", dataClass: "general" }];

const conflict = (detail: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "conflict", detail } });

/** What the caller sent: the list, what they said about it, and whether they confirmed replacing a workbook. */
export interface ExportInput {
  list: ExportList;
  query: ExportQuery;
  confirmReplace: boolean;
}

type Checked<Value> = { ok: true; value: Value } | { ok: false; outcome: RegisterDoorOutcome };

const isPlainObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * The body of an export or a refresh. Only the properties the contract names are accepted, so a workbook path, a user or any other
 * property is refused by name; the list must be a registered one; the query is checked as the list's own page would check it.
 */
export function checkedExportBody(body: unknown, kind: "export" | "refresh"): Checked<ExportInput> {
  const refuse = (field: string): Checked<ExportInput> => ({ ok: false, outcome: refused(field) });
  if (!isPlainObject(body)) return refuse("body");
  const allowed = kind === "export" ? ["listId", "query", "confirmReplace"] : ["listId", "confirmReplace"];
  const unknown = Object.keys(body).find((property) => !allowed.includes(property));
  if (unknown !== undefined) return refuse(unknown.slice(0, 60));
  const list = typeof body.listId === "string" ? exportListOf(body.listId) : undefined;
  if (list === undefined) return refuse("listId");
  if (body.confirmReplace !== undefined && typeof body.confirmReplace !== "boolean") return refuse("confirmReplace");
  if (kind === "refresh" && body.confirmReplace === undefined) return refuse("confirmReplace");
  if (body.query !== undefined && !isPlainObject(body.query)) return refuse("query");
  const query = (body.query ?? {}) as ExportQuery;
  const unknownQuery = Object.keys(query).find((property) => !["filters", "search", "sort"].includes(property));
  if (unknownQuery !== undefined) return refuse("query");
  const store = storeQueryOf(list, query);
  if (!store.ok) return refuse(store.field);
  return { ok: true, value: { list, query, confirmReplace: body.confirmReplace === true } };
}

/** A cell as a workbook holds it: text, a number, a yes/no, or empty. Anything else is written as its text. */
function cellOf(value: unknown): CellValue {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
  return JSON.stringify(value);
}

/**
 * Whether a row may be written to a workbook at all: general level, a scope that is not ring-fenced (Q5 option A), and not archived.
 * An archived row is read so that it is counted among the rows left out; it is never written.
 */
export const rowMayLeave = (record: StoredRecord): boolean =>
  record.sensitivity === "general" && !RING_FENCED_SCOPES.includes(String(record.scope)) && record.state !== "archived";

const mayCarry = (column: ExportColumn): boolean => WORKBOOK_CLASSES.includes(column.dataClass);

/** The words of a failed read of the list: a refusal, a hidden filter field, a log that is down, or the usual store failure. */
function problemOfRead(reader: RegisterReader, failure: Parameters<typeof problemOfWrite>[1]): RegisterDoorOutcome {
  switch (failure.error.category as string) {
    case "not_allowed": case "not_found": return problem("not_allowed");
    case "log_unavailable": return problem("log_unavailable");
    case "bad_data": return refused(failure.error.fieldName ?? "query");
    default: return problemOfWrite(reader, failure);
  }
}

/** The About table: what the export was, as the user can read it in the workbook (data-model §4.2). */
function aboutOf(input: ExportInput, facts: { exportedAt: string; leftOutColumns: readonly string[]; leftOutRowCount: number; simulated: boolean }): Array<[string, string]> {
  const about: Array<[string, string]> = [
    ["list", input.list.listId],
    ["filters", JSON.stringify(input.query.filters ?? {})],
    ["sort", input.query.sort ?? ""],
    ["exportedAt", facts.exportedAt],
    ["leftOutColumns", JSON.stringify(facts.leftOutColumns)],
    ["leftOutRowCount", String(facts.leftOutRowCount)],
  ];
  if (facts.simulated) about.push(["simulatedNote", SIMULATED_NOTE]);
  return about;
}

/** Where the workbook for a list is: the setting's folder in the user's own drive. The caller never gives a path. */
export const workbookPathOf = (folder: string, listId: string): string => `${folder}/${listId}.xlsx`;

/** Whether the user's own workbook for the list is already there, found by reading the one column that would be replaced. */
async function workbookExists(workbooks: UserWorkbooks, path: string): Promise<Checked<boolean>> {
  const read = await workbooks.readTable(path, "SRIHList", LIST_KEY_COLUMN);
  if (read.status === "success") return { ok: true, value: true };
  switch (read.error.category) {
    case "not_found": return { ok: true, value: false };
    // A table larger than the port reads is a workbook that is there.
    case "bad_data": return { ok: true, value: true };
    default: return { ok: false, outcome: problem("unavailable") };
  }
}

export interface ExportRun {
  reader: RegisterReader;
  workbooks: UserWorkbooks;
  folder: string;
  now: Date;
  input: ExportInput;
  /** True for a refresh: the workbook is replaced, and the reply says so. */
  refreshed: boolean;
}

/**
 * Reads the list as the user, writes the workbook through CON-07 into the user's own drive, and answers the contract's
 * `ExportResult`. An existing workbook is replaced only when the caller confirmed (`refresh_overwrites` otherwise, before anything is
 * read or logged).
 */
export async function runExport(run: ExportRun): Promise<RegisterDoorOutcome> {
  const { reader, workbooks, input, refreshed } = run;
  const path = workbookPathOf(run.folder, input.list.listId);
  const replace = input.confirmReplace || refreshed;
  if (!replace) {
    const exists = await workbookExists(workbooks, path);
    if (!exists.ok) return exists.outcome;
    if (exists.value) return conflict("refresh_overwrites");
  }

  const store = storeQueryOf(input.list, input.query);
  if (!store.ok) return refused(store.field);
  // Only the columns a workbook may carry are asked for; the rest are named as left out and never read.
  const carried = input.list.columns.filter(mayCarry);
  const fields = [...new Set([...carried.map((column) => column.field), "state"])];
  const read = await exportAllRows(reader.request, input.list.table, { ...store.value, includeArchived: true, fields }, MAX_EXPORT_ROWS, rowMayLeave);
  if (read.status === "failure") return problemOfRead(reader, read);
  if (read.value.tooMany) return conflict("too_many_rows");

  // A column hidden from this user (their column profile) is left out as well: its values are null here, and a null would
  // otherwise look like an empty value.
  const written = carried.filter((column) => !read.value.hiddenFields.includes(column.field));
  const leftOutColumns = input.list.columns.filter((column) => !written.includes(column)).map((column) => column.header);
  const rows = read.value.rows.map((record) => written.map((column) => cellOf(record[column.field])));
  const about = aboutOf(input, { exportedAt: run.now.toISOString(), leftOutColumns, leftOutRowCount: read.value.leftOut, simulated: workbooks.mode === "simulated" });

  const result = await workbooks.writeListTable({
    path, list: { columns: written.map(({ header, dataClass }) => ({ header, dataClass })), rows }, about, replaceExisting: replace,
  });
  if (result.status === "failure") {
    if (result.error.category === "conflict") return conflict("refresh_overwrites");
    if (result.error.category === "timeout") return problem("outcome_unknown");
    // Not found, refused and the rest mean the workbook service could not take it: fail closed.
    return problem("unavailable");
  }
  return {
    kind: "ok",
    body: {
      listId: input.list.listId, workbookName: `${input.list.listId}.xlsx`, openUrl: result.value.openUrl ?? null, rowCount: rows.length,
      leftOutColumns, leftOutRowCount: read.value.leftOut, refreshed,
    },
  };
}

/**
 * What a refresh reads back from the user's own workbook: the list's filters and sort, from the About table. They are text a
 * person may have edited, so they are checked exactly like a new request (untrusted, NFR-INT-13); a workbook for another list, or one
 * that does not check, is refused naming `SRIHAbout`. A missing workbook or table is `not found`.
 */
export async function readBackQuery(workbooks: UserWorkbooks, folder: string, list: ExportList): Promise<Checked<ExportQuery>> {
  const read = await workbooks.readTable(workbookPathOf(folder, list.listId), "SRIHAbout", ABOUT_COLUMNS);
  if (read.status === "failure") {
    return { ok: false, outcome: read.error.category === "not_found" ? problem("not_found") : read.error.category === "bad_data" ? refused("SRIHAbout") : problem("unavailable") };
  }
  const bad = { ok: false, outcome: refused("SRIHAbout") } as const;
  const itemColumn = read.value.columns.indexOf("item");
  const valueColumn = read.value.columns.indexOf("value");
  if (itemColumn < 0 || valueColumn < 0) return bad;
  const items = new Map(read.value.rows.map((row) => [String(row.values[itemColumn]), row.values[valueColumn]]));
  if (items.get("list") !== list.listId) return bad;
  let filters: unknown;
  try {
    filters = JSON.parse(String(items.get("filters") ?? "{}"));
  } catch {
    return bad;
  }
  if (!isPlainObject(filters)) return bad;
  const sort = items.get("sort");
  const query: ExportQuery = { filters: filters as Record<string, string>, ...(typeof sort === "string" && sort !== "" ? { sort } : {}) };
  return storeQueryOf(list, query).ok ? { ok: true, value: query } : bad;
}

/** Whether the list's `refresh_overwrites` question must be asked: a refresh always replaces, so it needs the confirmation. */
export const needsConfirmation = (input: ExportInput): boolean => !input.confirmReplace;
