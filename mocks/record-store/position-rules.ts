// The plain-write rules of F-022 (CR-F022-03; FR-014, FR-016, FR-019, FR-020, FR-033 to FR-035, FR-037, NFR-003):
// RS-39 only the writes of data-model sections 2.1 and 2.2, RS-41 a change outside an open version's audience, RS-42 one open
// version and its number, RS-43 issue-interaction rows, RS-44 return reasons. The plan calls these RS-21 and RS-23 to RS-26;
// the numbers are RS-39 and RS-41 to RS-44 in the mock and the contract files (T003). RS-38 (the audience) is position-audience.ts
// and RS-40 (the three actions) is position-actions.ts.
// A rule that refuses answers with `SRIH:<rule>:<reason>` at the start of the message, as the real store's rule does: 400 or 403
// with a column or `not_allowed`, 409 with a refusal reason. A refused plain write also leaves one `refused` access log
// entry, written by the mock, so the audit test can warn early (data-model 1.7). A copy of the real rules: early warning, not
// proof (NFR-INT-11).
import { randomUUID } from "node:crypto";
import { RECORDS_SERVICE_WRITER_ID } from "../shared/persona";
import { logicalNameOfEntitySet } from "./columns";
import { hubUserOf } from "./draft-rule";
import { findVisibleRow, headerText, type OperationContext } from "./operation-context";
import {
  isF022Row, isInOpenAudience, openVersionOf, ownerOf, POSITION_VERSIONS, POSITIONS, refreshAudience, versionsOf, withoutRepeats,
} from "./position-audience";
import { conflictReply, ERROR_CODES, errorReply, forbiddenReply, type Reply } from "./reply";
import { mayCreatePosition, mayUpdatePosition, rolesOfGroups } from "./role-rights-copy";
import type { ColumnValues, StoredRow } from "./store";

export const POSITION_RETURNS = "srih_positionreturns";
export const ISSUE_INTERACTIONS = "srih_issueinteractions";
const LINKS = "srih_links";
const BIND_SUFFIX = "@odata.bind";
const ADDRESS = /^\/([a-z_]+)\(([0-9a-f-]{36})\)$/;
/** A message of one of these rules makes the mock write a `refused` entry for a plain write. */
const PLAIN_WRITE_RULE_MESSAGE = /^SRIH:RS-(39|4[1-4]):/;

/** The result of judging a plain write: a refusal, or the body to save and what to do once it is saved. */
export interface Judged {
  refusal?: Reply;
  body: ColumnValues;
  afterSave?: (saved: StoredRow) => void;
}

// ----- the replies -----

const badColumn = (ruleId: string, column: string, text: string): Reply =>
  errorReply(400, ERROR_CODES.badRequest, `SRIH:${ruleId}:${column.replace(BIND_SUFFIX, "")} ${text}`);
const notAllowed = (ruleId: string, text: string): Reply => forbiddenReply(`SRIH:${ruleId}:not_allowed ${text}`);
const refusedFor = (ruleId: string, reason: string, text: string): Reply => conflictReply(`SRIH:${ruleId}:${reason} ${text}`);
const changeInProgress = (ruleId: string): Reply => refusedFor(ruleId, "change_in_progress", "A change to this position is in progress.");

// ----- who the caller is -----

const rolesOf = (context: OperationContext): string[] => rolesOfGroups(context.user.groupIds);
const callerOf = (context: OperationContext): string => hubUserOf(context.user);

function idOfBind(value: unknown): string | undefined {
  const match = typeof value === "string" ? ADDRESS.exec(value) : null;
  return match?.[2].toLowerCase();
}

function mayUpdate(context: OperationContext, position: StoredRow): boolean {
  return mayUpdatePosition(rolesOf(context), ownerOf(position) === callerOf(context));
}

// ----- RS-44 and RS-43: tables a signed-in user cannot write, or can only add to -----

/**
 * RS-44: a return reason has no signed-in read, create, update or delete; the store's own action writes it. RS-43: an
 * issue-interaction row is created and read only, so an update and a delete are refused. Judged before the row is looked for.
 */
export function refuseClosedTable(entitySet: string, isCreate: boolean): Reply | undefined {
  if (entitySet === POSITION_RETURNS) return notAllowed("RS-44", "A return reason is written by the store's own action only.");
  if (entitySet === ISSUE_INTERACTIONS && !isCreate) return notAllowed("RS-43", "A row of this table is never changed or deleted.");
  return undefined;
}

