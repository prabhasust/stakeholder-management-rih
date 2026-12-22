// What the three position actions share (RS-40; F-022 CR-F022-03; FR-037, NFR-004): reading and checking the body, the access log
// entry each call writes, the commit that writes a call's changes and its entry together, and the refusals every action gives.
// The plan calls the rule RS-22; the number is RS-40 in the mock and the contract files (T003). The actions themselves are in
// position-actions.ts. A copy of the store's rule: early warning only (NFR-INT-11).
import { createHash, randomUUID } from "node:crypto";
import { findSeededUser, RECORDS_SERVICE_WRITER_ID } from "../shared/persona";
import { canSeeRow, withSettingsAccess } from "./access-rules";
import { logicalNameOfEntitySet } from "./columns";
import { hubUserOf } from "./draft-rule";
import { etagOf, headerText, type OperationContext } from "./operation-context";
import { ownerOf } from "./position-audience";
import { readNotifications } from "./position-notifications";
import { checkAccessLogCreate } from "./record-rules";
import { badRequestReply, conflictReply, ERROR_CODES, errorReply, forbiddenReply, type Reply } from "./reply";
import { holdsApproverRole, mayUpdatePosition, rolesOfGroups } from "./role-rights-copy";
import { ACCESS_LOG_ENTITY_SET, accessOf, type ColumnValues, type StoredRow } from "./store";

export const POSITION_ACTIONS = ["srih_PositionOpenVersionState", "srih_DiscardOpenDraft", "srih_ChangePositionState"] as const;
export type PositionActionName = (typeof POSITION_ACTIONS)[number];

const RULE = "RS-40";
const MAX_REQUEST_ID_CHARACTERS = 64;
const MAX_DETAIL_CHARACTERS = 500;
const MAX_COMMENT_CHARACTERS = 2000;
const MAX_SUBMISSION_NUMBER = 1000;
const UUID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
/** The published pattern of a LogDetail: `key=value` pairs joined by `;`. */
const DETAIL_PAIR = "[A-Za-z][A-Za-z0-9]{0,31}=[A-Za-z0-9._:-]{1,64}";
const DETAIL_PATTERN = new RegExp(`^${DETAIL_PAIR}(;${DETAIL_PAIR})*$`);
const STORE_SET_DETAIL_KEY = "positionEvent";

// ----- what a call may carry -----

const COMMON_PROPERTIES = ["LogRequestId", "LogDetail"];
const CHANGE_PROPERTIES = [...COMMON_PROPERTIES, "Change", "VersionId", "SubmissionNumber", "Comment", "Approver", "Notifications"];
const CHANGES = ["submit", "approve", "return", "return-to-draft", "discard", "retire", "name-approver"] as const;
export type Change = (typeof CHANGES)[number];
/** The inputs each Change takes, and no others (x-srih-inputs-by-change of the overlay). */
const INPUTS_BY_CHANGE: Record<Change, readonly string[]> = {
  submit: ["VersionId"], approve: ["VersionId", "SubmissionNumber"], return: ["VersionId", "Comment"],
  "return-to-draft": ["VersionId", "Comment"], discard: ["VersionId"], retire: [], "name-approver": ["Approver"],
};
const INPUT_NAMES = ["VersionId", "SubmissionNumber", "Comment", "Approver"];
const COLUMN_OF_INPUT: Record<string, string> = { VersionId: "srih_versionid", SubmissionNumber: "srih_submissionnumber", Comment: "srih_comment", Approver: "srih_approver" };
/** The `positionEvent` each Change writes (data-model 1.7). */
export const EVENT_OF_CHANGE: Record<Change, string> = {
  submit: "submitted", approve: "approved", return: "returned", "return-to-draft": "returned_to_draft", discard: "discarded", retire: "retired", "name-approver": "approver_changed",
};

/** One call, once its body has been checked. */
export interface Call {
  context: OperationContext;
  action: PositionActionName;
  positionId: string;
  requestId: string;
  detail?: string;
  body: ColumnValues;
  ifMatch?: string;
  change?: Change;
}

