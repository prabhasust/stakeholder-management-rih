// RS-40, the records mock's three bound actions on a position (F-022 CR-F022-03, ADR-F022-03 and ADR-F022-04; FR-013, FR-015 to
// FR-017, FR-021, FR-033, FR-034, FR-037, FR-038, NFR-003, NFR-004; contracts/record-store-f022.openapi.yaml):
//   srih_PositionOpenVersionState  does the position have an open version the caller cannot see, and may it be set aside
//   srih_DiscardOpenDraft          an S&E Lead sets aside a Draft the lead cannot see
//   srih_ChangePositionState       submit, approve, return, return-to-draft, discard, retire, name-approver
// The plan calls the rule RS-22; the number is RS-40 in the mock and the contract files (T003). Each action judges the call, then
// writes every row it changes and its own access log entry together, or writes nothing and answers 503 when the entry cannot be
// written (the pattern of scope-change.ts). The shared parts (the body, the entry, the commit) are in position-action-call.ts.
// A copy of the store's rule: early warning only (NFR-INT-11).
import { randomUUID } from "node:crypto";
import { canSeeStoredRow, etagOf, findVisibleRow, type OperationContext } from "./operation-context";
import {
  callerOf, changeInProgress, commit, EVENT_OF_CHANGE, entryOf, fingerprintOf, isEligibleApprover, isOwner, isStale, mayUpdate, notAllowed,
  POSITION_ACTIONS, readCall, refuse, refusedFor, rolesOf, type Call, type Change, type Named, type PositionActionName,
} from "./position-action-call";
import { approverOf, isInOpenAudience, lowerCaseIds, openVersionOf, POSITION_VERSIONS, POSITIONS, refreshAudience } from "./position-audience";
import { judgeNotifications } from "./position-notifications";
import { POSITION_RETURNS } from "./position-rules";
import { notFoundReply, preconditionFailedReply, type Reply } from "./reply";
import { holdsApproverRole, isSeLead } from "./role-rights-copy";
import type { ColumnValues, StoredRow } from "./store";

export { POSITION_ACTIONS, type PositionActionName };

const STALE_REPLY = "The version of the record has changed.";

/** One bound action on a position; `action` is one of POSITION_ACTIONS. */
export function runPositionAction(context: OperationContext, action: PositionActionName, positionId: string, body: ColumnValues): Reply {
  // The `bad_data` fault (SIM-MCK-05): a 200 whose body is not the contract's. Nothing is applied and no entry is written, so the
  // caller cannot tell what happened and the connector answers bad_data.
  if (context.faultMode === "bad_data") return { status: 200, body: context.store.malformedFixture() };
  const call = readCall(context, action, positionId, body);
  if ("status" in call) return call;
  // A call repeated with the same LogRequestId after an accepted one gets the first reply and writes nothing more.
  const repeatKey = `${context.userId}|${action}|${call.requestId}`;
  const first = context.store.actionReplyOf(repeatKey);
  if (first) return { status: first.status, body: first.body };
  const reply = judge(call);
  if (reply.status === 200) context.store.rememberActionReply(repeatKey, { status: reply.status, body: reply.body });
  return reply;
}

function judge(call: Call): Reply {
  const position = findVisibleRow(call.context, POSITIONS, call.positionId);
  const versionId = typeof call.body.VersionId === "string" ? call.body.VersionId.toLowerCase() : undefined;
  const named: Named = versionId ? { entitySet: POSITION_VERSIONS, id: versionId } : { entitySet: POSITIONS, id: call.positionId };
  // A position the caller may not open is answered as a missing one, with one `refused` entry (receipt `scope`).
  if (!position) return refuse(call, notFoundReply(), named, "scope");
  if (call.action === "srih_PositionOpenVersionState") return openVersionState(call, position);
  if (call.action === "srih_DiscardOpenDraft") return discardOpenDraft(call, position);
  return changePositionState(call, position, versionId);
}

// ----- srih_PositionOpenVersionState -----

function openVersionState(call: Call, position: StoredRow): Reply {
  const named: Named = { entitySet: POSITIONS, id: position.id };
  if (!mayUpdate(call, position) && !isSeLead(rolesOf(call))) return refuse(call, notAllowed(), named);
  const open = openVersionOf(call.context.store, position.id);
  let answer: ColumnValues = { Open: false, VisibleToCaller: false, CanDiscardUnseen: false };
  if (open && isInOpenAudience(open, callerOf(call))) {
    answer = { Open: true, VisibleToCaller: true, OpenStatus: open.columns.srih_status, CanDiscardUnseen: false };
  } else if (open) {
    // Nothing of the version is said: not its status, its number, its authors or its wording.
    answer = { Open: true, VisibleToCaller: false, CanDiscardUnseen: canSetAside(call, position, open) };
  }
  return commit(call, entryOf(call, { outcome: "allowed", receipt: "action", named }), () => undefined) ?? { status: 200, body: answer };
}