/** RS-44 for a read: no signed-in user reads a return reason, so the answer is the refusal, not "missing". */
export function refuseReturnReasonRead(entitySet: string): Reply | undefined {
  return entitySet === POSITION_RETURNS ? notAllowed("RS-44", "A return reason has no signed-in read.") : undefined;
}

// ----- what a position's state lets a caller do -----

/**
 * RS-41 (and RS-39 `retired`): the state checks every write to a position, a link to it or a new version of it shares. A
 * retired position takes no write; one with an open version takes writes from that version's audience only; a never-approved
 * one with no open version takes writes from its owner only.
 */
function refuseByPositionState(context: OperationContext, position: StoredRow): Reply | undefined {
  if (position.columns.srih_status === "retired") return refusedFor("RS-39", "retired", "A retired position takes no change.");
  const open = openVersionOf(context.store, position.id);
  if (open) return isInOpenAudience(open, callerOf(context)) ? undefined : changeInProgress("RS-41");
  const isRestartState = position.columns.srih_status === "never-approved";
  return isRestartState && ownerOf(position) !== callerOf(context) ? notAllowed("RS-39", "Only the owner changes a position that has no open version.") : undefined;
}

/** RS-41 for the scope-change action: a position with an open version is changed by that version's audience alone. */
export function refuseOutsideOpenAudience(context: OperationContext, record: StoredRow): Reply | undefined {
  if (record.entitySet !== POSITIONS) return undefined;
  const open = openVersionOf(context.store, record.id);
  return open && !isInOpenAudience(open, callerOf(context)) ? changeInProgress("RS-41") : undefined;
}

// ----- creates -----

const POSITION_STORE_SET = ["srih_status", "srih_audience", "srih_approver@odata.bind", "srih_currentapprovedversion@odata.bind", "srih_retiredby@odata.bind", "srih_retiredon"];
const VERSION_STORE_SET = [
  "srih_audience", "srih_authors", "srih_locked", "srih_submissionnumber", "srih_submittedfingerprint", "srih_submittedby@odata.bind",
  "srih_submittedon", "srih_approvedby@odata.bind", "srih_approvedon", "srih_returncomment", "srih_returnedby@odata.bind", "srih_returnedon",
  "srih_returnkind", "srih_discardedby@odata.bind", "srih_discardedon",
];

const sentColumn = (body: ColumnValues, columns: readonly string[]): string | undefined => columns.find((column) => column in body);

function judgePositionCreate(context: OperationContext, body: ColumnValues): Judged {
  // Only F-022's own door names a type. A position written through an earlier feature's path is stored as sent (pr feedback 5, ruling 1).
  if (body.srih_positiontype === undefined) return { body };
  if (!mayCreatePosition(rolesOf(context))) return { refusal: notAllowed("RS-39", "The caller may not create a position."), body };
  const refused = sentColumn(body, POSITION_STORE_SET);
  if (refused) return { refusal: badColumn("RS-39", refused, "The store sets this column; it cannot be written."), body };
  const owner = idOfBind(body["srih_responsibleperson@odata.bind"]);
  return { body: { ...body, srih_status: "never-approved", srih_audience: owner ? [owner] : [] } };
}

function approvedVersionCount(context: OperationContext, position: StoredRow): number {
  return versionsOf(context.store, position.id).filter((version) => version.columns.srih_status === "approved").length;
}

/** RS-39 (restart): a never-approved position whose every version was discarded starts again with a new Draft (DEC-F022-13). */
function isRestart(context: OperationContext, position: StoredRow): boolean {
  const versions = versionsOf(context.store, position.id);
  return position.columns.srih_status === "never-approved" && versions.length > 0 && versions.every((version) => version.columns.srih_status === "discarded");
}

