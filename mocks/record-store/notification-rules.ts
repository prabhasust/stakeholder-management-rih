// RS-45 to RS-49 of the records mock for a signed-in user (F-032 CR-F032-01; T020; FR-008, FR-009, FR-010, FR-042,
// FR-043, NFR-RF-01, NFR-RF-03). A copy of the store rules in data-model.md section 2 and 3: early warning only
// (NFR-INT-11); the evidence for the rules comes from the real store in sandbox.
//
//   RS-45  Create: the caller is `raisedBy`, the state is `pending`, the caller may open the record, the recipient is a
//          hub user the record names. The store works `teamsAllowed` out; a caller who sends it is refused. No delete.
//   RS-46  A user reads only their own rows (the generic party rule, RS-37, already hides the others) and changes only
//          `readOn`, once. A row older than the retention setting is hidden from every list but stays in the store.
//   RS-48  A scope change sets `teamsAllowed` to `no` on every row not yet sent (`moveAfterScopeChange`).
//   RS-49  A user creates, reads and changes only their own choices (RS-37 again); `risk-escalated` is refused by the
//          contract's enum for the column.
//
// The job identity has its own file (notification-job-rule.ts); it shares `namedUsersOf` and `teamsAllowedOfRecord`.
import { readRingFencedScopes, RING_FENCED_SCOPES_KEY } from "../../packages/access-model/setting-validators";
import { teamsAllowedFor } from "../../packages/notification-rules/teams-allowed";
import { entitySetOfTable, scopeKeyOf, sensitivityKeyOf } from "./columns";
import { hubUserOf } from "./draft-rule";
import { findVisibleRow, type OperationContext } from "./operation-context";
import { NOTIFICATIONS, settingText } from "./notification-retention";
import { ruleRefusal } from "./record-rules";
import { listSeededUsers } from "../shared/persona";
import { forbiddenReply, type Reply } from "./reply";
import type { ColumnValues, RecordStore, StoredRow } from "./store";

export { NOTIFICATIONS };
export const NOTIFICATION_CHOICES = "srih_notificationchoices";

/** The states in which a row has not been delivered or settled: the scope change reaches these and no others (RS-48). */
export const OPEN_TEAMS_STATES: readonly string[] = ["pending", "held-aside", "outcome-unknown"];

export const isNotificationTable = (entitySet: string): boolean => entitySet === NOTIFICATIONS;

/** Whether an id is a seeded hub user (RS-45: a recipient who is not a hub user is refused). */
export function isHubUser(id: string): boolean {
  const wanted = id.toLowerCase();
  // A seeded user's persona id is its hub user id (mocks/shared/persona.ts).
  return listSeededUsers().some((user) => user.personaId.toLowerCase() === wanted);
}

/**
 * The hub users a record names: its responsible person, its approver, the authors of its versions, its consulted and
 * informed people and the recipients of its escalation events. Why one list for every table: the rule says "a hub user
 * the record names (owner, informed or consulted)", and each table keeps its names in different columns.
 */
export function namedUsersOf(store: RecordStore, record: StoredRow): Set<string> {
  const named = new Set<string>();
  const add = (value: unknown): void => { if (typeof value === "string" && value !== "") named.add(value.toLowerCase()); };
  add(record.columns._srih_responsibleperson_value);
  add(record.columns._srih_approver_value);
  for (const navigation of ["srih_commitment_consulted", "srih_commitment_informed"]) {
    for (const targetId of store.associatedIds(record.id, navigation)) {
      const person = store.find("contacts", targetId);
      add(person?.columns._srih_hubuser_value);
    }
  }
  for (const version of store.rowsOf("srih_positionversions")) {
    if (version.columns._srih_position_value !== record.id) continue;
    const authors = version.columns.srih_authors;
    if (Array.isArray(authors)) authors.forEach(add);
  }
  for (const event of store.rowsOf("srih_escalationevents")) {
    if (event.columns._srih_risk_value !== record.id) continue;
    // The recipients are stored as a JSON list of ids (F-023 escalateWrites), so the ids are picked out by their shape, not split on commas.
    (String(event.columns.srih_recipients ?? "").match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi) ?? []).forEach(add);
  }
  return named;
}

