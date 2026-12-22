// RS-47 to RS-49 and RS-51 of the records mock for the notification job identity (F-032 T020, T021; FR-008, FR-042, FR-043,
// NFR-RF-03). A copy of the rules in data-model.md sections 2 and 3: early warning only (NFR-INT-11).
//
//   Reads   Notification rows in the four working states, and only the columns RS-48 lists. A choice row, only `user`,
//           `kind` and `teams`, only for a recipient of a row it is working on (RS-51). No other table.
//   Claim   A change of `teamsState` with the row's version (`If-Match`) and only the moves of RS-49. A stale version
//           is 412; any other move is 409 `conflict`. `sending` is accepted only while `teamsAllowed` is `yes`.
//   Create  Only a `commitment-reminder` with `raisedBy` null, for a hub user the commitment names (RS-47).
//   Never   A delete, or a change of any other column.
// The persona acts for no user, so no scope or level step applies to what it reads, as for the reminder check (RS-23).
import { recordStoreContract, canonicalFieldOf, schemaNameOfEntitySet } from "./columns";
import { QueryError } from "./odata-query";
import { RECORDS_NOTIFICATION_JOB_PERSONA_ID } from "../shared/persona";
import {
  NOTIFICATION_CHOICES, NOTIFICATIONS, refuseUnnamedRecipient, teamsAllowedOfRecord,
} from "./notification-rules";
import { owningTeamOf } from "./owning-team";
import { askedFields, filteredRows, onlyFrom, pageOf, type ReminderCall } from "./reminder-read";
import { conflictReply, forbiddenReply, badRequestReply, notFoundReply, preconditionFailedReply, type Reply } from "./reply";
import { etagOf, headerText } from "./operation-context";
import type { ColumnValues, StoredRow } from "./store";

const WORKING_STATES: readonly string[] = ["pending", "sending", "held-aside", "outcome-unknown"];
/** RS-48: the only columns of a notification the job reads. */
const NOTIFICATION_FIELDS = new Set([
  "notification.eventKey", "notification.kind", "notification.recordTable", "notification.record", "notification.recipient",
  "notification.raisedOn", "notification.teamsAllowed", "notification.teamsState", "notification.scope", "notification.sensitivity",
]);
/** RS-51: the only columns of a choice the job reads. */
const CHOICE_FIELDS = new Set(["notificationChoice.user", "notificationChoice.kind", "notificationChoice.teams"]);
/** RS-49: the columns a claim may write, besides the state itself. */
const CLAIM_COLUMNS: readonly string[] = ["srih_teamsstate", "srih_notsentreason", "srih_teamssenton"];
/** RS-49: where each state may go. */
const MOVES: Record<string, readonly string[]> = {
  pending: ["sending", "not-sent"],
  sending: ["sent", "held-aside", "outcome-unknown"],
  "held-aside": ["sending", "discarded"],
  "outcome-unknown": ["sending", "discarded"],
};

const refusal = (what: string): Reply => forbiddenReply(`SRIH:RS-48 The notification job may not ${what}.`);

/** What the server knows of the call; the reminder check's call, plus the body and the method. */
export interface NotificationJobCall extends ReminderCall {
  method: string;
  body: ColumnValues;
  /** The id in the record's address, for a read, a change or a create. */
  recordId?: string;
}

/** A filter on a column the job may not read would reveal its value, so the filter may name listed columns only. */
function filterNamesOnly(call: NotificationJobCall, entitySet: string, allowed: ReadonlySet<string>): boolean {
  const text = call.query.get("$filter") ?? "";
  const named = text.match(/srih_[a-z]+/g) ?? [];
  return named.every((column) => {
    const field = canonicalFieldOf(entitySet, column);
    return field !== undefined && allowed.has(field);
  });
}

function notificationRows(call: NotificationJobCall): StoredRow[] {
  return filteredRows(call, NOTIFICATIONS).filter((row) => WORKING_STATES.includes(String(row.columns.srih_teamsstate)));
}

function listNotifications(call: NotificationJobCall): Reply {
  const asked = askedFields(call, NOTIFICATIONS);
  if (!asked || !onlyFrom(asked.fields, NOTIFICATION_FIELDS)) return refusal("read that column of a notification");
  if (!filterNamesOnly(call, NOTIFICATIONS, NOTIFICATION_FIELDS)) return refusal("filter on that column of a notification");
  return pageOf(call, NOTIFICATIONS, notificationRows(call), asked.columns);
}

function readNotification(call: NotificationJobCall): Reply {
  const asked = askedFields(call, NOTIFICATIONS);
  if (!asked || !onlyFrom(asked.fields, NOTIFICATION_FIELDS)) return refusal("read that column of a notification");
  const row = notificationRows(call).find((candidate) => candidate.id === call.recordId);
  if (!row) return notFoundReply();
  const shaped: ColumnValues = { "@odata.etag": etagOf(row) };
  for (const column of asked.columns) shaped[column] = row.columns[column];
  return { status: 200, body: shaped, headers: { ETag: etagOf(row) } };
}

