// The warehouse mock's faults that change what it holds or reports (mock specification section 5). `down`, `slow`,
// `throttled` and `bad_data` are answered by the shared core; these three need the load itself.
import { loadChecksum } from "../../connectors/shared/load-checksum";
import type { HeldRow, WarehouseRunSettings } from "./store";

/** The id of the one extra row `reconciliationFault: "extra_row"` makes up. It is in no seed. */
export const EXTRA_ROW_ID = "5eed0f04-0000-4000-8000-0000000e0001";

/** `duplicate`: the last row of the batch is delivered twice. WM-05 then keeps one row per `sourceRecordId`. */
export function deliveredRows<Row>(rows: readonly Row[], faultMode: string): Row[] {
  return faultMode === "duplicate" && rows.length > 0 ? [...rows, rows[rows.length - 1]] : [...rows];
}

/** `failAfterRows: n`: the first n rows are kept and the rest are lost (IT-81). No setting keeps every row. */
export function rowsKept<Row>(rows: readonly Row[], settings: WarehouseRunSettings): { kept: Row[]; failed: boolean } {
  const limit = settings.failAfterRows;
  return limit !== undefined && limit < rows.length ? { kept: rows.slice(0, limit), failed: true } : { kept: [...rows], failed: false };
}

/** One value of one row altered, so the count agrees and only the checksum differs (DS-14). */
function withChangedValue(rows: readonly HeldRow[]): HeldRow[] {
  const [first, ...rest] = [...rows].sort((left, right) => (left.sourceRecordId < right.sourceRecordId ? -1 : 1));
  if (!first) return [];
  const changedField = Object.entries(first.fields).find(([, value]) => typeof value === "string");
  const changed = changedField
    ? { ...first, fields: { ...first.fields, [changedField[0]]: `${changedField[1] as string} (changed)` } }
    : { ...first, loadTime: "2000-01-01T00:00:00.000Z" };
  return [changed, ...rest];
}

/** The count and checksum the warehouse reports for the rows it holds, with the run's reconciliation fault applied (T-WH-04). */
export function reportedCountAndChecksum(held: readonly HeldRow[], settings: WarehouseRunSettings): { rowCount: number; checksum: string } {
  let rows = [...held];
  if (settings.reconciliationFault === "extra_row") {
    rows = [...rows, { sourceRecordId: EXTRA_ROW_ID, sourceTable: "commitment", scope: "network", sensitivity: "general", loadTime: rows[0]?.loadTime ?? "2000-01-01T00:00:00.000Z", fields: { title: "Synthetic extra row" } }];
  } else if (settings.reconciliationFault === "changed_value") {
    rows = withChangedValue(rows);
  }
  return { rowCount: rows.length, checksum: loadChecksum(rows) };
}