function judgeVersionCreate(context: OperationContext, body: ColumnValues): Judged {
  const parentId = idOfBind(body["srih_position@odata.bind"]);
  const position = parentId ? findVisibleRow(context, POSITIONS, parentId) : undefined;
  // A position the caller cannot open is judged by the parent rule (RS-02), which says it does not exist. A position that is not F-022's keeps its earlier rules.
  if (!position || !isF022Row(position)) return { body };
  const refuse = (refusal: Reply): Judged => ({ refusal, body });
  if (!mayUpdate(context, position)) return refuse(notAllowed("RS-39", "The caller may not change this position."));
  const refusedColumn = sentColumn(body, VERSION_STORE_SET);
  if (refusedColumn) return refuse(badColumn("RS-39", refusedColumn, "The store sets this column; it cannot be written."));
  if (body.srih_status !== undefined && body.srih_status !== "draft") return refuse(badColumn("RS-39", "srih_status", "A new version is a Draft."));
  const stateRefusal = refuseByPositionState(context, position);
  if (stateRefusal) return refuse(stateRefusal);
  if (openVersionOf(context.store, position.id)) return refuse(refusedFor("RS-42", "version_open", "The position already has an open version."));
  if (body.srih_versionnumber !== approvedVersionCount(context, position) + 1) {
    return refuse(badColumn("RS-42", "srih_versionnumber", "The number is the count of approved versions plus one."));
  }
  const restarting = isRestart(context, position);
  const missing = restarting ? ["srih_proposedtitle", "srih_proposedtype", "srih_body"].find((column) => body[column] === undefined) : undefined;
  if (missing) return refuse(badColumn("RS-39", missing, "A new Draft after a discard needs a title, a type and wording."));
  const me = callerOf(context);
  const stored = {
    ...body, srih_status: "draft", srih_locked: false, srih_submissionnumber: 0, srih_authors: [me],
    srih_audience: withoutRepeats([ownerOf(position), me]),
  };
  return { body: stored, afterSave: (saved) => afterVersionCreate(context, position, saved, restarting) };
}

/** After a new version is saved: a restart takes the position's title, type and issue from it, and the audiences follow the open version. */
function afterVersionCreate(context: OperationContext, position: StoredRow, version: StoredRow, restarting: boolean): void {
  if (restarting) {
    context.store.change(position, {
      srih_title: version.columns.srih_proposedtitle, srih_positiontype: version.columns.srih_proposedtype,
      ...(version.columns._srih_proposedissue_value ? { _srih_issue_value: version.columns._srih_proposedissue_value } : {}),
    }, context.userId);
    // No issue is cleared by leaving the column out: the contract's lookup column is a uuid with no null.
    if (!version.columns._srih_proposedissue_value) delete position.columns._srih_issue_value;
  }
  refreshAudience(context.store, position, context.userId);
}

function judgeLinkCreate(context: OperationContext, body: ColumnValues): Judged {
  const artefactId = idOfBind(body["srih_artefact@odata.bind"]);
  const position = artefactId ? findVisibleRow(context, POSITIONS, artefactId) : undefined;
  if (!position || !isF022Row(position)) return { body };
  const refusal = mayUpdate(context, position) ? refuseByPositionState(context, position) : notAllowed("RS-39", "The caller may not change this position.");
  return { refusal, body };
}

/** RS-43: one row for each pair, and only when the caller may open both ends (a hidden end is told "does not exist" by the scope rule). */
function judgePairCreate(context: OperationContext, body: ColumnValues): Judged {
  const issueId = idOfBind(body["srih_issue@odata.bind"]);
  const interactionId = idOfBind(body["srih_interaction@odata.bind"]);
  const bothOpen = issueId && interactionId && findVisibleRow(context, "srih_issues", issueId) && findVisibleRow(context, "srih_interactions", interactionId);
  const exists = bothOpen && context.store.rowsOf(ISSUE_INTERACTIONS)
    .some((row) => row.columns._srih_issue_value === issueId && row.columns._srih_interaction_value === interactionId);
  return exists ? { refusal: refusedFor("RS-43", "pair_exists", "This issue and interaction are already linked."), body } : { body };
}

/** Judges a create of one of F-022's tables, or a link to a position; any other create is not judged here. */
export function judgeCreate(context: OperationContext, entitySet: string, body: ColumnValues): Judged {
  if (entitySet === POSITIONS) return judgePositionCreate(context, body);
  if (entitySet === POSITION_VERSIONS) return judgeVersionCreate(context, body);
  if (entitySet === LINKS) return judgeLinkCreate(context, body);
  if (entitySet === ISSUE_INTERACTIONS) return judgePairCreate(context, body);
  return { body };
}