const badInput = (column: string, text: string): Reply => badRequestReply(`SRIH:${RULE}:${column} ${text}`);

function isValidInput(name: string, value: unknown): boolean {
  if (name === "VersionId" || name === "Approver") return typeof value === "string" && UUID.test(value);
  if (name === "SubmissionNumber") return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= MAX_SUBMISSION_NUMBER;
  return typeof value === "string" && value.length >= 1 && value.length <= MAX_COMMENT_CHARACTERS;
}

function problemWithDetail(detail: unknown): string | undefined {
  if (typeof detail !== "string" || detail.length > MAX_DETAIL_CHARACTERS || !DETAIL_PATTERN.test(detail)) return "LogDetail must be key=value pairs of the published pattern.";
  const keys = detail.split(";").map((pair) => pair.slice(0, pair.indexOf("=")));
  return keys.includes(STORE_SET_DETAIL_KEY) ? "LogDetail may not hold positionEvent; the store sets it." : undefined;
}

function readChange(call: Call): Call | Reply {
  const change = call.body.Change;
  if (!CHANGES.includes(change as Change)) return badInput("srih_change", "Change is not one the action makes.");
  const wanted = INPUTS_BY_CHANGE[change as Change];
  const missing = wanted.find((name) => call.body[name] === undefined);
  if (missing) return badInput(COLUMN_OF_INPUT[missing], "The Change needs this input.");
  const unwanted = INPUT_NAMES.find((name) => call.body[name] !== undefined && !wanted.includes(name));
  if (unwanted) return badInput(COLUMN_OF_INPUT[unwanted], "The Change takes no such input.");
  const invalid = wanted.find((name) => !isValidInput(name, call.body[name]));
  if (invalid) return badInput(COLUMN_OF_INPUT[invalid], "The value is not accepted.");
  // F-032: the notifications the change raises (CR-F032-04) are checked for shape here, before anything is read or logged.
  const badNotifications = readNotifications(change as Change, call.body);
  if (badNotifications) return badNotifications;
  return { ...call, change: change as Change };
}

/** The checks of the body that write nothing and log nothing (a 400 leaves no entry). */
export function readCall(context: OperationContext, action: PositionActionName, positionId: string, body: ColumnValues): Call | Reply {
  const allowed = action === "srih_ChangePositionState" ? CHANGE_PROPERTIES : COMMON_PROPERTIES;
  const undeclared = Object.keys(body).find((name) => !allowed.includes(name));
  if (undeclared) return badInput(undeclared.toLowerCase(), "The action has no such property.");
  const { LogRequestId: requestId, LogDetail: detail } = body;
  if (typeof requestId !== "string" || requestId === "" || requestId.length > MAX_REQUEST_ID_CHARACTERS) {
    return badInput("srih_logrequestid", "LogRequestId must be 1 to 64 characters.");
  }
  const detailProblem = detail === undefined ? undefined : problemWithDetail(detail);
  if (detailProblem) return badInput("srih_logdetail", detailProblem);
  const call: Call = { context, action, positionId, requestId, detail: detail as string | undefined, body, ifMatch: headerText(context.headers["if-match"]) };
  if (action === "srih_PositionOpenVersionState") return call;
  if (call.ifMatch === undefined) return badInput("if_match", "If-Match is required.");
  return action === "srih_DiscardOpenDraft" ? call : readChange(call);
}

// ----- the entry and the commit -----

type LoggedAction = "read" | "edit" | "approve";
const unwritableLogReply = (): Reply => errorReply(503, ERROR_CODES.unavailable, `SRIH:${RULE}:srih_accesslogentryid The access log entry could not be written; nothing was changed.`);

/** The access log action of a call: `approve` for approve and return, `read` for the state check, `edit` for the rest. */
function loggedActionOf(call: Call): LoggedAction {
  if (call.action === "srih_PositionOpenVersionState") return "read";
  return call.change === "approve" || call.change === "return" ? "approve" : "edit";
}

