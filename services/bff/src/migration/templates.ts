// F-033 T040 (FR-001, FR-003, FR-008; data-model §1.2 and §1.3): turns the rows of a file or table into staged rows
// with a mapping template. Only the columns the template maps are kept, under their hub field names; every other
// column is named in `discardedColumns` and its values are dropped here, before anything is stored (NFR-PRV-02).
// A refusal names a reason and column names only, never a value from the file.
import { isProhibitedColumn, type MappingTemplate } from "./migration-settings";

/** DEC-F033-06: a workbook table holds at most 2,000 rows; a CSV file is held to 1,000 earlier, by the reader. */
export const MAX_STAGED_ROWS = 2000;
const MAX_SOURCE_KEY_CHARACTERS = 100;
const MAX_ROW_DATA_CHARACTERS = 20_000;

export interface StagedRow {
  /** Position in the file or table, from 1. */
  rowNumber: number;
  /** The template's key column: the ARIA id or the spreadsheet row id, used for re-import (FR-009). */
  sourceKey: string;
  /** Mapped fields only, by hub field name. */
  rowData: Record<string, string>;
}

export type StageResult =
  | { ok: true; rows: StagedRow[]; discardedColumns: string[] }
  | { ok: false; refusal: "template_refused" | "duplicate_columns" | "empty" | "too_many_rows" }
  | { ok: false; refusal: "missing_columns"; missingColumns: string[]; expectedColumns: string[] }
  | { ok: false; refusal: "bad_row"; rowNumber: number };

/** The template with this code, or undefined (also when the stored templates did not validate and read as null). */
export function findTemplate(templates: readonly MappingTemplate[] | null, code: string): MappingTemplate | undefined {
  return templates?.find((template) => template.code === code);
}

export function stageRows(template: MappingTemplate, columns: readonly string[], rows: ReadonlyArray<readonly string[]>): StageResult {
  // The settings check already refuses a prohibited column; checking again at use means a template that got past it
  // (an older stored value) still stages nothing (fail closed, FR-003).
  const expectedColumns = [template.keyColumn, ...template.columns.map((column) => column.sourceColumn)];
  if (expectedColumns.some(isProhibitedColumn)) return { ok: false, refusal: "template_refused" };

  const missingColumns = [template.keyColumn, ...template.columns.filter((column) => column.required).map((column) => column.sourceColumn)]
    .filter((name) => !columns.includes(name));
  if (missingColumns.length > 0) return { ok: false, refusal: "missing_columns", missingColumns, expectedColumns };
  // Two columns of one name would leave it to luck which value is used.
  if (expectedColumns.some((name) => columns.filter((column) => column === name).length > 1)) return { ok: false, refusal: "duplicate_columns" };

  if (rows.length === 0) return { ok: false, refusal: "empty" };
  if (rows.length > MAX_STAGED_ROWS) return { ok: false, refusal: "too_many_rows" };

  const keyIndex = columns.indexOf(template.keyColumn);
  const mapped = template.columns.flatMap((column) => (columns.includes(column.sourceColumn) ? [{ index: columns.indexOf(column.sourceColumn), hubField: column.hubField }] : []));
  const staged: StagedRow[] = [];
  for (const [position, row] of rows.entries()) {
    const rowNumber = position + 1;
    const sourceKey = (row[keyIndex] ?? "").trim();
    // ASSUMPTION: a row with no key, or one longer than the 100 characters the field holds, cannot be re-imported
    // safely (FR-009), so the file is refused rather than the row quietly changed.
    if (sourceKey === "" || sourceKey.length > MAX_SOURCE_KEY_CHARACTERS) return { ok: false, refusal: "bad_row", rowNumber };
    const rowData: Record<string, string> = {};
    for (const { index, hubField } of mapped) rowData[hubField] = row[index] ?? "";
    if (JSON.stringify(rowData).length > MAX_ROW_DATA_CHARACTERS) return { ok: false, refusal: "bad_row", rowNumber };
    staged.push({ rowNumber, sourceKey, rowData });
  }
  const discardedColumns = columns.filter((name) => !expectedColumns.includes(name));
  return { ok: true, rows: staged, discardedColumns };
}
