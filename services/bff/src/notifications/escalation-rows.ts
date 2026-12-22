// The notification rows of a risk escalation (F-032 T091, CR-F032-05; FR-004, FR-043, FS-NOT-04). One row per recipient of the escalation
// event, added to the same change set as the flag, its history line and the event, so there is never an event without its rows or the
// reverse (ADR-F032-04). A repeat of the same level writes no event (F-023 E-1), so it raises no row.
//
// F-023 has already judged the contacts: `recipientsOf` keeps only those who may open the risk and counts the rest, so this builder is given
// that list and does not judge access again. It still goes through `notificationRowsFor`, the one builder of event rows, for the once-only
// row id and for `teamsAllowed`, which is worked out here only to compare with what the store stores (RS-47). Rows hold ids only.
import type { ChangeSetWrite, StoredRecord } from "../../../../connectors/record-store/port";
import { readRingFencedScopes, RING_FENCED_SCOPES_KEY } from "../../../../packages/access-model/setting-validators";
import { escalationEventKey } from "../../../../packages/notification-rules/event-keys";
import type { RegisterReader } from "../register/register-reads";
import { notificationRowsFor } from "./raise";

/** The create writes for the event's recipients, to be added to the escalation change set. */
export async function escalationNotificationWrites(
  reader: RegisterReader, risk: StoredRecord, escalationEventId: string, recipients: readonly string[], act: { by: string; on: string },
): Promise<ChangeSetWrite[]> {
  if (recipients.length === 0) return [];
  const ringFenced = await reader.readSettingText(RING_FENCED_SCOPES_KEY);
  const raised = await notificationRowsFor(
    {
      kind: "risk-escalated", eventKey: escalationEventKey(escalationEventId), recordTable: "risk", record: risk.id,
      recipients, raisedOn: act.on,
    },
    act.by,
    {
      // Already decided by F-023 for these recipients: they are hub users who may open the risk.
      isHubUser: async () => true,
      mayOpen: () => true,
      recordClass: { scope: String(risk.scope ?? ""), sensitivity: String(risk.sensitivity ?? "") },
      ringFencedScopes: readRingFencedScopes(ringFenced.ok ? ringFenced.value : null),
    },
  );
  return raised.rows.map((row): ChangeSetWrite => ({ action: "create", table: "notification", id: row.id, fields: row.fields }));
}
