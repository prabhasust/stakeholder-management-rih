// F-024 T079 (FR-008, FS-ADM-01, FS-ADM-02; contracts/document-bff.openapi.yaml changeDocumentSetting): the hub
// administrator changes one document setting, with no code release.
//   PUT /api/v1/document-settings/{key}
// The steps, in the contract's order:
//   1 the key: one outside the three names is `setting_invalid` on `key`, before any row is read;
//   2 the body holds `value` and nothing else; Idempotency-Key and If-Match are sent;
//   3 the setting row, read as the user, and F-006 `create` (no row yet) or `edit` on it: configuration class, so the
//     hub administrator alone; anyone else is refused, the refusal logged, and nothing changes;
//   4 the value against the rules of data-model §6 (`setting_invalid` on `value`);
//   5 once per Idempotency-Key: If-Match must be the row's version, or `new` when there is no row (412 otherwise); then
//     the row is created or updated. The reply is the three settings as they are now.
// It follows F-023's risk settings door (risk-settings-doors.ts). The next upload or tag reads the settings afresh.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction } from "../../../../packages/access-model";
import { withChangeLogged } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import { isDocumentSettingKey, settingValueProblem, storedSettingValueOf, type DocumentSettingKey } from "../documents/document-settings";
import type { RegisterReader } from "../register/register-reads";
import {
  problemOfRead, refusedField, refusedFor, unavailable, type DocumentDoorCall, type DocumentDoorOutcome, type DocumentDoorServices,
} from "./document-door-call";
import { getDocumentSettingsDoor } from "./document-doors";
import type { RegisterDoorOutcome } from "./register-door-call";
import { keyOf, once, problem, problemOfWrite, readyReader, refusedAndLogged, versionOf } from "./register-write-doors";

/** The If-Match value for a setting that has no row yet (F-023's SettingIfMatch rule). */
const NO_ROW_YET = "new";
/** A key is echoed in the refusal words, so only its first characters. */
const MOST_KEY_CHARACTERS = 60;

/** The setting's row, once the signed-in user may change it; otherwise the logged refusal to send. */
async function settingRowToChange(
  reader: RegisterReader, operation: string, key: DocumentSettingKey,
): Promise<{ row: StoredRecord | undefined } | { refusal: DocumentDoorOutcome }> {
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return { refusal: problemOfWrite(reader, storeFailure) };
  const read = await reader.listAll("setting", { where: { key }, fields: ["key", "value"] });
  if (!read.ok) return { refusal: problemOfRead(reader, read.failure, "one") };
  const row = read.value.rows[0];
  const action = row === undefined ? "create" : "edit";
  const decision = decideAction(user, action, factsOf("setting", row ?? { key }));
  if (!decision.allowed) return { refusal: await refusedAndLogged(reader, operation, action, "setting", decision, row?.id) };
  return { row };
}

/** PUT /api/v1/document-settings/{key} */
export async function changeDocumentSettingDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  const key = call.route.key ?? "";
  if (!isDocumentSettingKey(key)) {
    return refusedFor("setting_invalid", { field: "key", settingDetail: `"${key.slice(0, MOST_KEY_CHARACTERS)}" is not a document setting` });
  }
  for (const parameter of call.query.keys()) return refusedField(parameter.slice(0, MOST_KEY_CHARACTERS));
  const body = call.body;
  if (typeof body !== "object" || body === null || Array.isArray(body) || !("value" in body)) return refusedField("value");
  const extraField = Object.keys(body).find((field) => field !== "value");
  if (extraField !== undefined) return refusedField(extraField.slice(0, MOST_KEY_CHARACTERS));
  const { value } = body as { value: unknown };

  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const version = versionOf(call);
  if (version === undefined) return refusedField("If-Match");
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;

  const setting = await settingRowToChange(reader, call.route.operation, key);
  if ("refusal" in setting) return setting.refusal;
  const { row } = setting;

  // F-008's retention list is needed only to check a mapping; without it a mapping cannot be checked (fail closed).
  let retentionLabelNames: readonly string[] = [];
  if (key === "documents.retentionMapping") {
    if (services.access.retentionLabelNames === undefined) return unavailable;
    retentionLabelNames = await services.access.retentionLabelNames();
  }
  const reason = settingValueProblem(key, value, storedSettingValueOf(row?.value), retentionLabelNames);
  if (reason !== undefined) return refusedFor("setting_invalid", { field: "value", settingDetail: reason });

  return once(services, { claims: call.claims, route: { operation: call.route.operation, id: key } }, idempotency.key, async () => {
    if (version !== (row === undefined ? NO_ROW_YET : String(row.version))) return problem("conflict");
    const fields = { value: JSON.stringify(value) };
    const written = await withChangeLogged(reader.request, {
      operation: call.route.operation, action: row === undefined ? "create" : "edit", storeTable: storeTableOf("setting"), id: row?.id,
      call: async () => (row === undefined
        ? reader.request.store.createRecord("setting", { key, ...fields })
        : reader.request.store.updateRecord("setting", row.id, version, fields)),
    });
    if (written.status !== "success") return problemOfWrite(reader, written);
    return settingsNow(services, call);
  });
}

/** The reply: the three settings as they are now, read through the settings door. That door never sends a file. */
async function settingsNow(services: DocumentDoorServices, call: DocumentDoorCall): Promise<RegisterDoorOutcome> {
  const reply = await getDocumentSettingsDoor(services, { ...call, route: { operation: "getDocumentSettings" }, body: undefined });
  return reply.kind === "file" ? problem("unavailable") : reply;
}
