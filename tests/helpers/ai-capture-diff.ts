// What a call changed in the records mock: two snapshots (`recordsSnapshot`) compared row by row (F-020 T064, TS T-INJ-01).
// A changed row shows once as the row it was (`removed`) and once as the row it is (`added`). Test code only.
import type { ColumnValues } from "../../mocks/record-store/store";

export interface EntitySetChange {
  entitySet: string;
  removed: ColumnValues[];
  added: ColumnValues[];
}

/** Every entity set whose rows are not the same in both snapshots, with the rows that went and the rows that came. */
export function changesBetween(before: Record<string, ColumnValues[]>, after: Record<string, ColumnValues[]>): EntitySetChange[] {
  const changes: EntitySetChange[] = [];
  for (const entitySet of Object.keys(after)) {
    const textsBefore = new Set((before[entitySet] ?? []).map((row) => JSON.stringify(row)));
    const textsAfter = new Set(after[entitySet].map((row) => JSON.stringify(row)));
    const removed = (before[entitySet] ?? []).filter((row) => !textsAfter.has(JSON.stringify(row)));
    const added = after[entitySet].filter((row) => !textsBefore.has(JSON.stringify(row)));
    if (removed.length > 0 || added.length > 0) changes.push({ entitySet, removed, added });
  }
  return changes;
}

/** The columns whose value differs between two versions of one row. */
export function columnsThatDiffer(was: ColumnValues, now: ColumnValues): string[] {
  return [...new Set([...Object.keys(was), ...Object.keys(now)])].filter((column) => JSON.stringify(was[column]) !== JSON.stringify(now[column])).sort();
}
