// The notification rows a position's submit, approve or return raises (F-032 T088, CR-F032-04; FR-003, FR-043, FS-NOT-02, FS-NOT-03).
// The lifecycle door reads who the event names, builds the rows with `notificationRowsFor` and sends them inside the same store action as
// the change, as the signed-in user, so there is never an event without its rows or the reverse (ADR-F032-04).
//
//   submit   tells the named approver                          event key: position:<id>:<version>:submitted:<new submission number>
//   approve  tells every author of the version and the owner   event key: ...:approved:<submission number>
//   return   tells every author of the version and the owner   event key: ...:returned:<submission number>
//
// The rows hold ids only. The return comment, the title and the wording are never read here, so they cannot reach a row (FR-011, D12).
import type { PositionNotificationRow, StoredRecord } from "../../../../connectors/record-store/port";
import { readRingFencedScopes, RING_FENCED_SCOPES_KEY } from "../../../../packages/access-model/setting-validators";
import { positionEventKey, type PositionOutcome } from "../../../../packages/notification-rules/event-keys";
import { factsOf } from "../access/record-facts";
import { accessOfNamedUser, mayOpen } from "../register/owners";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { POSITION_FIELDS, VERSION_FIELDS } from "../positions/position-views";
import { notificationRowsFor } from "./raise";

/** The three changes that tell people, and what each one's event is called. */
export type NotifyingChange = "submit" | "approve" | "return";
const OUTCOME_OF: Record<NotifyingChange, PositionOutcome> = { submit: "submitted", approve: "approved", return: "returned" };
const KIND_OF: Record<NotifyingChange, PositionNotificationRow["kind"]> = { submit: "position-submitted", approve: "position-approved", return: "position-returned" };
/** One page of a position's versions is more than any position has; the read stops there. */
const VERSION_PAGE_SIZE = 100;

/** What a door needs from the directory. Both are the lists F-009's last read saw (the same ones the owner doors use). */
export interface PositionEventDirectory {
  groupsOfNamedUser?: (hubUserId: string) => readonly string[] | undefined;
  knownHubUsers?: () => readonly string[];
}

export interface PositionEventRows {
  rows: PositionNotificationRow[];
  /** How many distinct people the event names who got no row. Never who. */
  notNotifiedCount: number;
}

const idsOf = (value: unknown): string[] => (Array.isArray(value) ? value.map((id) => String(id).toLowerCase()) : []);
const textOf = (value: unknown): string | undefined => (typeof value === "string" && value !== "" ? value.toLowerCase() : undefined);

/**
 * The rows for one change to one version. `undefined` rows (an empty list) are fine: the change is still made and nobody is counted.
 * A position or version that cannot be read gives no rows and a count of 0; the store then refuses or makes the change on its own rules.
 */
export async function positionEventRows(
  reader: RegisterReader, directory: PositionEventDirectory, change: NotifyingChange, positionId: string, versionId: string, now: Date,
): Promise<ReadResult<PositionEventRows>> {
  const none: ReadResult<PositionEventRows> = { ok: true, value: { rows: [], notNotifiedCount: 0 } };
  const user = await reader.user();
  const position = await reader.readOne("position", positionId, POSITION_FIELDS);
  if (!position.ok) return position;
  if (position.value === undefined) return none;
  const versions = await reader.listAll("position-version", { where: { position: positionId }, fields: VERSION_FIELDS, pageSize: VERSION_PAGE_SIZE }, 1);
  if (!versions.ok) return versions;
  const version: StoredRecord | undefined = versions.value.rows.find((row) => row.id.toLowerCase() === versionId);
  if (version === undefined) return none;

  const owner = textOf(position.value.responsiblePerson);
  const approver = textOf(position.value.approver);
  const sofar = typeof version.submissionNumber === "number" ? version.submissionNumber : 0;
  // A submit makes the next number; the store writes it in the same step, so the key names the number this submit will hold.
  const submission = change === "submit" ? sofar + 1 : sofar;
  const recipients = change === "submit" ? [approver] : [...idsOf(version.authors), owner];

  const ringFenced = await reader.readSettingText(RING_FENCED_SCOPES_KEY);
  // Scope and clearance only, as the store judges an approver (approver-eligibility.ts): a never-approved position's audience is left out, because
  // the approver joins it only when the version is submitted, and the notification is raised in that same step.
  const facts = { ...factsOf("position", position.value), status: "approved", audience: undefined };
  const raised = await notificationRowsFor(
    {
      kind: KIND_OF[change], eventKey: positionEventKey(positionId, versionId, OUTCOME_OF[change], submission), recordTable: "position", record: positionId,
      recipients: recipients.filter((id): id is string => id !== undefined), raisedOn: now.toISOString(),
    },
    user.hubUserId,
    {
      // A directory that cannot be read refuses every recipient (FR-009): both lists missing is the same as unreadable.
      isHubUser: async (hubUserId) => {
        if (directory.knownHubUsers === undefined) throw new Error("The hub-user list is not available.");
        return directory.knownHubUsers().some((known) => known.toLowerCase() === hubUserId);
      },
      mayOpen: (hubUserId) => directory.groupsOfNamedUser !== undefined
        && mayOpen(accessOfNamedUser(directory.groupsOfNamedUser, reader.request.settings, hubUserId), facts),
      recordClass: { scope: String(position.value.scope ?? ""), sensitivity: String(position.value.sensitivity ?? "") },
      ringFencedScopes: readRingFencedScopes(ringFenced.ok ? ringFenced.value : null),
    },
  );
  // A person the event leaves unnamed (no approver yet) is not counted: nothing named them.
  return {
    ok: true,
    value: {
      notNotifiedCount: raised.notNotifiedCount,
      rows: raised.rows.map((row) => ({
        id: row.id, eventKey: String(row.fields.eventKey), kind: KIND_OF[change], recipient: String(row.fields.recipient),
        raisedBy: String(row.fields.raisedBy), raisedOn: String(row.fields.raisedOn),
      })),
    },
  };
}
