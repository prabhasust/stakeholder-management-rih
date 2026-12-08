// F-023 T038 (FR-004, FR-023, FS-ADM-01): the risk matrix and the two escalation contact lists, which are settings
// rows. F-006 gives `edit` on a setting to the hub administrator alone, so that decision guards both changes and the
// reading of a contact list. If-Match is the row's version, or `new` when there is no row yet.
import type { RecordFields, StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction } from "../../../../packages/access-model";
import type { EscalationLevel } from "../../../../packages/canonical-model/types";
import { withChangeLogged } from "../access/access-logging-steps";
import { roleStep } from "../access/access-request";
import { factsOf, storeTableOf } from "../access/record-facts";
import { accessOfNamedUser } from "../register/owners";
import { hubUserNamesOf, UNNAMED_HUB_USER } from "../register/register-facts";
import type { RegisterReader } from "../register/register-reads";
import { checkedMatrix, MATRIX_SETTING_KEY } from "../risks/rating-bands";
import { contactListOf } from "../risks/risk-write-input";
import { keyOf, once, problem, problemOfWrite, readyReader, refusedAndLogged, versionOf } from "./register-write-doors";
import { getRiskSettingsDoor } from "./risk-doors";
import {
  ok, problemOfRead, refused, refusedFor, unavailable, type RiskDoorCall, type RiskDoorOutcome, type RiskDoorServices,
} from "./risk-door-call";

const NO_ROW_YET = "new";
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

/**
 * The setting row, once the signed-in user is allowed to change it; a refusal is logged by F-006.
 * `reading` says nothing will be written, so a store that does not answer is "unavailable", not "could not confirm".
 */
async function ownSettingRow(
  reader: RegisterReader, operation: string, key: string, reading = false,
): Promise<{ row: StoredRecord | undefined } | { refusal: RiskDoorOutcome }> {
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return { refusal: reading ? problemOfRead(reader, storeFailure, "one") : problemOfWrite(reader, storeFailure) };
  const read = await reader.listAll("setting", { where: { key }, fields: ["key", "value"] });
  if (!read.ok) return { refusal: problemOfRead(reader, read.failure, "one") };
  const row = read.value.rows[0];
  const action = row === undefined ? "create" : "edit";
  const decision = decideAction(user, action, factsOf("setting", row ?? { key }));
  if (!decision.allowed) return { refusal: await refusedAndLogged(reader, operation, action, "setting", decision, row?.id) };
  return { row };
}

interface SettingChange {
  key: string;
  fields: RecordFields;
  /** A rule of this setting that needs the request's access settings, asked once the change is allowed. */
  check?: (reader: RegisterReader) => RiskDoorOutcome | undefined;
  reply: () => Promise<RiskDoorOutcome>;
}

/** One settings change: the checks of a write door, then the row created or updated on the version sent. */
async function changeSetting(services: RiskDoorServices, call: RiskDoorCall, { key, fields, check, reply }: SettingChange): Promise<RiskDoorOutcome> {
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const setting = await ownSettingRow(reader, call.route.operation, key);
  if ("refusal" in setting) return setting.refusal;
  const { row } = setting;
  const broken = check?.(reader);
  if (broken) return broken;
  return once(services, { claims: call.claims, route: { operation: call.route.operation, id: key } }, idempotency.key, async () => {
    if (version !== (row === undefined ? NO_ROW_YET : String(row.version))) return problem("conflict");
    const written = await withChangeLogged(reader.request, {
      operation: call.route.operation, action: row === undefined ? "create" : "edit", storeTable: storeTableOf("setting"), id: row?.id,
      call: async () => (row === undefined
        ? reader.request.store.createRecord("setting", { key, ...fields })
        : reader.request.store.updateRecord("setting", row.id, version, fields)),
    });
    return written.status === "success" ? reply() : problemOfWrite(reader, written);
  });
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
