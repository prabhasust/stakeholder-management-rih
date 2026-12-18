// F-034 T028 (FR-009 to FR-013, FR-024; contracts/admin-bff.openapi.yaml; data-model sections 3, 4 and 7): the three settings doors.
//   GET /api/v1/admin/settings        listAdminSettings   the hub administrator: every non-access setting with its definition
//   PUT /api/v1/admin/settings/{key}  changeAdminSetting  the hub administrator: one setting, checked against its definition
//   GET /api/v1/settings/{key}        readSetting         any hub role: one setting's value, the next read after a change
// Each is decided by F-006 as the signed-in user on the `configuration` class, so no role is named here. The seven access
// settings are refused for every caller, the administrator included, and logged (FR-013). A change is logged with the old and
// new stored text before the store call (CR-05). A row that cannot be read is shown as such and reported once, with its key and
// reason only (spec edge case). Nothing caches a setting, so a change is used from the next read.
import { decideAction, refusal, ACCESS_SETTING_KEYS } from "../../../../packages/access-model";
import { checkedSettingValue, definitionOf, holdsItemOutsideAllowed, type SettingDefinition } from "../../../../packages/settings-catalogue";
import { factsOf } from "../access/record-facts";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import { checkedQuery, problemOfRead } from "../api/risk-door-call";
import { changeSetting } from "../api/setting-change";
import { problem, refused, refusedAndLogged, unavailable } from "../api/register-write-doors";
import type { AdminDoor, AdminDoorCall, AdminDoorOutcome, AdminDoorServices } from "./admin-door-call";
import { logSourceNotApproved } from "./source-refusal";
import { settingUnreadableLine, settingViewOf, settingViewsOf, type StoredSettingRow, type UnreadableSetting } from "./settings-view";

const SETTING_KEY = /^[a-z][a-zA-Z0-9.]{0,99}$/;
const MAX_SETTING_ROWS = 200;

const isAccessKey = (key: string): boolean => (ACCESS_SETTING_KEYS as readonly string[]).includes(key);
const readerOf = (services: AdminDoorServices, call: AdminDoorCall): RegisterReader | undefined =>
  createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);

/** The one diagnostic line per setting that cannot be read, on the sink the server gave (or standard output). */
function reportUnreadable(services: AdminDoorServices, call: AdminDoorCall, unreadable: readonly UnreadableSetting[]): void {
  const write = services.writeDiagnosticLine ?? ((line: string) => { process.stdout.write(`${line}\n`); });
  for (const entry of unreadable) write(settingUnreadableLine(entry, call.requestId));
}

const rowOf = (record: { key?: unknown; value?: unknown; version: unknown }): StoredSettingRow => ({
  key: String(record.key), value: typeof record.value === "string" ? record.value : "", version: String(record.version),
});

/** An access setting named on an admin door: refused and logged for every caller (FR-013), whatever else the request holds. */
async function refusedAccessKey(services: AdminDoorServices, call: AdminDoorCall, action: "view" | "edit"): Promise<AdminDoorOutcome> {
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  await reader.user();
  const operation = call.route.operation;
  // `view` has no logged refusal of its own for a setting; the log records it as the read it was.
  return refusedAndLogged(reader, operation, action === "view" ? "edit" : action, "setting", refusal("action_not_allowed"));
}

/** GET /api/v1/admin/settings */
export const listAdminSettingsDoor: AdminDoor = async (services, call) => {
  const { refusal: queryRefusal } = checkedQuery(call.query, []);
  if (queryRefusal) return queryRefusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfRead(reader, storeFailure, "many");
  const decision = decideAction(user, "edit", factsOf("setting", {}));
  if (!decision.allowed) return refusedAndLogged(reader, "listAdminSettings", "edit", "setting", decision);
  const read = await reader.listAll("setting", { fields: ["key", "value"] });
  if (!read.ok) return problemOfRead(reader, read.failure, "many");
  const { views, unreadable } = settingViewsOf(read.value.rows.map(rowOf));
  reportUnreadable(services, call, unreadable);
  return { kind: "ok", body: { settings: views.slice(0, MAX_SETTING_ROWS) } };
};

