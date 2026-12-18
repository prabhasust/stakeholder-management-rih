// F-033 T050 (FR-014; data-model §1.5 `ReconciliationReport`; contract `ReconciliationReport`): what a batch put into the hub, by table.
// The report is worked out from the rows' outcomes, nothing else, so it can be read at any time and equals the snapshot written at sign-off.
// A row with no outcome yet is counted in `sourceRows` and in no other column, so an unfinished batch is never balanced.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { peopleKeysOf } from "./load";

export type ReportTable = "contact" | "account" | "srih_interaction" | "srih_link";

export interface ReconciliationLine {
  table: ReportTable;
  sourceRows: number;
  loaded: number;
  merged: number;
  rejected: number;
  recordsCreated: number;
}

export interface ReconciliationReport {
  batch: string;
  balanced: boolean;
  tables: ReconciliationLine[];
}

/** One line from rows that each count `weight` times: 1 for a record, and the number of people for a link. */
function lineOf(table: ReportTable, rows: readonly StoredRecord[], weight: (row: StoredRecord) => number): ReconciliationLine {
  const sum = (outcome: string): number => rows.filter((row) => row.outcome === outcome).reduce((total, row) => total + weight(row), 0);
  const loaded = sum("loaded");
  // A merged row created nothing: the record was already held, or only had gaps filled.
  return { table, sourceRows: rows.reduce((total, row) => total + weight(row), 0), loaded, merged: sum("merged"), rejected: sum("rejected"), recordsCreated: loaded };
}

const balancedLine = (line: ReconciliationLine): boolean => line.sourceRows === line.loaded + line.merged + line.rejected;

/** The report of a batch of this kind, from all its rows. */
export function reconciliationOf(batchId: string, fileKind: unknown, rows: readonly StoredRecord[]): ReconciliationReport {
  const tables: ReconciliationLine[] = fileKind === "organisations"
    ? [lineOf("account", rows, () => 1)]
    : fileKind === "history"
      ? [lineOf("srih_interaction", rows, () => 1), lineOf("srih_link", rows, (row) => peopleKeysOf(row).length)]
      : [lineOf("contact", rows, () => 1)];
  return { batch: batchId, balanced: tables.every(balancedLine), tables };
}