/** Whether an S&E Lead may set aside this open version: a Draft of an approved position (FR-034). */
function canSetAside(call: Call, position: StoredRow, open: StoredRow): boolean {
  return isSeLead(rolesOf(call)) && open.columns.srih_status === "draft" && position.columns.srih_status === "approved";
}

// ----- srih_DiscardOpenDraft -----

function discardOpenDraft(call: Call, position: StoredRow): Reply {
  const named: Named = { entitySet: POSITIONS, id: position.id };
  if (!isSeLead(rolesOf(call))) return refuse(call, notAllowed(), named);
  // A never-approved position is not the lead's to set aside from: the answer is as for a missing one.
  if (position.columns.srih_status !== "approved") return refuse(call, notFoundReply(), named, "scope");
  if (isStale(call, position)) return preconditionFailedReply(STALE_REPLY);
  const open = openVersionOf(call.context.store, position.id);
  if (!open) return preconditionFailedReply("The position has no open version.");
  if (open.columns.srih_status === "in-review") return refuse(call, changeInProgress(), named);
  if (isInOpenAudience(open, callerOf(call))) return refuse(call, refusedFor("version_open", "The caller can see the Draft and discards it as its author."), named);
  const entry = entryOf(call, { outcome: "allowed", receipt: "action", named: { entitySet: POSITION_VERSIONS, id: open.id }, event: "discarded" });
  return commit(call, entry, () => discard(call, position, open)) ?? { status: 200, body: { Discarded: true } };
}

function discard(call: Call, position: StoredRow, version: StoredRow): void {
  const { context } = call;
  context.store.change(version, {
    srih_status: "discarded", srih_audience: [], _srih_discardedby_value: callerOf(call), srih_discardedon: new Date().toISOString(),
  }, context.userId);
  refreshAudience(context.store, position, context.userId);
}

// ----- srih_ChangePositionState -----

function changePositionState(call: Call, position: StoredRow, versionId: string | undefined): Reply {
  const change = call.change as Change;
  if (change === "retire") return retire(call, position);
  if (change === "name-approver") return nameApprover(call, position);
  const version = findVersionOf(call, position, versionId as string);
  if (!version) return refuse(call, notFoundReply(), { entitySet: POSITION_VERSIONS, id: versionId as string }, "scope");
  const named: Named = { entitySet: POSITION_VERSIONS, id: version.id };
  switch (change) {
    case "submit": return submit(call, position, version, named);
    case "approve": return approve(call, position, version, named);
    case "return": return returnVersion(call, position, version, named, "approver-return");
    case "return-to-draft": return returnVersion(call, position, version, named, "owner-return");
    default: return discardVersion(call, position, version, named);
  }
}

/** The version the call names, when it belongs to this position and the caller may open it (RS-38). */
function findVersionOf(call: Call, position: StoredRow, versionId: string): StoredRow | undefined {
  const version = call.context.store.find(POSITION_VERSIONS, versionId);
  return version && version.columns._srih_position_value === position.id && canSeeStoredRow(call.context, version) ? version : undefined;
}

/** What a refused change of a version says when the version is not in the status the change needs. */
function wrongStatusReply(version: StoredRow): Reply {
  const status = version.columns.srih_status;
  if (status === "in-review") return refusedFor("version_in_review", "The version is In review.");
  if (status === "draft") return refusedFor("version_open", "The version is a Draft.");
  return refusedFor("version_locked", "The version is closed.");
}

function finishVersionChange(call: Call, position: StoredRow, version: StoredRow, named: Named, apply: () => void): Reply {
  // F-032: the notification rows of a submit, approve or return are all judged first; one the store refuses refuses the call (RS-47).
  const notifications = judgeNotifications(call.context, position, call.body);
  if (notifications.refusal) return refuse(call, notifications.refusal, named);
  const entry = entryOf(call, { outcome: "allowed", receipt: "action", named, event: EVENT_OF_CHANGE[call.change as Change] });
  const unwritable = commit(call, entry, () => { apply(); notifications.write(); });
  if (unwritable) return unwritable;
  return { status: 200, body: { Version: etagOf(version), PositionVersion: etagOf(position), LogEntryId: entry.srih_accesslogentryid } };
}

