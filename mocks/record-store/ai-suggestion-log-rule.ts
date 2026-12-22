// RS-28 of the records mock (F-020 CR-F020-01 part E; data-model.md 3.3; DEC-F020-02): who may write the AI Suggestion
// log, and what they may write. A copy of the rule, so early warning only (NFR-INT-11): the evidence that the real store
// refuses the same writes is T-SBX-03, run by a person before the writer is first used in sandbox.
//   RS-28a  Only the service identity `ai-suggestion-log-writer` creates a row. A user token never writes the log.
//           F-030 (CR-F030-04): it may also create a briefing row (a `person:`, `organisation:` or `issue:` target, the field
//           `briefing-pack.body`, no value, the action set at create). Such a row is never updated (see changedRow).
//   RS-28b  The writer changes a row once, only while its `action` is null: it sets `action`, may re-target the row to a
//           record the same confirm made, and with `rejected` may empty the value and the sources. Nothing else.
//   RS-28c  Nothing is deleted, for anyone.
//   RS-28d  Read: the child-of rule of the target (capture-owner-rule.ts, record-rules.ts); the writer reads no row.
//   RS-28e  Every refused write raises one security event: the row id, the rule id and the time, never a value.
import { badRequestReply, conflictReply, ERROR_CODES, errorReply, forbiddenReply, notFoundReply, preconditionFailedReply, type Reply } from "./reply";
import { recordStoreContract, schemaNameOfEntitySet } from "./columns";
import { applyChangeSetWith, type ChangeSetWrite } from "./change-set";
import { AI_SUGGESTIONS } from "./ai-suggestion-user-rule";
import { owningTeamOf } from "./owning-team";
import { sharedScope, stricterOf } from "./record-rules";
import { scopeOptionOf, sensitivityOptionOf } from "./columns";
import type { FaultMode } from "../shared/fault-modes";
import type { IncomingHttpHeaders } from "node:http";
import { accessOf, type ColumnValues, type RecordStore, type StoredRow } from "./store";

/** The most rows one change set of the writer holds (data-model 5.1), below the store's 60. */
export const MAX_LOG_WRITER_WRITES = 52;
/** What the store writes as the creator of a row the log writer makes. */
export const AI_LOG_WRITER_ID = "00000000-0000-4000-8000-00000000f020";

const CAPTURE_ITEMS = "srih_captureitems";
const OUTCOMES = ["accepted", "edited", "rejected"];
const TARGET_KINDS = ["interaction", "link", "commitment"];
// What the writer may name on a create: no outcome, and not the scope and level, which the item gives (FR-015).
// A role suggestion (F-015) also names the person it is about.
const SUGGESTED_PERSON_BIND = "srih_suggestedperson@odata.bind";
const CREATE_COLUMNS = ["srih_targetrecord", "srih_field", "srih_suggestedvalue", "srih_sources", "srih_time", "srih_user@odata.bind", SUGGESTED_PERSON_BIND];
// What the writer may set with the outcome of a role suggestion: who decided and when (the hub sets both).
const ROLE_OUTCOME_COLUMNS = ["srih_user@odata.bind", "srih_time"];
const EMPTYABLE = ["srih_suggestedvalue", "srih_sources"];

const refused = (store: RecordStore, rowId: string, ruleId: string, reply: Reply): Reply => {
  store.raiseSecurityEvent(rowId, ruleId);
  return reply;
};
const rule = (ruleId: string, text: string): string => `SRIH:${ruleId} ${text}`;

// ----- the writer's calls -----

interface WriterCall {
  store: RecordStore;
  faultMode: FaultMode;
  headers: IncomingHttpHeaders;
}

const idOf = (text: string): string => text.split(":")[1] ?? "";

/** The interaction a confirmed capture item made, when the item is confirmed. */
function interactionOfConfirm(store: RecordStore, itemId: string): string | undefined {
  const item = store.find(CAPTURE_ITEMS, itemId);
  if (!item || item.columns.srih_status !== "confirmed") return undefined;
  const interaction = item.columns._srih_interaction_value;
  return typeof interaction === "string" ? interaction.toLowerCase() : undefined;
}

/**
 * RS-28b: whether a record was made by the same confirm as the log row's capture item. The item's confirm made one
 * interaction, its links, and the commitments written from it, and each of those names that interaction.
 */
