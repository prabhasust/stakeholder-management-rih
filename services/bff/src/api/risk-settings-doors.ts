// F-023 T038 (FR-004, FR-023, FS-ADM-01): the risk matrix and the two escalation contact lists, which are settings
// rows. F-006 gives `edit` on a setting to the hub administrator alone, so that decision guards both changes and the
// reading of a contact list. If-Match is the row's version, or `new` when there is no row yet.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { EscalationLevel } from "../../../../packages/canonical-model/types";
import { roleStep } from "../access/access-request";
import { accessOfNamedUser } from "../register/owners";
import { hubUserNamesOf, UNNAMED_HUB_USER } from "../register/register-facts";
import type { RegisterReader } from "../register/register-reads";
import { checkedMatrix, MATRIX_SETTING_KEY } from "../risks/rating-bands";
import { contactListOf } from "../risks/risk-write-input";
import { readyReader } from "./register-write-doors";
import { getRiskSettingsDoor } from "./risk-doors";
import {
  ok, problemOfRead, refused, refusedFor, unavailable, type RiskDoorCall, type RiskDoorOutcome, type RiskDoorServices,
} from "./risk-door-call";
// CR-F025-07: the change itself is shared with F-025's settings doors; this file keeps only what is F-023's own.
import { changeSetting, ownSettingRow } from "./setting-change";

export const contactsKeyOf = (level: string) => `risks.escalationContacts.${level}`;
const isLevel = (level: string | undefined): level is EscalationLevel => level === "elt" || level === "board";

/** The contact ids a stored setting value holds. A value that cannot be read, or is not there, names no one. */
export function contactIdsOf(stored: unknown): string[] {
  try {
    const value = JSON.parse(String(stored ?? "")) as { contacts?: unknown };
    return Array.isArray(value.contacts) ? value.contacts.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/** PUT /api/v1/risks/settings/matrix: no risk record is written, so no rating changes. */
export async function changeRiskMatrixDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const checked = checkedMatrix(call.body);
  if (!checked.ok) return refusedFor("matrix_invalid", checked.field);
  return changeSetting(services, call, {
    key: MATRIX_SETTING_KEY,
    fields: { value: JSON.stringify(checked.matrix) },
    reply: () => getRiskSettingsDoor(services, { ...call, route: { operation: call.route.operation }, body: undefined }),
  });
}

/**
 * The list as the screen shows it. The hub administrator holds no right on business records, so the internal person
 * records that carry names are read only for a user who may also view them; otherwise each contact is "Hub user".
 */
async function contactsView(reader: RegisterReader, level: string, row: StoredRecord | undefined): Promise<RiskDoorOutcome> {
  const ids = contactIdsOf(row?.value);
  let userRef = (id: string) => ({ id, displayName: UNNAMED_HUB_USER });
  if (roleStep(await reader.user(), "view", "business") === undefined) {
    const names = await hubUserNamesOf(reader, ids);
    if (!names.ok) return problemOfRead(reader, names.failure, "one");
    userRef = names.value;
  }
  return ok({ level, contacts: ids.map(userRef), version: row === undefined ? null : String(row.version) });
}

/** GET /api/v1/risks/settings/escalation-contacts/{level} */
export async function getEscalationContactsDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  const { level } = call.route;
  if (!isLevel(level)) return refused("level");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const setting = await ownSettingRow(reader, call.route.operation, contactsKeyOf(level), true);
  return "refusal" in setting ? setting.refusal : contactsView(reader, level, setting.row);
}

/** PUT /api/v1/risks/settings/escalation-contacts/{level}: each contact must be a hub user; it grants them nothing. */
export async function changeEscalationContactsDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  const { level } = call.route;
  if (!isLevel(level)) return refused("level");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const input = contactListOf(call.body);
  if (!input.ok) return refused(input.field);
  const { groupsOfNamedUser } = services;
  if (groupsOfNamedUser === undefined) return unavailable;
  return changeSetting(services, call, {
    key: contactsKeyOf(level),
    fields: { value: JSON.stringify({ contacts: input.value.contacts }) },
    // A hub user holds at least one hub role, judged on their own groups.
    check: (reader) => (input.value.contacts.every((id) => accessOfNamedUser(groupsOfNamedUser, reader.request.settings, id).roles.length > 0)
      ? undefined
      : refusedFor("contact_not_hub_user")),
    reply: () => getEscalationContactsDoor(services, { ...call, body: undefined }),
  });
}
