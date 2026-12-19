// F-023 T064 (FR-010 to FR-014; contracts/risk-bff.openapi.yaml): escalating a risk, clearing its escalation, and the
// list of escalated risks. Nothing is sent to anyone here: the stored event is what F-032 delivers.
import type { ChangeSetWrite } from "../../../../connectors/record-store/port";
import { decideAction } from "../../../../packages/access-model";
import { withChangeLogged } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import { accessOfNamedUser } from "../register/owners";
import type { RegisterReader } from "../register/register-reads";
import { escalationNotificationWrites } from "../notifications/escalation-rows";
import { clearWrites, escalateWrites, eventIdOf, mayChangeEscalation, type EscalationLevel } from "../risks/escalation";
import { recipientsOf, type Recipients } from "../risks/escalation-recipients";
import { matchingRisks } from "../risks/risk-lists";
import { matrixInUse } from "../risks/risk-reference";
import { clearingOf, escalationOf } from "../risks/risk-write-input";
import { clock, problemOfWrite, refusedAndLogged } from "./register-write-doors";
import {
  checkedQuery, ok, problemOfRead, readerOf, refused, refusedFor, unavailable, type RiskDoorCall, type RiskDoorOutcome, type RiskDoorServices,
} from "./risk-door-call";
import { outsideLimits, riskPageReply } from "./risk-list-query";
import { changeStoredRisk, pageAfter, riskAfterChange, type StoredChange } from "./risk-write-call";
import { contactIdsOf, contactsKeyOf } from "./risk-settings-doors";

/** Only the owner, or a holder of the escalation approval, may change the flag. A refusal is logged by F-006. */
const ownerOrApprover = (call: RiskDoorCall) => async ({ reader, row, id }: StoredChange): Promise<RiskDoorOutcome | undefined> => {
  const user = await reader.user();
  const facts = factsOf("risk", row);
  if (mayChangeEscalation(user, facts)) return undefined;
  // The user may edit the risk (already decided), so what they lack is the approval.
  return refusedAndLogged(reader, call.route.operation, "approve", "risk", decideAction(user, "approve", facts), id);
};

/** One logged change set on the risk; undefined when it was made. */
async function writeEscalation(reader: RegisterReader, operation: string, id: string, writes: ChangeSetWrite[]): Promise<RiskDoorOutcome | undefined> {
  const written = await withChangeLogged(reader.request, {
    operation, action: "edit", storeTable: storeTableOf("risk"), id, call: () => reader.applyChangeSet(writes),
  });
  return written.status === "success" ? undefined : problemOfWrite(reader, written);
}

async function resultAfter(services: RiskDoorServices, call: RiskDoorCall, id: string, changed: boolean, told: Recipients): Promise<RiskDoorOutcome> {
  const after = await riskAfterChange(services, call, id);
  if ("refusal" in after) return after.refusal;
  const { recipients, notNotifiedCount, noContactsSet } = told;
  return ok({ changed, risk: after.view, notified: recipients.length, notNotifiedCount, noContactsSet });
}

/** Who this escalation tells: the level's contacts as set now, each judged on their own access to this risk. */
async function toldAbout(reader: RegisterReader, groupsOf: NonNullable<RiskDoorServices["groupsOfNamedUser"]>, level: EscalationLevel, stored: StoredChange): Promise<Recipients> {
  const contacts = contactIdsOf(await reader.settingText(contactsKeyOf(level)));
  const facts = factsOf("risk", stored.row);
  return recipientsOf(contacts, (id) => decideAction(accessOfNamedUser(groupsOf, reader.request.settings, id), "view", facts).allowed);
}

const NOBODY_NEW: Recipients = { recipients: [], notNotifiedCount: 0, noContactsSet: false };

/** PUT /api/v1/risks/{id}/escalation. The level the risk already has changes nothing. */
export async function escalateRiskDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  const input = escalationOf(call.body);
  if (!input.ok) return refused(input.field);
  const { groupsOfNamedUser } = services;
  if (groupsOfNamedUser === undefined) return unavailable;
  const { level } = input.value;
  return changeStoredRisk(services, call, "edit", async (stored) => {
    const { reader, row, id } = stored;
    if (row.state === "archived" || row.status === "closed") return refusedFor("closed_cannot_escalate");
    if (row.escalated === true && row.escalatedTo === level) return resultAfter(services, call, id, false, NOBODY_NEW);
    const told = await toldAbout(reader, groupsOfNamedUser, level, stored);
    const act = { by: (await reader.user()).hubUserId, on: clock(services).toISOString() };
    // F-032: one notification row for each recipient of the event, in the same change set as the flag, its history and the event.
    const notifications = await escalationNotificationWrites(reader, row, eventIdOf(row), told.recipients, act);
    return await writeEscalation(reader, call.route.operation, id, escalateWrites(row, level, act, told, notifications))
      ?? resultAfter(services, call, id, true, told);
  }, ownerOrApprover(call));
}

/** POST /api/v1/risks/{id}/escalation/clear. The note is kept in the history and never logged. */
export async function clearRiskEscalationDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  const input = clearingOf(call.body);
  // A missing or empty note is a rule of clearing, so it is answered once the user is known to be allowed to clear.
  if (!input.ok && input.field !== "note") return refused(input.field);
  return changeStoredRisk(services, call, "edit", async ({ reader, row, id }) => {
    if (row.escalated !== true) return refusedFor("not_escalated");
    if (!input.ok) return refusedFor("note_required");
    const act = { by: (await reader.user()).hubUserId, on: clock(services).toISOString() };
    return await writeEscalation(reader, call.route.operation, id, clearWrites(row, input.value.note, act))
      ?? pageAfter(services, call, id);
  }, ownerOrApprover(call));
}

/** GET /api/v1/risks/escalated: newest escalation first; a cleared or archived risk is not listed. */
export async function listEscalatedRisksDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, ["level", "pageSize", "cursor"]);
  if (refusal) return refusal;
  const outside = outsideLimits(values);
  if (outside) return outside;
  const reader = readerOf(services, call);
  if (!reader || !services.cursorKey) return unavailable;
  const matrix = await matrixInUse(reader);
  const filters = { status: "all" as const, escalated: true, level: values.level as EscalationLevel | undefined, includeArchived: false };
  const matched = await matchingRisks(reader, filters, matrix);
  if (!matched.ok) return problemOfRead(reader, matched.failure, "many");
  const request = { cursorKey: services.cursorKey, values, bound: { door: "risks-escalated", ...filters }, matrix };
  return riskPageReply(reader, request, matched.value);
}
