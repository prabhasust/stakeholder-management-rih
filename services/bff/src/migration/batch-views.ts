// F-033 T041 (FR-001, FR-011; contracts/migration-bff.openapi.yaml MigrationBatch and MigrationRow): turns the rows the
// store holds into the shapes the doors answer. Nothing here reads the store; a door passes in what it has read.
// The row data is kept in the store as JSON text (data-model §1.2) and is parsed here, never trusted to be an object.
import type { StoredRecord } from "../../../../connectors/record-store/port";

export interface HubUserRef {
  id: string;
  displayName: string;
}

export interface BatchCounts {
  unchecked: number;
  exceptions: number;
  loaded: number;
  merged: number;
  rejected: number;
  pending: number;
}

const text = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

/** The text of a JSON column as a value of the shape asked for, or the fallback when it is missing or does not parse. */
function parsedJson<Value>(stored: unknown, fallback: Value): Value {
  if (typeof stored !== "string") return fallback;
  try {
    return JSON.parse(stored) as Value;
  } catch {
    return fallback;
  }
}

/** The fields of a stored row a count needs. */
export const COUNTED_ROW_FIELDS = ["checkResult", "outcome", "stewardAction"];

/**
 * The counts by outcome (contract `counts`). ASSUMPTION: `pending` is the number of exception rows the steward has not
 * yet acted on, the ones that still stop a load (FS-MIG-03); the contract names the count and does not define it.
 */
export function countsOf(rows: ReadonlyArray<Record<string, unknown>>): BatchCounts {
  const counts: BatchCounts = { unchecked: 0, exceptions: 0, loaded: 0, merged: 0, rejected: 0, pending: 0 };
  for (const row of rows) {
    if (row.outcome === "loaded") counts.loaded += 1;
    else if (row.outcome === "merged") counts.merged += 1;
    else if (row.outcome === "rejected") counts.rejected += 1;
    if (row.checkResult === "unchecked" || row.checkResult === undefined) counts.unchecked += 1;
    if (row.checkResult === "exception") {
      counts.exceptions += 1;
      // A row the check rejected has an outcome and needs no action, so it never holds a load back.
      if (!text(row.stewardAction) && !text(row.outcome)) counts.pending += 1;
    }
  }
  return counts;
}

export function batchView(batch: StoredRecord, counts: BatchCounts, startedBy: HubUserRef, signedOffBy?: HubUserRef) {
  return {
    id: batch.id,
    version: batch.version,
    source: batch.source,
    templateCode: text(batch.templateCode) ?? "",
    fileKind: batch.fileKind,
    sourceName: text(batch.sourceName) ?? "",
    status: batch.status,
    startedBy,
    rowCount: Number(batch.rowCount ?? 0),
    counts,
    discardedColumns: parsedJson<string[]>(batch.discardedColumns, []),
    sensitivity: batch.sensitivity,
    ...(signedOffBy ? { signedOffBy } : {}),
    ...(text(batch.signedOffAt) ? { signedOffAt: batch.signedOffAt } : {}),
  };
}

/** The actions a steward may take on a row: only an exception with no action yet in a `checked` batch (T048 builds the act step). */
export function actionsOf(row: StoredRecord, batchStatus: unknown): string[] {
  if (batchStatus !== "checked" || row.checkResult !== "exception" || text(row.stewardAction) || text(row.outcome)) return [];
  return row.exceptionReason === "duplicate-ambiguous" ? ["merge", "reject"] : row.exceptionReason === "organisation-not-matched" ? ["accept", "reject"] : ["reject"];
}

/** What a read of rows knows about this user: the fields they may not see, and the hub records they may open now. */
export interface RowViewer {
  hiddenFields: readonly string[];
  /** Ids of the match targets the user may open at the time of this read. */
  openTargets: ReadonlySet<string>;
  steward?: HubUserRef;
}

/**
 * One row as the door answers it. `maskedFields` names the row-data fields this user may not see (opinion fields without the
 * column profile); their values are null in `rowData` and never leave the backend (contract, NFR-PRV-04). A match is shown only
 * while its target is a record the user may open now: a target that was open at the check and is not now reads as `new` (FS-ACC-04).
 */
export function rowView(row: StoredRecord, batchStatus: unknown, viewer: RowViewer) {
  const stored = parsedJson<Record<string, string | null>>(row.rowData, {});
  const maskedFields = Object.keys(stored).filter((field) => viewer.hiddenFields.includes(field) && stored[field] !== null && stored[field] !== "");
  const rowData = Object.fromEntries(Object.entries(stored).map(([field, value]) => [field, maskedFields.includes(field) ? null : value]));
  const storedMatch = parsedJson<Record<string, unknown> | undefined>(row.matchResult, undefined);
  const mayShowMatch = storedMatch !== undefined && (storedMatch.kind === "matches-row" || typeof storedMatch.target !== "string" || viewer.openTargets.has(storedMatch.target));
  const matchResult = storedMatch !== undefined && !mayShowMatch ? { kind: "new" } : storedMatch;
  const steward = viewer.steward;
  return {
    id: row.id,
    version: row.version,
    rowNumber: Number(row.rowNumber ?? 0),
    rowData,
    checkResult: row.checkResult ?? "unchecked",
    exceptionReason: row.exceptionReason ?? null,
    ...(matchResult ? { matchResult } : {}),
    outcome: row.outcome ?? null,
    reason: row.reason ?? null,
    stewardAction: row.stewardAction ?? null,
    ...(steward ? { stewardActionBy: steward } : {}),
    ...(text(row.stewardActionAt) ? { stewardActionAt: row.stewardActionAt } : {}),
    ...(text(row.stewardNote) ? { stewardNote: row.stewardNote } : {}),
    ...(text(row.loadedRecord) ? { loadedRecord: row.loadedRecord } : {}),
    ...(typeof row.verified === "boolean" ? { verified: row.verified } : {}),
    maskedFields,
    actions: actionsOf(row, batchStatus),
  };
}
