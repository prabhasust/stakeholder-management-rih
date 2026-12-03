// The change operations of AccessControlledRecords (T048, T059; FR-002, FR-003, FR-015, FR-017; contracts/access-model-port.md
// section 3): create, edit, archive and approve, and the role step for a kind no store table holds. Each is decided
// (decideAction) before the store is asked to change anything, and a refusal is logged before the reply.
import type { RecordFields } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult, ConnectorResult } from "../../../../connectors/shared/result";
import { decideAction, kindClassOf, refusal, type Action, type KindClass, type RecordFacts } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { roleStep, userAccess, type AccessRequest } from "./access-request";
import { refuse, withChangeLogged } from "./access-logging-steps";
import { factFieldsOf, factsOf, storeTableOf } from "./record-facts";

/** Reads the facts of one record as the user, for a decision about changing it. */
async function factsFor(request: AccessRequest, table: TableName, id: string): Promise<RecordFacts | undefined> {
  const read = await request.store.readRecord(table, id, factFieldsOf(table));
  return read.status === "success" ? factsOf(table, read.value) : undefined;
}

/** The decision for a change to an existing record: the role step, then the record's own facts. */
async function decideChange(
  request: AccessRequest, operation: string, action: Action, table: TableName, id: string,
): Promise<ConnectorFailureResult | undefined> {
  const user = await userAccess(request);
  const storeTable = storeTableOf(table);
  const early = roleStep(user, action, kindClassOf(storeTable));
  if (early) return refuse(request, operation, action, storeTable, early, id);
  const facts = await factsFor(request, table, id);
  const decision = facts ? decideAction(user, action, facts) : refusal("not_found");
  return decision.allowed ? undefined : refuse(request, operation, action, storeTable, decision, id);
}

/** Creates a record when the user may create it with the values it would be saved with. */
export async function createRecord(request: AccessRequest, table: TableName, fields: RecordFields): Promise<ConnectorResult<{ id: string; version: string }>> {
  const user = await userAccess(request);
  const storeTable = storeTableOf(table);
  const early = roleStep(user, "create", kindClassOf(storeTable));
  if (early) return refuse(request, "create", "create", storeTable, early);
  // A new record is judged by the values it would be saved with: its scope, level and responsible person.
  const decision = decideAction(user, "create", factsOf(table, fields));
  if (!decision.allowed) return refuse(request, "create", "create", storeTable, decision);
  return withChangeLogged(request, {
    operation: "create", action: "create", storeTable, id: undefined,
    call: () => request.store.createRecord(table, fields), newIdOf: (created) => created.id,
  });
}

/** Edits a record the user may edit. */
export async function updateRecord(
  request: AccessRequest, table: TableName, id: string, version: string, changes: RecordFields,
): Promise<ConnectorResult<{ version: string }>> {
  const refused = await decideChange(request, "update", "edit", table, id);
  return refused ?? withChangeLogged(request, {
    operation: "update", action: "edit", storeTable: storeTableOf(table), id,
    call: () => request.store.updateRecord(table, id, version, changes),
  });
}

/** Archives a record the user may archive. */
export async function archiveRecord(request: AccessRequest, table: TableName, id: string, version: string): Promise<ConnectorResult<{ version: string }>> {
  const refused = await decideChange(request, "archive", "delete", table, id);
  return refused ?? withChangeLogged(request, {
    operation: "archive", action: "delete", storeTable: storeTableOf(table), id,
    call: () => request.store.archiveRecord(table, id, version),
  });
}

/** The approval decision on a record the user may approve. */
export async function approveRecord(request: AccessRequest, table: TableName, id: string, version: string): Promise<ConnectorResult<{ version: string }>> {
  const refused = await decideChange(request, "approve", "approve", table, id);
  // The decision only: the approval workflow is F-022's, so the store is not called here.
  return refused ?? withChangeLogged(request, {
    operation: "approve", action: "approve", storeTable: storeTableOf(table), id,
    call: async () => ({ status: "success" as const, operation: "approve", value: { version }, durationMilliseconds: 0, retryCount: 0 }),
  });
}

/** The role step for a kind no store table holds (job actions, run history): allowed only by the roles' rights. */
export async function decideWithoutRecord(request: AccessRequest, action: Action, kindClass: KindClass): Promise<{ allowed: boolean }> {
  const user = await userAccess(request);
  const decision = roleStep(user, action, kindClass) ?? { allowed: true as const, receipt: "action" as const };
  if (!decision.allowed) await refuse(request, "decide", action, kindClass, decision);
  return { allowed: decision.allowed };
}
