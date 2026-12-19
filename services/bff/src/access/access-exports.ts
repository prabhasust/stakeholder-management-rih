// F-006's access path for the export reads of a warehouse load and a report push (F-042 CR-F042-03; FR-001, FR-004;
// FS-ACC-02, FS-ACC-08; NFR-SEC-L01, NFR-SEC-D05; data-model section 2). A load and a push are exports, so they follow
// the same steps as `exportRows`: the role step, a store read as the signed-in person, the hub's own second check, the
// export right row by row, and the access log. This file adds what `exportRows` cannot do for them: it follows a change
// feed or every page of a list, it counts what it left out, and it hands back every readable field unmasked, because
// the connector applies the row rules and the class filter itself (the hidden fields travel to it as a rule).
// An export path never holds a log entry for later: if an entry cannot be written, nothing is sent (data-model section 2).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { createSuccessResult } from "../../../../connectors/shared/result";
import type { ConnectorFailureResult, ConnectorResult } from "../../../../connectors/shared/result";
import {
  canSee, decideAction, isAnotherUsersDraft, isAnotherUsersRow, kindClassOf, type Receipt, type UserAccess,
} from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { logReturnedRows, refuse } from "./access-logging-steps";
import { roleStep, userAccess, type AccessRequest } from "./access-request";
import { factsOf, storeTableOf, withFactFields } from "./record-facts";

/** One record a load or push may carry, with the table it is from. Every readable field is present, unmasked. */
export interface ExportRecord {
  table: TableName;
  record: StoredRecord;
}

/** The scopes a report covers and the highest level it may show (the `report-audiences` setting, FR-009). */
export interface ExportAudience {
  scopes: readonly string[];
  highestSensitivity: "general" | "sensitive";
}

/** The result of reading one table for an export. */
export interface ExportRead {
  /** The records the person may see and may export. */
  records: ExportRecord[];
  /** Change feed entries with no version: the record was removed or archived. They are not read. */
  removedCount: number;
  /** Entries the store no longer gives this person (`not_found` on read). Left out. */
  notReadableCount: number;
  /** Records the person may see but the export right removes, counted before any audience filter. */
  notExportableCount: number;
  /** The part of `notExportableCount` that lies inside the report's audience (PF3 N2). 0 for a change read. */
  notExportableInAudienceCount: number;
  /** The receipt of the first record the export right removed, for the entry of a partial export. */
  refusedRest?: Receipt;
  /** A change read gives the token to start the next read from; a snapshot read gives none. */
  nextChangeToken?: string;
}

const LEVELS = ["general", "sensitive", "restricted"] as const;

/** The role step for `export` on this table. A refusal is logged and returned; undefined means the role may go on. */
async function roleStepForExport(request: AccessRequest, table: TableName): Promise<{ user: UserAccess } | ConnectorFailureResult> {
  const user = await userAccess(request);
  const storeTable = storeTableOf(table);
  const early = roleStep(user, "export", kindClassOf(storeTable), storeTable);
  return early ? refuse(request, "export", "export", storeTable, early) : { user };
}

/** The second check: the records the hub's own rule lets this person see. Each one dropped is an `access.mismatch`. */
function keepVisible(request: AccessRequest, user: UserAccess, table: TableName, records: readonly StoredRecord[]): StoredRecord[] {
  return records.filter((record) => {
    const facts = factsOf(table, record);
    const mayShow = canSee(user, facts.scope, facts.sensitivity) && !isAnotherUsersDraft(user, facts) && !isAnotherUsersRow(user, facts);
    if (!mayShow) request.dependencies.diagnostics.record("access.mismatch", request.caller.requestId);
    return mayShow;
  });
}

/** Whether a record's scope and level are inside the report's audience. */
function isInAudience(table: TableName, record: StoredRecord, audience: ExportAudience): boolean {
  const { scope, sensitivity } = factsOf(table, record);
  return scope !== undefined && sensitivity !== undefined && audience.scopes.includes(scope)
    && LEVELS.indexOf(sensitivity) <= LEVELS.indexOf(audience.highestSensitivity);
}

/**
 * What follows every read: the export right row by row, the counts, and the read entry for any restricted, ring-fenced
 * or opened-opinion record that was read (never held; a failed write ends the read with nothing returned).
 */