/** The record an entry names: the table and the id. */
export interface Named {
  entitySet: string;
  id: string;
}

export interface EntrySpec {
  outcome: "allowed" | "refused";
  receipt: "action" | "scope";
  named: Named;
  /** Set by the store on an `allowed` entry that wrote a change. */
  event?: string;
}

export function entryOf(call: Call, spec: EntrySpec): ColumnValues {
  const detail = [call.detail, spec.event === undefined ? undefined : `${STORE_SET_DETAIL_KEY}=${spec.event}`].filter((part) => part !== undefined).join(";");
  return {
    srih_accesslogentryid: randomUUID(), srih_requestid: call.requestId, srih_actinguser: call.context.userId, srih_action: loggedActionOf(call),
    srih_outcome: spec.outcome, srih_receipt: spec.receipt, srih_recordtable: logicalNameOfEntitySet(spec.named.entitySet),
    srih_recordids: spec.named.id, srih_recordcount: 1, ...(detail === "" ? {} : { srih_detail: detail }),
  };
}

/** Applies the call's changes and then writes the entry; when the entry cannot be written nothing is applied and the answer is 503. */
export function commit(call: Call, entry: ColumnValues, apply: () => void): Reply | undefined {
  const { store } = call.context;
  if (!store.isWritable(ACCESS_LOG_ENTITY_SET) || checkAccessLogCreate(entry) !== undefined) return unwritableLogReply();
  apply();
  store.appendAccessLogEntry(String(entry.srih_accesslogentryid), entry, RECORDS_SERVICE_WRITER_ID);
  return undefined;
}

/** A refusal of the store: one `refused` entry that names the record the call named, then the refusal as the answer. */
export function refuse(call: Call, reply: Reply, named: Named, receipt: "action" | "scope" = "action"): Reply {
  return commit(call, entryOf(call, { outcome: "refused", receipt, named }), () => undefined) ?? reply;
}

const ruleReply = (status: 403 | 409, reason: string, text: string): Reply =>
  (status === 403 ? forbiddenReply(`SRIH:${RULE}:${reason} ${text}`) : conflictReply(`SRIH:${RULE}:${reason} ${text}`));
export const notAllowed = (): Reply => ruleReply(403, "not_allowed", "The caller may not make this change.");
export const refusedFor = (reason: string, text: string): Reply => ruleReply(409, reason, text);
export const changeInProgress = (): Reply => refusedFor("change_in_progress", "A change to this position is in progress.");

export function isStale(call: Call, row: StoredRow): boolean {
  return call.ifMatch !== "*" && call.ifMatch !== etagOf(row);
}

// ----- the caller and the approver -----

export const rolesOf = (call: Call): string[] => rolesOfGroups(call.context.user.groupIds);
export const callerOf = (call: Call): string => hubUserOf(call.context.user);
export const mayUpdate = (call: Call, position: StoredRow): boolean => mayUpdatePosition(rolesOf(call), ownerOf(position) === callerOf(call));
export const isOwner =(call: Call, position: StoredRow): boolean => ownerOf(position) === callerOf(call);

/** Whether a user holds the SRIH Approver role and may open the position (its scope and level), so the user can be named to approve it. */
export function isEligibleApprover(hubUserId: string, position: StoredRow): boolean {
  const seeded = findSeededUser(hubUserId);
  if (!seeded) return false;
  return holdsApproverRole(rolesOfGroups(seeded.groupIds)) && canSeeRow(withSettingsAccess(seeded), accessOf(position));
}

/** What an In review version's fingerprint is: a hash of the content that was submitted, so a change made after submission is seen. */
export function fingerprintOf(version: StoredRow): string {
  const content = {
    body: version.columns.srih_body, proposedTitle: version.columns.srih_proposedtitle, proposedType: version.columns.srih_proposedtype,
    proposedIssue: version.columns._srih_proposedissue_value ?? null,
  };
  return createHash("sha256").update(JSON.stringify(content)).digest("hex");
}
