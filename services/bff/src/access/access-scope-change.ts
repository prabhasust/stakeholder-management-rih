// The scope and sensitivity change of AccessControlledRecords (T077, AM-07; FR-013, FR-014, SC-006;
// contracts/access-model-port.md section 4). It is the one exception to the logging order: the store's bound action
// writes its entry inside its own step, so the BFF writes no `allowed` entry and keys the permission.change event on
// the LogEntryId the store returns.
import type { CallContext, ScopeChangeResult } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult, ConnectorResult } from "../../../../connectors/shared/result";
import type { SharedErrorCategory } from "../../../../connectors/shared/types";
import { decideScopeChange, refusal, type ScopeChangeTarget } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { adminRoleOf, failure, sendEventsOf, userAccess, type AccessRequest } from "./access-request";
import { refuseLogged } from "./access-logging-steps";
import { factFieldsOf, scopeChangeFactsOf, storeTableOf } from "./record-facts";
import { BFF_DOOR, entryDetailOf } from "./refusal-log";

const SCOPE_CHANGE = "changeScopeAndSensitivity";
/**
 * Failures after which the store may or may not have applied the change: the action is never repeated, and the BFF
 * writes no entry of its own, because the store may already hold the change's entry.
 */
const UNKNOWN_OUTCOMES: readonly SharedErrorCategory[] = ["timeout", "throttled"];

/** AM-07 before the store is asked: no role, then the record's facts read as the user. Undefined when allowed. */
async function decideScopeChangeOf(
  request: AccessRequest, table: TableName, id: string, target: ScopeChangeTarget,
): Promise<ConnectorFailureResult | undefined> {
  const user = await userAccess(request);
  const storeTable = storeTableOf(table);
  if (user.roles.length === 0) return refuseLogged(request, SCOPE_CHANGE, "scope-change", storeTable, refusal("no_role"), id);
  const read = await request.store.readRecord(table, id, factFieldsOf(table));
  // A store that could not answer is not a refusal: nothing is decided and nothing is changed.
  if (read.status === "failure" && read.error.category !== "not_found") return read;
  const decision = read.status === "success" ? decideScopeChange(user, scopeChangeFactsOf(table, read.value), target) : refusal("not_found");
  if (decision.allowed) return undefined;
  // A child or a link is bad data, not a refusal: its scope is never its own to change (Story 3 scenario 7).
  if (decision.reason === "bad_data") return failure(SCOPE_CHANGE, "bad_data", decision.field);
  return refuseLogged(request, SCOPE_CHANGE, "scope-change", storeTable, decision, id);
}

/** The caller's own delegated token for the bound action, as F-005's gateway builds it for every other call. */
function userCallContext(request: AccessRequest): CallContext {
  return {
    identity: { kind: "signed-in", reference: request.caller.signedInUser.reference },
    userToken: request.caller.signedInUser.token,
    requestContext: { requestIdentifier: request.caller.requestId },
  };
}

/**
 * A scope change the store did not make gets a `failed` entry, so the log never lacks a change that was tried
 * (SC-006). None is written when the log itself is down, or when the outcome is unknown: the store may already
 * hold the change's own entry.
 */
async function logScopeChangeFailure(
  request: AccessRequest, category: SharedErrorCategory, storeTable: string, id: string, detail: string,
): Promise<void> {
  if (category === "log_unavailable" || UNKNOWN_OUTCOMES.includes(category)) return;
  await request.dependencies.accessLog.write({
    caller: { objectId: request.caller.objectId }, requestId: request.caller.requestId, action: "scope-change", outcome: "failed",
    receipt: "action", recordTable: storeTable, recordIds: [id], recordCount: 1, detail,
  });
}

/**
 * The bound action as the signed-in user; its entry is written inside the store's step. Then one permission.change,
 * keyed on the LogEntryId the store returned (tasks feedback 4 item 2), never on anything the caller sent.
 */
async function changeInStore(
  request: AccessRequest, table: TableName, id: string, version: string, target: ScopeChangeTarget,
): Promise<ConnectorResult<ScopeChangeResult>> {
  const { caller, dependencies } = request;
  if (!dependencies.scopeChanges) return failure(SCOPE_CHANGE, "unavailable");
  const storeTable = storeTableOf(table);
  const detail = entryDetailOf(caller.requestId, adminRoleOf(request.user));
  const changed = await dependencies.scopeChanges.changeScopeAndSensitivity(
    userCallContext(request), table, id, version, target, { requestId: caller.requestId, detail },
  );
  if (changed.status === "failure") {
    await logScopeChangeFailure(request, changed.error.category, storeTable, id, detail);
    return changed;
  }
  await sendEventsOf(request, {
    logEntryId: changed.value.logEntryId, partNumber: 1, actingUser: caller.objectId, action: "scope-change", outcome: "allowed",
    receipt: "action", recordCount: 1, door: BFF_DOOR, requestId: caller.requestId, adminRole: adminRoleOf(request.user),
    target: { kind: "records", records: [{ table: storeTable, id, scope: target.scope, sensitivity: target.sensitivity }] },
  });
  return changed;
}

/**
 * Moves a record, its children and its links to another team scope or level (AM-07): decided first, then made by the
 * store's bound action. Fails with `bad_data` naming `scope` for a child or a link.
 *
 * F-032 RS-48 (FR-046): inside the store's action, in the same transaction, every notification of the record that is
 * pending, held-aside or outcome-unknown gets `teamsAllowed` `no` and the new scope and level. This function adds no step
 * of its own for it, so no caller can make the change without it; `tests/system/notifications-scope-change.test.ts` shows it.
 */
export async function changeScopeAndSensitivity(
  request: AccessRequest, table: TableName, id: string, version: string, target: ScopeChangeTarget,
): Promise<ConnectorResult<ScopeChangeResult>> {
  const refused = await decideScopeChangeOf(request, table, id, target);
  return refused ?? changeInStore(request, table, id, version, target);
}
