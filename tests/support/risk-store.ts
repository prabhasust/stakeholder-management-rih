// Test support for F-023's change to the record store (CR-F023-01): the fields of a new risk and of the rows that hang
// from it, and the change-set shapes the escalation doors write. Values that name people come from the identity seed;
// no test hand-writes a business record that the pack holds.
import type { ChangeSetWrite, RecordFields } from "../../connectors/record-store/port";
import { newId, seedRowsOf, twoHubUsers } from "./register-store-harness";

export const ESCALATED_AT = "2026-11-28T01:00:00.000Z";
export const [RISK_OWNER, OTHER_HUB_USER] = twoHubUsers();

export function newRiskFields(overrides: RecordFields = {}): RecordFields {
  return {
    title: "Contract test risk", likelihood: 4, consequence: 5, status: "open",
    scope: "network", sensitivity: "general", responsiblePerson: RISK_OWNER, ...overrides,
  };
}

export function historyFields(riskId: string, entryType: "set" | "clear", overrides: RecordFields = {}): RecordFields {
  return {
    risk: riskId, entryType, level: "elt", actedBy: RISK_OWNER, actedOn: ESCALATED_AT,
    ...(entryType === "clear" ? { note: "Cleared in a contract test." } : {}), ...overrides,
  };
}

export function eventFields(riskId: string, overrides: RecordFields = {}): RecordFields {
  return {
    risk: riskId, riskTitle: "Contract test risk", riskRating: 20, level: "elt", flaggedBy: RISK_OWNER,
    flaggedOn: ESCALATED_AT, recipients: JSON.stringify([OTHER_HUB_USER]), notNotifiedCount: 0, ...overrides,
  };
}

export function seededIssueId(): string {
  const issue = seedRowsOf("srih_issues").find((row) => row.scope === "network" && row.sensitivity === "general");
  if (!issue) throw new Error("The records seed holds no network, general issue.");
  return issue.mockSeedForm.srih_issueid as string;
}

export function relationFields(riskId: string, relatedRecord: string = seededIssueId()): RecordFields {
  return { risk: riskId, relatedTable: "srih_issue", relatedRecord };
}

/** The escalation change set of ADR-F023-04: the risk on its version, one history row, one event. */
export function escalateWrites(riskId: string, version: string, historyId = newId(), eventId = newId()): ChangeSetWrite[] {
  return [
    { action: "update", table: "risk", id: riskId, version, changes: { escalated: true, escalatedTo: "elt", escalatedBy: RISK_OWNER, escalatedOn: ESCALATED_AT } },
    { action: "create", table: "risk-escalation", id: historyId, fields: historyFields(riskId, "set") },
    { action: "create", table: "escalation-event", id: eventId, fields: eventFields(riskId) },
  ];
}

/** The clear change set: the risk's flag emptied on its version, and one history row with the note. */
export function clearWrites(riskId: string, version: string, historyId = newId()): ChangeSetWrite[] {
  return [
    { action: "update", table: "risk", id: riskId, version, changes: { escalated: false, escalatedTo: null, escalatedBy: null, escalatedOn: null } },
    { action: "create", table: "risk-escalation", id: historyId, fields: historyFields(riskId, "clear") },
  ];
}