function submit(call: Call, position: StoredRow, version: StoredRow, named: Named): Reply {
  const { context } = call;
  if (!mayUpdate(call, position)) return refuse(call, notAllowed(), named);
  if (isStale(call, version)) return preconditionFailedReply(STALE_REPLY);
  if (version.columns.srih_status !== "draft") return refuse(call, wrongStatusReply(version), named);
  const approver = approverOf(position);
  if (approver !== undefined && lowerCaseIds(version.columns.srih_authors).includes(approver)) {
    return refuse(call, refusedFor("approver_is_self", "An author of the version cannot approve it."), named);
  }
  if (approver === undefined || !isEligibleApprover(approver, position)) {
    return refuse(call, refusedFor("approver_not_eligible", "A named approver who holds the approver role is needed."), named);
  }
  return finishVersionChange(call, position, version, named, () => {
    context.store.change(version, {
      srih_status: "in-review", srih_submissionnumber: Number(version.columns.srih_submissionnumber ?? 0) + 1,
      _srih_submittedby_value: callerOf(call), srih_submittedon: new Date().toISOString(), srih_submittedfingerprint: fingerprintOf(version),
    }, context.userId);
    // A resubmit clears the comment of the last return (FR-017); the return record keeps it.
    delete version.columns.srih_returncomment;
    refreshAudience(context.store, position, context.userId);
  });
}

function approve(call: Call, position: StoredRow, version: StoredRow, named: Named): Reply {
  const { context } = call;
  // The own-draft rule comes before any role rule: an author never approves, whatever else they hold.
  if (lowerCaseIds(version.columns.srih_authors).includes(callerOf(call))) {
    return refuse(call, refusedFor("own_draft", "An author of the version cannot approve it."), named);
  }
  if (!holdsApproverRole(rolesOf(call))) return refuse(call, notAllowed(), named);
  if (approverOf(position) !== callerOf(call)) return refuse(call, refusedFor("not_named_approver", "Only the named approver approves."), named);
  if (isStale(call, version)) return preconditionFailedReply(STALE_REPLY);
  if (version.columns.srih_status !== "in-review") return refuse(call, wrongStatusReply(version), named);
  if (call.body.SubmissionNumber !== version.columns.srih_submissionnumber) {
    return refuse(call, refusedFor("stale_submission", "The version was submitted again after the approver read it."), named);
  }
  if (version.columns.srih_submittedfingerprint !== fingerprintOf(version)) {
    return refuse(call, refusedFor("content_changed", "The content changed after it was submitted."), named);
  }
  return finishVersionChange(call, position, version, named, () => {
    context.store.change(version, {
      srih_status: "approved", srih_locked: true, srih_audience: [], _srih_approvedby_value: callerOf(call), srih_approvedon: new Date().toISOString(),
    }, context.userId);
    context.store.change(position, {
      srih_status: "approved", srih_title: version.columns.srih_proposedtitle ?? position.columns.srih_title,
      srih_positiontype: version.columns.srih_proposedtype ?? position.columns.srih_positiontype,
      _srih_currentapprovedversion_value: version.id, srih_audience: [],
    }, context.userId);
    // The version's issue becomes the position's; none clears it by leaving the column out (a lookup is a uuid with no null in the contract).
    const issue = version.columns._srih_proposedissue_value ?? position.columns._srih_issue_value;
    if (issue) position.columns._srih_issue_value = issue; else delete position.columns._srih_issue_value;
  });
}

/** `return` by the named approver, or `return-to-draft` by the owner once the named approver can no longer approve. */
function returnVersion(call: Call, position: StoredRow, version: StoredRow, named: Named, kind: "approver-return" | "owner-return"): Reply {
  const byApprover = kind === "approver-return";
  const mayReturn = byApprover ? holdsApproverRole(rolesOf(call)) : mayUpdate(call, position) && isOwner(call, position);
  if (!mayReturn) return refuse(call, notAllowed(), named);
  if (byApprover && approverOf(position) !== callerOf(call)) return refuse(call, refusedFor("not_named_approver", "Only the named approver returns."), named);
  if (isStale(call, version)) return preconditionFailedReply(STALE_REPLY);
  if (version.columns.srih_status !== "in-review") return refuse(call, wrongStatusReply(version), named);
  const approver = approverOf(position);
  if (!byApprover && approver !== undefined && isEligibleApprover(approver, position)) {
    return refuse(call, refusedFor("approver_still_eligible", "The named approver can still approve."), named);
  }
  return finishVersionChange(call, position, version, named, () => applyReturn(call, position, version, kind));
}

