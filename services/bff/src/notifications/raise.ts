// `notificationRowsFor`: the one builder of event-driven notification rows (F-032 ADR-F032-04, T028; FR-003, FR-005, FR-009,
// FR-010, FR-043). The door or store action that causes an event adds these rows to its own all-or-nothing change, as the
// signed-in user, so there is never an event without its rows or the reverse.
//
// For each recipient it applies, in this order: de-duplication (a person named twice gets one row); the hub-user check
// (F-012 `HubUserDirectory`; an unreadable list refuses every recipient, FR-009); whether that person may open the record,
// judged on their own access (the doors build `mayOpen` with `accessOfNamedUser` + `mayOpen` from register/owners.ts, FR-010).
// A recipient who fails either check gets no row and is only counted: the result never says who was left out.
//
// The row holds references only (D12, FR-011): the ids, the event key and the kind, never a title, a name or a comment.
// `teamsAllowed` is worked out here with the one pure rule, but it is not part of the fields to write: the store works it out
// again at creation and refuses a caller who sends it (RS-47). It is returned beside the fields so a test, and the door, can
// check the store agreed.
import type { RecordFields } from "../../../../connectors/record-store/port";
import type { NotificationKind } from "../../../../packages/notification-rules/kinds";
import { notificationRowId } from "../../../../packages/notification-rules/event-keys";
import { teamsAllowedFor, type RecordClass, type TeamsAllowed } from "../../../../packages/notification-rules/teams-allowed";

/** The tables a notification can be about (data-model section 2). */
export type NotificationRecordTable = "commitment" | "position" | "risk" | "person" | "organisation";

/** What happened: the kind, its once-only key, the record, and everyone it names. */
export interface RaiseEvent {
  kind: NotificationKind;
  eventKey: string;
  recordTable: NotificationRecordTable;
  record: string;
  /** Hub user ids, in the order the event names them. May hold the same person twice. */
  recipients: readonly string[];
  /** The event time as an ISO date-time (FR-007). */
  raisedOn: string;
}

/** What the builder needs to decide; the door supplies each answer from the request it is serving. */
export interface RaiseDependencies {
  /** Whether the id is a hub user. Rejects when the list cannot be read; every recipient is then refused (fails closed). */
  isHubUser(hubUserId: string): Promise<boolean>;
  /** Whether that hub user may open the record, judged on their own access. */
  mayOpen(hubUserId: string): boolean;
  /** The record's scope and sensitivity, as read in this request. */
  recordClass: RecordClass;
  /** The `notification.ringFencedScopes` setting, or null when it could not be read. */
  ringFencedScopes: readonly string[] | null;
}

export interface RaisedRow {
  /** The once-only id: UUID v5 of the event key and the recipient, so a second raise is refused by the store (FR-008). */
  id: string;
  /** The fields to write. No `teamsAllowed`: the store sets it (RS-47). */
  fields: RecordFields;
  /** The hub's own answer, for comparison with what the store stored. */
  teamsAllowed: TeamsAllowed;
}

export interface RaiseResult {
  rows: RaisedRow[];
  /** How many distinct recipients got no row. Never who. */
  notNotifiedCount: number;
}

/** The distinct ids, in the order first named. */
const distinct = (ids: readonly string[]): string[] => [...new Set(ids)];

/** Whether the person gets a row. A directory that cannot be read is a refusal, not an error (FR-009). */
async function mayBeTold(recipient: string, dependencies: RaiseDependencies): Promise<boolean> {
  try {
    return (await dependencies.isHubUser(recipient)) && dependencies.mayOpen(recipient);
  } catch {
    return false;
  }
}

export async function notificationRowsFor(event: RaiseEvent, causingUser: string, dependencies: RaiseDependencies): Promise<RaiseResult> {
  const teamsAllowed = teamsAllowedFor(dependencies.recordClass, dependencies.ringFencedScopes === null ? null : [...dependencies.ringFencedScopes]);
  const rows: RaisedRow[] = [];
  let notNotifiedCount = 0;
  for (const recipient of distinct(event.recipients)) {
    if (!(await mayBeTold(recipient, dependencies))) {
      notNotifiedCount += 1;
      continue;
    }
    rows.push({
      id: notificationRowId(event.eventKey, recipient),
      fields: {
        eventKey: event.eventKey, kind: event.kind, recordTable: event.recordTable, record: event.record, recipient,
        raisedBy: causingUser, raisedOn: event.raisedOn, teamsState: "pending",
      },
      teamsAllowed,
    });
  }
  return { rows, notNotifiedCount };
}
