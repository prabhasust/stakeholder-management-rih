// F-023 (FR-010, FR-011, FR-013; CR-F023-02): who may escalate a risk or clear its escalation, and what each writes.
// The predicate is used both to show the buttons and by the escalation doors. Each change is one change set on the
// risk's version, all or none, so the flag, its history line and the event never disagree (ADR-F023-04).
import { randomUUID } from "node:crypto";
import type { ChangeSetWrite, StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, type RecordFacts, type UserAccess } from "../../../../packages/access-model";
import type { EscalationLevel } from "../../../../packages/canonical-model/types";
import { escalationEventId } from "./escalation-ids";
import type { Recipients } from "./escalation-recipients";

/**
 * The user may change the risk, and is either its owner or holds F-006's escalation approval on it. The rights come
 * from the access model, so no role is named here.
 */
export function mayChangeEscalation(user: UserAccess, facts: RecordFacts): boolean {
  if (!decideAction(user, "edit", facts).allowed) return false;
  return facts.responsiblePerson === user.hubUserId || decideAction(user, "approve", facts).allowed;
}

export type { EscalationLevel };

/** Who acted and when. */
export interface Act {
  by: string;
  on: string;
}

function historyLine(risk: StoredRecord, entryType: "set" | "clear", level: string, act: Act, note?: string): ChangeSetWrite {
  return {
    action: "create", table: "risk-escalation", id: randomUUID(),
    fields: { risk: risk.id, entryType, level, actedBy: act.by, actedOn: act.on, ...(note === undefined ? {} : { note }) },
  };
}

/** The flag, its history line and the one event. The event carries the title and rating, never the free text. */
export function escalateWrites(risk: StoredRecord, level: EscalationLevel, act: Act, told: Recipients): ChangeSetWrite[] {
  return [
    {
      action: "update", table: "risk", id: risk.id, version: String(risk.version),
      changes: { escalated: true, escalatedTo: level, escalatedBy: act.by, escalatedOn: act.on },
    },
    historyLine(risk, "set", level, act),
    {
      action: "create", table: "escalation-event", id: escalationEventId(risk.id, String(risk.version)),
      fields: {
        risk: risk.id, riskTitle: String(risk.title), riskRating: Number(risk.rating), level, flaggedBy: act.by, flaggedOn: act.on,
        recipients: JSON.stringify(told.recipients), notNotifiedCount: told.notNotifiedCount,
      },
    },
  ];
}

/** The flag emptied and the history line that keeps the note. */
export function clearWrites(risk: StoredRecord, note: string, act: Act): ChangeSetWrite[] {
  return [
    {
      action: "update", table: "risk", id: risk.id, version: String(risk.version),
      changes: { escalated: false, escalatedTo: null, escalatedBy: null, escalatedOn: null },
    },
    historyLine(risk, "clear", String(risk.escalatedTo), act, note),
  ];
}
