// F-033 T041 (FR-001, FR-002, FR-003, FR-008, FR-010, FR-016; research R-13): the stage step. It checks the body of
// `startMigrationBatch`, reads the CSV text with the template, and writes the batch and its rows through CON-08 as the
// steward. Only mapped columns are written; every other column is named in `discardedColumns` and dropped here
// (NFR-PRV-02). A refusal names the property at fault and never a value from the file.
import { randomUUID } from "node:crypto";
import type { AllowedColumn, WorkbookTable } from "../../../../connectors/excel-workbooks/port";
import type { ChangeSetWrite, RecordFields } from "../../../../connectors/record-store/port";
import { readCsv } from "./csv-reader";
import type { MappingTemplate } from "./migration-settings";
import { stageRows, type StagedRow } from "./templates";

/** One change set is 2 to 60 writes (CON-08), and one stage request sends at most 17 of them (research R-13). */
export const WRITES_PER_CHANGE_SET = 60;
export const CHANGE_SETS_PER_PART = 17;

const TEAM_SCOPES = ["network", "retail-facing"] as const;
const SENSITIVITIES = ["general", "sensitive", "restricted"] as const;
const TEMPLATE_CODE = /^[a-z][a-z0-9-]{0,49}$/;
const CSV_FILE_NAME = /^[^/\\]+\.csv$/;
const WORKBOOK_PATH = /^[^\\:*?"<>|]+\.xlsx$/;
const TABLE_NAME = /^[A-Za-z_][A-Za-z0-9_]{0,99}$/;
const MAX_CSV_CHARACTERS = 2_000_000;

export type BatchStart = {
  templateCode: string;
  scope: (typeof TEAM_SCOPES)[number];
  sensitivity: (typeof SENSITIVITIES)[number];
} & ({ csv: { fileName: string; text: string }; workbook?: undefined } | { workbook: { path: string; table: string }; csv?: undefined });

export type Checked<Value> = { ok: true; value: Value } | { ok: false; field: string };

const isObject = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const onlyKeys = (value: Record<string, unknown>, allowed: readonly string[]): string | undefined => Object.keys(value).find((key) => !allowed.includes(key));

/** The body of `startMigrationBatch` against the contract's `BatchStart`: closed, with its limits. Names the first property at fault. */
export function checkedBatchStart(body: unknown): Checked<BatchStart> {
  if (!isObject(body)) return { ok: false, field: "body" };
  const unknown = onlyKeys(body, ["templateCode", "scope", "sensitivity", "csv", "workbook"]);
  if (unknown !== undefined) return { ok: false, field: unknown.slice(0, 60) };
  const { templateCode, scope, sensitivity, csv, workbook } = body;
  if (typeof templateCode !== "string" || !TEMPLATE_CODE.test(templateCode)) return { ok: false, field: "templateCode" };
  if (!TEAM_SCOPES.includes(scope as never)) return { ok: false, field: "scope" };
  if (!SENSITIVITIES.includes(sensitivity as never)) return { ok: false, field: "sensitivity" };
  // Exactly one of the two sources (contract oneOf).
  if ((csv === undefined) === (workbook === undefined)) return { ok: false, field: csv === undefined ? "csv" : "workbook" };
  const common = { templateCode, scope: scope as BatchStart["scope"], sensitivity: sensitivity as BatchStart["sensitivity"] };
  if (csv !== undefined) {
    if (!isObject(csv) || onlyKeys(csv, ["fileName", "text"]) !== undefined) return { ok: false, field: "csv" };
    const { fileName, text } = csv;
    if (typeof fileName !== "string" || fileName.length < 1 || fileName.length > 200 || !CSV_FILE_NAME.test(fileName)) return { ok: false, field: "csv" };
    if (typeof text !== "string" || text.length < 1 || text.length > MAX_CSV_CHARACTERS) return { ok: false, field: "csv" };
    return { ok: true, value: { ...common, csv: { fileName, text } } };
  }
  if (!isObject(workbook) || onlyKeys(workbook, ["path", "table"]) !== undefined) return { ok: false, field: "workbook" };
  const { path, table } = workbook;
  // No `..` in the path: it is relative to the steward's own drive root (contract).
  if (typeof path !== "string" || path.length < 1 || path.length > 400 || !WORKBOOK_PATH.test(path) || path.split("/").includes("..")) return { ok: false, field: "workbook" };
  if (typeof table !== "string" || !TABLE_NAME.test(table)) return { ok: false, field: "workbook" };
  return { ok: true, value: { ...common, workbook: { path, table } } };
}

export type StagePlan =
  | { ok: true; rows: StagedRow[]; discardedColumns: string[]; sourceName: string }
  | { ok: false; field: "file" | "templateCode"; detail?: string };

/** Reads the CSV text with the template. A file that is not in the template's shape stages nothing (400 naming `file`). */
export function planCsvStage(template: MappingTemplate, csv: { fileName: string; text: string }): StagePlan {
  if (template.source !== "aria-extract") return { ok: false, field: "templateCode" };
  const read = readCsv(csv.text);
  if (!read.ok) return { ok: false, field: "file" };
  const staged = stageRows(template, read.columns, read.rows);
  if (staged.ok) return { ok: true, rows: staged.rows, discardedColumns: staged.discardedColumns, sourceName: csv.fileName };
  // The expected column names are the template's, so naming them tells the steward nothing from the file.
  return { ok: false, field: "file", detail: staged.refusal === "missing_columns" ? `Expected columns: ${staged.expectedColumns.join(", ")}` : undefined };
}

/**
 * The columns the workbooks connector may read for a template: its key column and its mapped columns, and no other
 * (NFR-PRV-02). Both data classes of SYS-022 are readable; a column the template does not name is never asked for.
 */
export function workbookColumnsFor(template: MappingTemplate): AllowedColumn[] {
  return [template.keyColumn, ...template.columns.map((column) => column.sourceColumn)].map((header) => ({ header, dataClass: "general-personal" }));
}

/** Reads a workbook table with the template. The columns the connector left out are the discarded columns, by name only. */
export function planWorkbookStage(template: MappingTemplate, table: WorkbookTable, workbookPath: string): StagePlan {
  if (template.source !== "se-master-spreadsheet") return { ok: false, field: "templateCode" };
  // A blank cell reads as empty text; a number or yes/no cell reads as its text.
  const cells = table.rows.map((row) => row.values.map((value) => (value === null ? "" : String(value))));
  const staged = stageRows(template, table.columns, cells);
  if (staged.ok) return { ok: true, rows: staged.rows, discardedColumns: table.omittedColumns, sourceName: workbookPath.split("/").at(-1) ?? workbookPath };
  return { ok: false, field: "file", detail: staged.refusal === "missing_columns" ? `Expected columns: ${staged.expectedColumns.join(", ")}` : undefined };
}

/** The stored fields of the batch, created with no rows counted yet: the count is set once every row is written. */
export function newBatchFields(template: MappingTemplate, start: BatchStart, plan: Extract<StagePlan, { ok: true }>, stewardId: string): RecordFields {
  return {
    source: template.source, status: "staged", templateCode: template.code, fileKind: template.fileKind, sourceName: plan.sourceName,
    startedBy: stewardId, rowCount: 0, discardedColumns: JSON.stringify(plan.discardedColumns),
    scope: start.scope, sensitivity: start.sensitivity,
  };
}

function rowWrite(batchId: string, row: StagedRow, start: BatchStart): ChangeSetWrite {
  return {
    action: "create", table: "migration-row", id: randomUUID(),
    fields: {
      migrationBatch: batchId, status: "staged", rowData: JSON.stringify(row.rowData), rowNumber: row.rowNumber, sourceKey: row.sourceKey,
      checkResult: "unchecked", scope: start.scope, sensitivity: start.sensitivity,
    },
  };
}

/**
 * The change sets of a stage, in order. The first holds the batch and the first rows; each later one holds up to 60 rows.
 * They are written in parts of at most 17 (research R-13), so no request is larger than a 1,000-row CSV's.
 */
export function stageChangeSets(batchId: string, batchFields: RecordFields, rows: readonly StagedRow[], start: BatchStart): ChangeSetWrite[][] {
  const writes: ChangeSetWrite[] = [
    { action: "create", table: "migration-batch", id: batchId, fields: batchFields },
    ...rows.map((row) => rowWrite(batchId, row, start)),
  ];
  const sets: ChangeSetWrite[][] = [];
  for (let at = 0; at < writes.length; at += WRITES_PER_CHANGE_SET) sets.push(writes.slice(at, at + WRITES_PER_CHANGE_SET));
  // A change set holds at least 2 writes: a lone row at the end joins the set before it, which then holds 61 writes at most
  // only when 60 + 1; avoid that by moving one row down to the last set instead.
  const last = sets.at(-1);
  if (last && last.length === 1 && sets.length > 1) {
    const before = sets[sets.length - 2];
    last.unshift(before.pop()!);
  }
  return sets;
}