function isMadeByThisConfirm(store: RecordStore, itemId: string, kind: string, id: string): boolean {
  const interactionId = interactionOfConfirm(store, itemId);
  if (!interactionId) return false;
  if (kind === "interaction") return id.toLowerCase() === interactionId && store.find("srih_interactions", id) !== undefined;
  const entitySet = kind === "link" ? "srih_links" : "srih_commitments";
  const column = kind === "link" ? "_srih_artefact_value" : "_srih_sourceinteraction_value";
  return String(store.find(entitySet, id)?.columns[column] ?? "").toLowerCase() === interactionId;
}

const RECORD_ADDRESS = /^\/([a-z_]+)\(([0-9a-f-]{36})\)$/;

/**
 * F-015 (DEC-F015-COORD-02): a role suggestion's row. Its target is the interaction, it names the person, and it takes the
 * stricter access of the two ends, as RS-31 gives it (ADR-F015-04). The mock's copy of the rule: early warning only.
 */
function createdRoleRow(call: WriterCall, id: string, body: ColumnValues): Reply {
  const { store } = call;
  const [, interactionId = ""] = String(body.srih_targetrecord).split(":");
  const bound = RECORD_ADDRESS.exec(String(body[SUGGESTED_PERSON_BIND] ?? ""));
  const interaction = store.find("srih_interactions", interactionId);
  const person = bound ? store.find(bound[1], bound[2]) : undefined;
  if (body.srih_field !== "roles" || !interaction || !person) {
    return refused(store, id, "RS-28a", forbiddenReply(rule("RS-28a", "A role suggestion names its interaction and the person it is about.")));
  }
  if (store.find(AI_SUGGESTIONS, id)) return preconditionFailedReply("A record with this id already exists.");
  const record = accessOf(interaction);
  const named = accessOf(person);
  const access = {
    srih_scope: scopeOptionOf(sharedScope(record.scope as string, named.scope as string)),
    srih_sensitivity: sensitivityOptionOf(stricterOf(record.sensitivity as string, named.sensitivity as string)),
  };
  const withAccess = { ...body, ...access };
  const problem = recordStoreContract().validateDetailed(schemaNameOfEntitySet(AI_SUGGESTIONS) as string, withAccess)[0];
  if (problem) return badRequestReply(rule("RS-06", `${problem.property} is not accepted (${problem.keyword}).`));
  const row = store.insert(AI_SUGGESTIONS, id, { ...withAccess, srih_action: null, _ownerid_value: owningTeamOf(withAccess) }, AI_LOG_WRITER_ID);
  return { status: 204, headers: { "OData-EntityId": `/${AI_SUGGESTIONS}(${row.id})`, ETag: `W/"${row.version}"` } };
}

// F-030 (CR-F030-04, ADR-F030-04): a briefing row names the person, organisation or issue the pack is about. It is written once, with its
// action already set when it records a person's confirm, edit or remove, and it is never updated (RS-28b only allows a row with no action).
const BRIEFING_FIELD = "briefing-pack.body";
const BRIEFING_TARGET_SETS: Record<string, string> = { person: "contacts", organisation: "accounts", issue: "srih_issues" };
const BRIEFING_CREATE_COLUMNS = [...CREATE_COLUMNS, "srih_action"];

/**
 * RS-28a for a briefing row: the target is a person, organisation or issue that exists, the field is `briefing-pack.body`, the value is
 * empty (no AI text is ever logged, FR-012) and the row takes its target's scope and sensitivity. The mock's copy of the rule: early
 * warning only; the evidence that the real store refuses the same writes is T-SBX-03.
 */