/** "yes" or "no" for a record, by the one pure rule the hub uses, reading the ring-fenced scopes setting as the store holds it. */
export function teamsAllowedOfRecord(store: RecordStore, record: StoredRow): "yes" | "no" {
  const scope = scopeKeyOf(record.columns.srih_scope);
  const sensitivity = sensitivityKeyOf(record.columns.srih_sensitivity);
  if (scope === undefined || sensitivity === undefined) return "no";
  return teamsAllowedFor({ scope, sensitivity }, readRingFencedScopes(settingText(store, RING_FENCED_SCOPES_KEY)));
}

/** The rule shared by a user's and the job's create: the recipient is a hub user and the record names them. */
export function refuseUnnamedRecipient(store: RecordStore, record: StoredRow, recipient: unknown): Reply | undefined {
  const id = String(recipient ?? "").toLowerCase();
  if (!isHubUser(id)) return ruleRefusal("RS-45", "srih_recipient", "The recipient is not a hub user.");
  return namedUsersOf(store, record).has(id) ? undefined
    : ruleRefusal("RS-45", "srih_recipient", "The recipient is not named by the record.");
}

/** RS-45 for a signed-in user's create. Returns a refusal, or the body with the `teamsAllowed` the store worked out. */
export function judgeNotificationCreate(context: OperationContext, body: ColumnValues): { refusal?: Reply; body: ColumnValues } {
  const refuse = (rule: Reply): { refusal: Reply; body: ColumnValues } => ({ refusal: rule, body });
  if (body.srih_teamsallowed !== undefined) return refuse(ruleRefusal("RS-45", "srih_teamsallowed", "The store works this out; a caller does not send it."));
  if (String(body.srih_raisedby ?? "").toLowerCase() !== hubUserOf(context.user)) {
    return refuse(ruleRefusal("RS-45", "srih_raisedby", "A user raises a notification in their own name only."));
  }
  if (body.srih_teamsstate !== "pending") return refuse(ruleRefusal("RS-45", "srih_teamsstate", "A notification starts pending."));
  const recordSet = entitySetOfTable(String(body.srih_recordtable ?? ""));
  const record = recordSet === undefined ? undefined : findVisibleRow(context, recordSet, String(body.srih_record ?? "").toLowerCase());
  if (record === undefined) return refuse(ruleRefusal("RS-45", "srih_record", "The record does not exist."));
  const unnamed = refuseUnnamedRecipient(context.store, record, body.srih_recipient);
  if (unnamed) return refuse(unnamed);
  return { body: { ...body, srih_teamsallowed: teamsAllowedOfRecord(context.store, record) } };
}

/** RS-46 for a user's change: only `srih_readon`, and a repeat keeps the first value. */
export function refuseNotificationChange(row: StoredRow, body: ColumnValues): Reply | undefined {
  if (row.entitySet !== NOTIFICATIONS) return undefined;
  const refused = Object.keys(body).find((column) => column !== "srih_readon");
  if (refused !== undefined) return forbiddenReply("SRIH:RS-46:srih_readon A user changes only the read mark of their own notification.");
  return undefined;
}

/** RS-46: a repeat of the read mark keeps the first value, so the body is dropped when the row is already marked. */
export function keepFirstReadMark(row: StoredRow, body: ColumnValues): ColumnValues {
  if (row.entitySet !== NOTIFICATIONS || row.columns.srih_readon === null || row.columns.srih_readon === undefined) return body;
  return {};
}

/** The kind of a scope change that RS-48 must reach: the open rows of the record (a sent one keeps its history). */
export const isOpenNotification = (row: StoredRow): boolean => row.entitySet === NOTIFICATIONS && OPEN_TEAMS_STATES.includes(String(row.columns.srih_teamsstate));
