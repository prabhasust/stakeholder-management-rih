// The one mapping between Graph workbook names and hub names, CON-07 (FR-034, FR-035, FR-038; port contract).
// Every function builds a new hub value from the fields the table below lists, so any other Graph field is dropped here
// and no Graph data type leaves the connector (CF-03).
//
//   Graph                                   hub
//   table row `index`                       WorkbookRow.rowIndex
//   table row `values[0]` (one row of cells) WorkbookRow.values
//   column `name`                           WorkbookTable.columns[] (readable) or omittedColumns[] (named only)
//   drive item `id`                         never leaves the connector (it is only the address of the next call)
import type { AllowedColumn, CellValue, WorkbookRow, WorkbookTable } from "./port";

/** A Graph table row: its position and one row of cells inside a list, as Graph nests them. */
export interface GraphTableRow {
  index: number;
  values: CellValue[][];
}

/**
 * The data classes SYS-022 may carry (the catalogue: `general`, `general-personal`; Q5 interim A, NFR-INT-08). A column
 * of any other class is never read, even when the caller lists it.
 */
export const WORKBOOKS_READABLE_CLASSES: readonly string[] = ["general", "general-personal"];

/** A text that starts with one of these would be read by Excel as a formula (threat T-04), so a write puts `'` in front of it. */
const FORMULA_STARTS = ["=", "+", "-", "@"];

/** A cell as it is written: a text that could run as a formula gets a leading `'`, so Excel keeps it as text. */
export function toWrittenCell(value: CellValue): CellValue {
  return typeof value === "string" && FORMULA_STARTS.includes(value.charAt(0)) ? `'${value}` : value;
}

/**
 * A cell as it is read: the `'` a write put in front of a formula-like text is taken off again (the round trip of TS-25), and
 * an empty cell is `null`, as the port says. A text the user typed that starts with `'` and then a formula character reads
 * the same way; that is the price of the rule and is accepted.
 */
export function toReadCell(value: CellValue): CellValue {
  if (value === "") return null;
  return typeof value === "string" && value.charAt(0) === "'" && FORMULA_STARTS.includes(value.charAt(1)) ? value.slice(1) : value;
}

export function toWorkbookRow(row: GraphTableRow): WorkbookRow {
  return { rowIndex: row.index, values: [...(row.values[0] ?? [])] };
}

/**
 * Keeps the columns the caller may read: listed in `allowedColumns` with a class SYS-022 carries. The rest are named,
 * never read: their values are cut out of every row here, so they go no further than this function.
 */
export function toWorkbookTable(table: string, columnNames: readonly string[], graphRows: readonly GraphTableRow[], allowedColumns: readonly AllowedColumn[]): WorkbookTable {
  const readable = (name: string): boolean => allowedColumns.some((column) => column.header === name && WORKBOOKS_READABLE_CLASSES.includes(column.dataClass));
  const keptPositions = columnNames.flatMap((name, position) => (readable(name) ? [position] : []));
  return {
    table,
    columns: keptPositions.map((position) => columnNames[position]),
    omittedColumns: columnNames.filter((name) => !readable(name)),
    rows: graphRows.map((graphRow) => {
      const row = toWorkbookRow(graphRow);
      return { rowIndex: row.rowIndex, values: keptPositions.map((position) => toReadCell(row.values[position])) };
    }),
  };
}