function createdBriefingRow(call: WriterCall, id: string, body: ColumnValues): Reply {
  const { store } = call;
  const unknown = Object.keys(body).find((column) => !BRIEFING_CREATE_COLUMNS.includes(column));
  const [kind, targetId = ""] = String(body.srih_targetrecord).split(":");
  const target = store.find(BRIEFING_TARGET_SETS[kind] ?? "", targetId);
  const action = body.srih_action;
  const actionIsFine = action === undefined || action === null || OUTCOMES.includes(String(action));
  const valueIsEmpty = body.srih_suggestedvalue === undefined || body.srih_suggestedvalue === "";
  if (unknown || !target || body.srih_field !== BRIEFING_FIELD || !valueIsEmpty || !actionIsFine || body[SUGGESTED_PERSON_BIND] !== undefined) {
    return refused(store, id, "RS-28a", forbiddenReply(rule("RS-28a", "A briefing row names its person, organisation or issue, the briefing field and no value.")));
  }
  if (store.find(AI_SUGGESTIONS, id)) return preconditionFailedReply("A record with this id already exists.");
  const withAccess = { ...body, srih_action: action ?? null, srih_scope: target.columns.srih_scope, srih_sensitivity: target.columns.srih_sensitivity };
  const problem = recordStoreContract().validateDetailed(schemaNameOfEntitySet(AI_SUGGESTIONS) as string, withAccess)[0];
  if (problem) return badRequestReply(rule("RS-06", `${problem.property} is not accepted (${problem.keyword}).`));
  const row = store.insert(AI_SUGGESTIONS, id, { ...withAccess, _ownerid_value: owningTeamOf(withAccess) }, AI_LOG_WRITER_ID);
  return { status: 204, headers: { "OData-EntityId": `/${AI_SUGGESTIONS}(${row.id})`, ETag: `W/"${row.version}"` } };
}

function createdRow(call: WriterCall, id: string, body: ColumnValues): Reply {
  const { store } = call;
  const target = String(body.srih_targetrecord ?? "");
  if (Object.hasOwn(BRIEFING_TARGET_SETS, target.split(":")[0])) return createdBriefingRow(call, id, body);
  const unknown = Object.keys(body).find((column) => !CREATE_COLUMNS.includes(column));
  if (unknown) return refused(store, id, "RS-28a", forbiddenReply(rule("RS-28a", "The writer may not set that column when it creates a row.")));
  if (target.startsWith("interaction:")) return createdRoleRow(call, id, body);
  if (body[SUGGESTED_PERSON_BIND] !== undefined) return refused(store, id, "RS-28a", forbiddenReply(rule("RS-28a", "Only a role suggestion of an interaction names a person.")));
  const item = target.startsWith("capture-item:") ? store.find(CAPTURE_ITEMS, idOf(target)) : undefined;
  if (!item) return refused(store, id, "RS-28a", forbiddenReply(rule("RS-28a", "A new log row names the capture item it is about.")));
  if (store.find(AI_SUGGESTIONS, id)) return preconditionFailedReply("A record with this id already exists.");
  // The row takes the item's scope and sensitivity (FR-015), so the log is no wider than what it is about.
  const withAccess = { ...body, srih_scope: item.columns.srih_scope, srih_sensitivity: item.columns.srih_sensitivity };
  const problem = recordStoreContract().validateDetailed(schemaNameOfEntitySet(AI_SUGGESTIONS) as string, withAccess)[0];
  if (problem) return badRequestReply(rule("RS-06", `${problem.property} is not accepted (${problem.keyword}).`));
  const row = store.insert(AI_SUGGESTIONS, id, { ...withAccess, srih_action: null, _ownerid_value: owningTeamOf(withAccess) }, AI_LOG_WRITER_ID);
  return { status: 204, headers: { "OData-EntityId": `/${AI_SUGGESTIONS}(${row.id})`, ETag: `W/"${row.version}"` } };
}