/** The version goes back to Draft with the comment, one return reason row is kept, and the approver leaves the audience. */
function applyReturn(call: Call, position: StoredRow, version: StoredRow, kind: "approver-return" | "owner-return"): void {
  const { context } = call;
  const comment = String(call.body.Comment);
  const now = new Date().toISOString();
  context.store.change(version, {
    srih_status: "draft", srih_returncomment: comment, srih_returnkind: kind, _srih_returnedby_value: callerOf(call), srih_returnedon: now,
  }, context.userId);
  context.store.insert(POSITION_RETURNS, randomUUID(), {
    "srih_position@odata.bind": `/${POSITIONS}(${position.id})`, "srih_positionversion@odata.bind": `/${POSITION_VERSIONS}(${version.id})`,
    srih_submissionnumber: version.columns.srih_submissionnumber, srih_returnkind: kind, srih_comment: comment,
    "srih_returnedby@odata.bind": `/systemusers(${callerOf(call)})`, srih_returnedon: now,
    srih_scope: position.columns.srih_scope, srih_sensitivity: position.columns.srih_sensitivity, _ownerid_value: position.columns._ownerid_value,
  }, context.userId);
  refreshAudience(context.store, position, context.userId);
}

function discardVersion(call: Call, position: StoredRow, version: StoredRow, named: Named): Reply {
  if (!mayUpdate(call, position)) return refuse(call, notAllowed(), named);
  if (isStale(call, version)) return preconditionFailedReply(STALE_REPLY);
  if (version.columns.srih_status !== "draft") return refuse(call, wrongStatusReply(version), named);
  return finishVersionChange(call, position, version, named, () => discard(call, position, version));
}

function finishPositionChange(call: Call, position: StoredRow, apply: () => void): Reply {
  const entry = entryOf(call, { outcome: "allowed", receipt: "action", named: { entitySet: POSITIONS, id: position.id }, event: EVENT_OF_CHANGE[call.change as Change] });
  return commit(call, entry, apply) ?? { status: 200, body: { PositionVersion: etagOf(position), LogEntryId: entry.srih_accesslogentryid } };
}

function retire(call: Call, position: StoredRow): Reply {
  const { context } = call;
  const named: Named = { entitySet: POSITIONS, id: position.id };
  if (!mayUpdate(call, position)) return refuse(call, notAllowed(), named);
  if (isStale(call, position)) return preconditionFailedReply(STALE_REPLY);
  if (position.columns.srih_status === "retired") return refuse(call, refusedFor("retired", "The position is already retired."), named);
  const open = openVersionOf(context.store, position.id);
  if (open && !isInOpenAudience(open, callerOf(call))) return refuse(call, changeInProgress(), named);
  if (open || position.columns.srih_status !== "approved") return refuse(call, refusedFor("not_retirable", "Only an approved position with no open version is retired."), named);
  return finishPositionChange(call, position, () => {
    context.store.change(position, {
      srih_status: "retired", _srih_retiredby_value: callerOf(call), srih_retiredon: new Date().toISOString(),
      srih_audience: [],
    }, context.userId);
    // The column is cleared by leaving it out: the contract's lookup column is a uuid with no null (a read of a null would fail its check).
    delete position.columns._srih_currentapprovedversion_value;
  });
}

function nameApprover(call: Call, position: StoredRow): Reply {
  const { context } = call;
  const named: Named = { entitySet: POSITIONS, id: position.id };
  if (!mayUpdate(call, position) || !isOwner(call, position)) return refuse(call, notAllowed(), named);
  if (isStale(call, position)) return preconditionFailedReply(STALE_REPLY);
  if (position.columns.srih_status === "retired") return refuse(call, refusedFor("retired", "A retired position takes no approver."), named);
  const open = openVersionOf(context.store, position.id);
  if (open?.columns.srih_status === "in-review") return refuse(call, refusedFor("version_in_review", "A version is In review."), named);
  const approver = String(call.body.Approver).toLowerCase();
  const authors = open ? lowerCaseIds(open.columns.srih_authors) : [];
  if (approver === callerOf(call) || authors.includes(approver)) return refuse(call, refusedFor("approver_is_self", "An author cannot be the approver."), named);
  if (!isEligibleApprover(approver, position)) return refuse(call, refusedFor("approver_not_eligible", "The approver must hold the approver role and open the position."), named);
  return finishPositionChange(call, position, () => {
    context.store.change(position, { _srih_approver_value: approver }, context.userId);
    refreshAudience(context.store, position, context.userId);
  });
}