// ----- updates -----

/** The columns an update of each table may name (data-model 2.1 and 2.2); the scope and level are accepted only because RS-13 has already seen them unchanged. */
const UPDATABLE_POSITION_COLUMNS = ["srih_nextreviewdate", "srih_responsibleperson@odata.bind", "srih_scope", "srih_sensitivity"];
const UPDATABLE_VERSION_COLUMNS = ["srih_body", "srih_proposedtitle", "srih_proposedtype", "srih_proposedissue@odata.bind", "srih_scope", "srih_sensitivity"];

const columnOutside = (body: ColumnValues, allowed: readonly string[]): string | undefined => Object.keys(body).find((column) => !allowed.includes(column));

function judgePositionUpdate(context: OperationContext, position: StoredRow, body: ColumnValues): Judged {
  if (!isF022Row(position)) return { body };
  const refuse = (refusal: Reply): Judged => ({ refusal, body });
  if (!mayUpdate(context, position)) return refuse(notAllowed("RS-39", "The caller may not change this position."));
  const refusedColumn = columnOutside(body, UPDATABLE_POSITION_COLUMNS);
  if (refusedColumn) return refuse(badColumn("RS-39", refusedColumn, "This column changes only through the store's actions."));
  const stateRefusal = refuseByPositionState(context, position);
  if (stateRefusal) return refuse(stateRefusal);
  const newOwner = idOfBind(body["srih_responsibleperson@odata.bind"]);
  const changesOwner = newOwner !== undefined && newOwner !== ownerOf(position);
  if (changesOwner && openVersionOf(context.store, position.id)) {
    return refuse(refusedFor("RS-41", "version_open", "The owner does not change while a version is open."));
  }
  return { body, afterSave: () => refreshAudience(context.store, position, context.userId) };
}

function judgeVersionUpdate(context: OperationContext, version: StoredRow, body: ColumnValues): Judged {
  const refuse = (refusal: Reply): Judged => ({ refusal, body });
  const position = context.store.find(POSITIONS, String(version.columns._srih_position_value));
  if (!position || !isF022Row(position)) return { body };
  if (!mayUpdate(context, position)) return refuse(notAllowed("RS-39", "The caller may not change this position."));
  const refusedColumn = columnOutside(body, UPDATABLE_VERSION_COLUMNS);
  if (refusedColumn) return refuse(badColumn("RS-39", refusedColumn, "This column is set by the store or changes only through its actions."));
  if (version.columns.srih_status !== "draft") return refuse(refusedFor("RS-39", "version_locked", "Only a Draft takes an edit."));
  return { body };
}

/** Judges an update of a position or a version of one; any other update is not judged here. The row is one the caller may open. */
export function judgeUpdate(context: OperationContext, row: StoredRow, body: ColumnValues): Judged {
  if (row.entitySet === POSITIONS) return judgePositionUpdate(context, row, body);
  if (row.entitySet === POSITION_VERSIONS) return judgeVersionUpdate(context, row, body);
  return { body };
}

// ----- the access log entry of a refused plain write -----

/**
 * Data-model 1.7, last row: a plain write sent straight to the store and refused by one of these rules leaves one `refused`
 * entry that names the table and the record the write named and holds no value. The entry is kept even when the write was in a
 * change set that is then put back. A reply of any other kind is returned as it is.
 */
export function withRefusalEntry(context: OperationContext, entitySet: string, id: string, isCreate: boolean, reply: Reply): Reply {
  const message = String((reply.body as { error?: { message?: string } } | undefined)?.error?.message ?? "");
  if (!PLAIN_WRITE_RULE_MESSAGE.test(message)) return reply;
  const entryId = randomUUID();
  context.store.appendAccessLogEntry(entryId, {
    srih_accesslogentryid: entryId, srih_requestid: headerText(context.headers["x-ms-client-request-id"])?.slice(0, 64) ?? entryId,
    srih_actinguser: context.userId, srih_action: isCreate ? "create" : "edit", srih_outcome: "refused", srih_receipt: "action",
    srih_recordtable: logicalNameOfEntitySet(entitySet), srih_recordids: id, srih_recordcount: 1,
  }, RECORDS_SERVICE_WRITER_ID);
  return reply;
}