async function finishExportRead(
  request: AccessRequest, user: UserAccess, table: TableName, read: StoredRecord[],
  counts: Pick<ExportRead, "removedCount" | "notReadableCount" | "nextChangeToken">, audience?: ExportAudience,
): Promise<ConnectorResult<ExportRead>> {
  const visible = keepVisible(request, user, table, read);
  const records: ExportRecord[] = [];
  let notExportableCount = 0;
  let notExportableInAudienceCount = 0;
  let refusedRest: Receipt | undefined;
  for (const record of visible) {
    const decision = decideAction(user, "export", factsOf(table, record));
    if (decision.allowed) {
      records.push({ table, record });
      continue;
    }
    notExportableCount += 1;
    refusedRest ??= decision.receipt;
    if (audience !== undefined && isInAudience(table, record, audience)) notExportableInAudienceCount += 1;
  }
  const notLogged = await logReturnedRows(request, { operation: "export", action: "read", user, table, rows: visible, neverHold: true });
  if (notLogged) return notLogged;
  return createSuccessResult({
    operation: "export",
    value: { records, notExportableCount, notExportableInAudienceCount, ...(refusedRest === undefined ? {} : { refusedRest }), ...counts },
  });
}

/**
 * The records of one table that changed since `changeToken`, read as the signed-in person (a load). The change feed names
 * each record by id and version only, so each is read for its fields. A removed record (version "") is counted and not
 * read; a record the store no longer gives this person is counted and left out; any other read failure fails the whole
 * read with that category and gives no token, so the next load reads the same changes again (T-WH-11).
 */
export async function readChangesForExport(request: AccessRequest, table: TableName, changeToken?: string): Promise<ConnectorResult<ExportRead>> {
  const allowed = await roleStepForExport(request, table);
  if ("status" in allowed) return allowed;
  const changes = await request.store.listChangesSince(table, changeToken);
  if (changes.status === "failure") return changes;

  let removedCount = 0;
  let notReadableCount = 0;
  const read: StoredRecord[] = [];
  for (const entry of changes.value.changed) {
    if (entry.version === "") {
      removedCount += 1;
      continue;
    }
    const one = await request.store.readRecord(table, entry.id, withFactFields(table, undefined));
    if (one.status === "success") read.push(one.value);
    else if (one.error.category === "not_found") notReadableCount += 1;
    else return one;
  }
  return finishExportRead(request, allowed.user, table, read, { removedCount, notReadableCount, nextChangeToken: changes.value.nextChangeToken });
}

/**
 * Every record of one table, read as the signed-in person page by page to the last page (a push is always a full
 * snapshot). One failed page fails the whole read, so a partial snapshot is never sent. `audience` only fills
 * `notExportableInAudienceCount`; it removes no record itself (the gateway does that).
 */
export async function readSnapshotForExport(request: AccessRequest, table: TableName, audience: ExportAudience): Promise<ConnectorResult<ExportRead>> {
  const allowed = await roleStepForExport(request, table);
  if ("status" in allowed) return allowed;
  const read: StoredRecord[] = [];
  let cursor: string | undefined;
  do {
    const page = await request.store.listRecords(table, { fields: withFactFields(table, undefined), cursor });
    if (page.status === "failure") return page;
    read.push(...page.value.records);
    cursor = page.value.nextCursor;
  } while (cursor !== undefined);
  return finishExportRead(request, allowed.user, table, read, { removedCount: 0, notReadableCount: 0 }, audience);
}

/**
 * Writes the export entry of one table, before anything is sent. `totalRows` is the row count of the whole load or push,
 * which the entry and the `record.export` event carry, so F-008's `mass_export` rule alerts on the total. Returns false
 * when the entry cannot be written; the caller then sends nothing. An export entry is never held for later.
 */
export async function logExport(
  request: AccessRequest, table: TableName, rows: readonly StoredRecord[], totalRows: number, refusedRest?: Receipt,
): Promise<boolean> {
  const user = request.user ?? await userAccess(request);
  const notLogged = await logReturnedRows(request, { operation: "export", action: "export", user, table, rows, refusedRest, totalRows, neverHold: true });
  return notLogged === undefined;
}
