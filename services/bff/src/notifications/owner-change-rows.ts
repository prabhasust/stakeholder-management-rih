// The notification rows of a primary owner change (F-032 T094, CR-F032-06; FR-005, FR-046, FS-NOT-07). The old and the new primary owner each
// get one `owner-changed` row, in the same change set as the change and the F-035 activity entries (ADR-F032-04). A secondary owner change
// raises none. The row holds ids only: never the stakeholder's name or an owner's name.
//
// Order in the change set matters to the store's rule RS-45 ("the recipient is a hub user the record names"): the stakeholder row names only
// its current responsible person, so a former owner's row is written first, while they are still named, and the new owner's after the stakeholder
// has been updated. Both are in the one all-or-nothing change set, so the order is not seen from outside.
import type { ChangeSetWrite } from "../../../../connectors/record-store/port";
import { readRingFencedScopes, RING_FENCED_SCOPES_KEY } from "../../../../packages/access-model/setting-validators";
import { ownerChangeEventKey } from "../../../../packages/notification-rules/event-keys";
import type { RecordFacts } from "../../../../packages/access-model";
import { accessOfNamedUser, mayOpen } from "../register/owners";
import type { RegisterReader } from "../register/register-reads";
import type { StakeholderTable } from "../api/register-write-doors";
import { notificationRowsFor, type RaisedRow } from "./raise";

export interface OwnerChangeNotifications {
  /** The rows of owners who are leaving: written before the stakeholder row changes. */
  beforeChange: ChangeSetWrite[];
  /** The new owner's row: written once the stakeholder names them. */
  afterChange: ChangeSetWrite[];
  /** How many distinct people the event names who got no row. Never who. */
  notNotifiedCount: number;
}

export interface OwnerChange {
  table: StakeholderTable;
  stakeholderId: string;
  /** The stakeholder's version the change is made on (the If-Match the user sent). */
  version: string;
  facts: RecordFacts;
  earlierOwners: readonly string[];
  newOwner: string;
  changedBy: string;
  now: Date;
}

export async function ownerChangeNotifications(
  reader: RegisterReader,
  directory: { groupsOfNamedUser?: (hubUserId: string) => readonly string[] | undefined; knownHubUsers?: () => readonly string[] },
  change: OwnerChange,
): Promise<OwnerChangeNotifications> {
  const ringFenced = await reader.readSettingText(RING_FENCED_SCOPES_KEY);
  const raised = await notificationRowsFor(
    {
      kind: "owner-changed", eventKey: ownerChangeEventKey(change.stakeholderId, change.version), recordTable: change.table,
      record: change.stakeholderId, recipients: [...change.earlierOwners, change.newOwner], raisedOn: change.now.toISOString(),
    },
    change.changedBy,
    {
      isHubUser: async (hubUserId) => {
        if (directory.knownHubUsers === undefined) throw new Error("The hub-user list is not available.");
        return directory.knownHubUsers().some((known) => known.toLowerCase() === hubUserId.toLowerCase());
      },
      mayOpen: (hubUserId) => directory.groupsOfNamedUser !== undefined
        && mayOpen(accessOfNamedUser(directory.groupsOfNamedUser, reader.request.settings, hubUserId), change.facts),
      recordClass: { scope: String(change.facts.scope ?? ""), sensitivity: String(change.facts.sensitivity ?? "") },
      ringFencedScopes: readRingFencedScopes(ringFenced.ok ? ringFenced.value : null),
    },
  );
  const toWrite = (row: RaisedRow): ChangeSetWrite => ({ action: "create", table: "notification", id: row.id, fields: row.fields });
  const beforeChange: ChangeSetWrite[] = [];
  const afterChange: ChangeSetWrite[] = [];
  for (const row of raised.rows) (String(row.fields.recipient) === change.newOwner ? afterChange : beforeChange).push(toWrite(row));
  return { beforeChange, afterChange, notNotifiedCount: raised.notNotifiedCount };
}