function changedRow(call: WriterCall, row: StoredRow, body: ColumnValues): Reply {
  const { store } = call;
  // F-030 (ADR-F030-04): a briefing row is written once, with its action at create, and never updated.
  if (row.columns.srih_field === BRIEFING_FIELD) {
    return refused(store, row.id, "RS-28b", forbiddenReply(rule("RS-28b", "A briefing row is never updated.")));
  }
  if (row.columns.srih_action !== null && row.columns.srih_action !== undefined) {
    return refused(store, row.id, "RS-28b", conflictReply(rule("RS-28b", "outcome_recorded: the outcome of this row is already set.")));
  }
  const action = body.srih_action;
  if (typeof action !== "string" || !OUTCOMES.includes(action)) {
    return refused(store, row.id, "RS-28b", forbiddenReply(rule("RS-28b", "A change sets the outcome: accepted, edited or rejected.")));
  }
  const others = Object.keys(body).filter((column) => column !== "srih_action");
  // A role suggestion's target never changes; its outcome may carry who decided and when (the hub sets both).
  const isRole = row.columns._srih_suggestedperson_value !== undefined && row.columns._srih_suggestedperson_value !== null;
  const notAllowed = others.find((column) => (isRole ? !ROLE_OUTCOME_COLUMNS.includes(column) : column !== "srih_targetrecord") && !EMPTYABLE.includes(column));
  if (notAllowed) return refused(store, row.id, "RS-28b", forbiddenReply(rule("RS-28b", "A change sets the outcome, the target and nothing else.")));
  // Values and sources are emptied only together with `rejected`, and only to nothing (Q5).
  const emptied = others.filter((column) => EMPTYABLE.includes(column));
  if (emptied.some((column) => body[column] !== "") || (emptied.length > 0 && action !== "rejected")) {
    return refused(store, row.id, "RS-28b", forbiddenReply(rule("RS-28b", "Values and sources are emptied only with the outcome rejected.")));
  }
  const target = body.srih_targetrecord;
  if (typeof target === "string" && target !== row.columns.srih_targetrecord) {
    const [kind] = target.split(":");
    const itemId = idOf(String(row.columns.srih_targetrecord ?? ""));
    if (!TARGET_KINDS.includes(kind) || !isMadeByThisConfirm(store, itemId, kind, idOf(target))) {
      return refused(store, row.id, "RS-28b", forbiddenReply(rule("RS-28b", "target_not_from_this_confirm: the record was not made by this confirm.")));
    }
  }
  store.change(row, body, AI_LOG_WRITER_ID);
  return { status: 204, headers: { ETag: `W/"${row.version}"` } };
}

/** One write by the writer: a create or an outcome update of a log row, or nothing else (a delete is refused). */
function writerWrite(call: WriterCall, method: string, entitySet: string, id: string, body: ColumnValues): Reply {
  const { store } = call;
  if (entitySet !== AI_SUGGESTIONS) return refused(store, id, "RS-28a", forbiddenReply(rule("RS-28a", "The writer writes the AI Suggestion log and nothing else.")));
  // Test hook (F-030): the log can be made unwritable, which is the "log writer down" case of a briefing.
  if (!store.isWritable(AI_SUGGESTIONS)) return errorReply(503, ERROR_CODES.unavailable, "The AI Suggestion log could not be written.");
  if (method === "DELETE") return refused(store, id, "RS-28c", forbiddenReply(rule("RS-28c", "Nothing is deleted from the log.")));
  if (method !== "PATCH") return refused(store, id, "RS-28a", forbiddenReply(rule("RS-28a", "The writer creates a row or sets an outcome.")));
  if (call.headers["if-none-match"] === "*") return createdRow(call, id, body);
  const row = store.find(AI_SUGGESTIONS, id);
  return row ? changedRow(call, row, body) : notFoundReply();
}

const RECORD_ROUTE = /^\/api\/data\/v9\.2\/([a-z_]+)\(([0-9a-fA-F-]{36})\)$/;

/**
 * The reply to one call by the writer. A PATCH or DELETE of one record, or a change set of at most 52 writes; every
 * other route is refused (RS-28d: it reads no record). Every refused write raised its event before this returns.
 */
export function aiLogWriterReply(call: WriterCall & { method: string; pathname: string; body: ColumnValues; onWrite: (status: number) => void }): Reply {
  const record = RECORD_ROUTE.exec(call.pathname);
  if (record && (call.method === "PATCH" || call.method === "DELETE")) {
    return writerWrite(call, call.method, record[1], record[2].toLowerCase(), call.body);
  }
  if (call.method === "POST" && call.pathname.endsWith("/$batch")) {
    return applyChangeSetWith(call, call.body, call.onWrite, (context, write) => writerBatchWrite(context, write), MAX_LOG_WRITER_WRITES);
  }
  // A write to anything else is refused with an event; a read is only refused (it holds no write to report).
  const isWrite = call.method !== "GET";
  const reply = forbiddenReply(rule("RS-28d", "The writer may only write the AI Suggestion log; it reads no record."));
  return isWrite ? refused(call.store, "none", "RS-28a", reply) : reply;
}

function writerBatchWrite(call: WriterCall, write: ChangeSetWrite): Reply {
  if (write.kind !== "record") return refused(call.store, write.id, "RS-28a", forbiddenReply(rule("RS-28a", "The writer's change set holds log row writes only.")));
  return writerWrite({ ...call, headers: write.headers }, "PATCH", write.entitySet, write.id, write.body);
}