/** GET /api/v1/settings/{key} */
export const readSettingDoor: AdminDoor = async (services, call) => {
  const { refusal: queryRefusal } = checkedQuery(call.query, []);
  if (queryRefusal) return queryRefusal;
  const key = call.route.key ?? "";
  if (!SETTING_KEY.test(key)) return refused("key");
  if (isAccessKey(key)) return refusedAccessKey(services, call, "view");
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfRead(reader, storeFailure, "one");
  const decision = decideAction(user, "view", factsOf("setting", { key }));
  if (!decision.allowed) return refusedAndLogged(reader, "readSetting", "edit", "setting", decision);
  const definition = definitionOf(key);
  if (definition === undefined) return problem("not_found");
  const read = await reader.listAll("setting", { where: { key }, fields: ["key", "value"] });
  if (!read.ok) return problemOfRead(reader, read.failure, "one");
  const record = read.value.rows.find((candidate) => candidate.key === key);
  if (record === undefined) return problem("not_found");
  const { view, unreadable } = settingViewOf(definition, rowOf(record));
  if (unreadable) reportUnreadable(services, call, [unreadable]);
  return { kind: "ok", body: { key, kind: definition.kind, state: view.state, ...(view.state === "readable" ? { value: view.value, version: view.version } : {}) } };
};

/** The body of a change: `{value}` and nothing else. The first property outside the contract names itself. */
function valueOfBody(body: unknown): { value: unknown } | { field: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { field: "body" };
  for (const field of Object.keys(body)) if (field !== "value") return { field: field.slice(0, 60) };
  return "value" in body ? { value: (body as { value: unknown }).value } : { field: "value" };
}

/** The setting as the list shows it now: read again after the write. */
async function settingAfter(reader: RegisterReader, definition: SettingDefinition): Promise<AdminDoorOutcome> {
  const read = await reader.listAll("setting", { where: { key: definition.key }, fields: ["key", "value"] });
  const record = read.ok ? read.value.rows.find((candidate) => candidate.key === definition.key) : undefined;
  // Written, but not read back: "could not confirm", as the other changing doors say.
  if (record === undefined) return problem("outcome_unknown");
  return { kind: "ok", body: settingViewOf(definition, rowOf(record)).view };
}

/** PUT /api/v1/admin/settings/{key} */
export const changeAdminSettingDoor: AdminDoor = async (services, call) => {
  const { refusal: queryRefusal } = checkedQuery(call.query, []);
  if (queryRefusal) return queryRefusal;
  const key = call.route.key ?? "";
  if (!SETTING_KEY.test(key)) return refused("key");
  if (isAccessKey(key)) return refusedAccessKey(services, call, "edit");
  const sent = valueOfBody(call.body);
  if ("field" in sent) return refused(sent.field);
  const definition = definitionOf(key);
  let reader: RegisterReader | undefined;
  const change = {
    key,
    fields: {} as Record<string, string>,
    newValue: undefined as string | undefined,
    // Run once the caller is allowed to change this setting: a stranger learns nothing of the catalogue (404) or the limits (400).
    async check(readerOfCall: RegisterReader, row: { id: string; value?: unknown } | undefined): Promise<AdminDoorOutcome | undefined> {
      reader = readerOfCall;
      if (definition === undefined) return problem("not_found");
      if (definition.change === "read-only") return refusedAndLogged(readerOfCall, "changeAdminSetting", "edit", "setting", refusal("action_not_allowed"), row?.id);
      // A source that is not on the allowed list is refused and logged (CR-F045-05); any other bad value is only refused, as before.
      if (holdsItemOutsideAllowed(definition, sent.value)) {
        if (!(await logSourceNotApproved(readerOfCall.request, key, row?.id))) return problem("log_unavailable");
        return refused("value");
      }
      const checked = checkedSettingValue(definition, sent.value, typeof row?.value === "string" ? row.value : undefined);
      if (!checked.ok) return refused("value");
      change.fields = { value: checked.text };
      change.newValue = checked.text;
      return undefined;
    },
    reply: async () => (reader !== undefined && definition !== undefined ? settingAfter(reader, definition) : problem("outcome_unknown")),
  };
  return changeSetting(services, { claims: call.claims, requestId: call.requestId, headers: call.headers, route: { operation: "changeAdminSetting", id: key } }, change);
};