function listChoices(call: NotificationJobCall): Reply {
  const asked = askedFields(call, NOTIFICATION_CHOICES);
  if (!asked || !onlyFrom(asked.fields, CHOICE_FIELDS)) return refusal("read that column of a choice");
  if (!filterNamesOnly(call, NOTIFICATION_CHOICES, CHOICE_FIELDS)) return refusal("filter on that column of a choice");
  // ASSUMPTION: "recipients of rows it is sending" is read as recipients of a row that is pending or sending, because the job
  // reads a choice to decide a pending row (muted or not) before it claims it.
  const recipients = new Set(call.store.rowsOf(NOTIFICATIONS)
    .filter((row) => ["pending", "sending"].includes(String(row.columns.srih_teamsstate)))
    .map((row) => String(row.columns.srih_recipient).toLowerCase()));
  const rows = filteredRows(call, NOTIFICATION_CHOICES).filter((row) => recipients.has(String(row.columns.srih_user).toLowerCase()));
  return pageOf(call, NOTIFICATION_CHOICES, rows, asked.columns);
}

/** RS-49: one conditional claim. */
function claim(call: NotificationJobCall): Reply {
  const sentVersion = headerText(call.headers["if-match"]);
  if (sentVersion === undefined) return badRequestReply("SRIH:RS-49:If-Match The claim carries the version of the row.");
  const row = call.store.find(NOTIFICATIONS, call.recordId as string);
  if (!row || !WORKING_STATES.includes(String(row.columns.srih_teamsstate))) return notFoundReply();
  const outside = Object.keys(call.body).find((column) => !CLAIM_COLUMNS.includes(column));
  if (outside !== undefined) return forbiddenReply(`SRIH:RS-49:${outside} The job changes the delivery columns only.`);
  if (sentVersion !== etagOf(row)) return preconditionFailedReply("The version of the record has changed.");
  const from = String(row.columns.srih_teamsstate);
  const to = String(call.body.srih_teamsstate ?? "");
  if (!(MOVES[from] ?? []).includes(to)) return conflictReply(`SRIH:RS-49:srih_teamsstate A row moves from ${from} to ${to} only by a listed step.`);
  if (to === "sending" && row.columns.srih_teamsallowed !== "yes") {
    return conflictReply("SRIH:RS-49:srih_teamsstate Teams is not allowed for this row.");
  }
  call.store.change(row, call.body, RECORDS_NOTIFICATION_JOB_PERSONA_ID);
  return { status: 204, headers: { "OData-EntityId": `${call.origin}${call.pathname}`, ETag: etagOf(row) } };
}

/** RS-47 for the job: a commitment reminder with no `raisedBy`, for a hub user the commitment names. */
function createReminder(call: NotificationJobCall): Reply {
  const { body } = call;
  const id = call.recordId as string;
  if (body.srih_kind !== "commitment-reminder" || body.srih_raisedby !== null) {
    return forbiddenReply("SRIH:RS-47:srih_kind The job raises commitment reminders only, with no raising user.");
  }
  if (body.srih_teamsallowed !== undefined) return badRequestReply("SRIH:RS-47:srih_teamsallowed The store works this out; a caller does not send it.");
  if (body.srih_teamsstate !== "pending") return badRequestReply("SRIH:RS-47:srih_teamsstate A notification starts pending.");
  if (body.srih_recordtable !== "commitment") return badRequestReply("SRIH:RS-47:srih_recordtable A reminder is about a commitment.");
  const record = call.store.find("srih_commitments", String(body.srih_record ?? "").toLowerCase());
  if (!record) return badRequestReply("SRIH:RS-47:srih_record The record does not exist.");
  const unnamed = refuseUnnamedRecipient(call.store, record, body.srih_recipient);
  if (unnamed) return unnamed;
  if (call.store.find(NOTIFICATIONS, id)) return preconditionFailedReply("A record with this id already exists.");
  const filled: ColumnValues = {
    ...body, srih_teamsallowed: teamsAllowedOfRecord(call.store, record),
    srih_scope: record.columns.srih_scope, srih_sensitivity: record.columns.srih_sensitivity,
  };
  const problem = recordStoreContract().validateDetailed(schemaNameOfEntitySet(NOTIFICATIONS) as string, filled)[0];
  if (problem) return badRequestReply(`SRIH:RS-06:${problem.property} The value is not accepted (${problem.keyword}).`);
  const saved = call.store.insert(NOTIFICATIONS, id, { ...filled, _ownerid_value: owningTeamOf(filled) }, RECORDS_NOTIFICATION_JOB_PERSONA_ID);
  return { status: 204, headers: { "OData-EntityId": `${call.origin}${call.pathname}`, ETag: etagOf(saved) } };
}

/** The reply to one call by the notification job persona. Every route and column not listed above is refused. */
export function notificationJobReply(call: NotificationJobCall): Reply {
  try {
    const { operationName, entitySet } = call;
    if (entitySet === NOTIFICATIONS) {
      if (operationName === "listRecords") return listNotifications(call);
      if (operationName === "readRecord") return readNotification(call);
      if (operationName === "writeRecord" && headerText(call.headers["if-none-match"]) === "*") return createReminder(call);
      if (operationName === "writeRecord") return claim(call);
      if (operationName === "deleteRecord") return forbiddenReply("SRIH:RS-47 Nothing is deleted from a notification.");
    }
    if (entitySet === NOTIFICATION_CHOICES && operationName === "listRecords") return listChoices(call);
    return refusal("use this route");
  } catch (error) {
    if (error instanceof QueryError) return badRequestReply(error.message);
    throw error;
  }
}
