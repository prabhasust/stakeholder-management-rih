// A settings change, shared by every feature whose door changes one `srih_setting` row (F-023's risk matrix and contact
// lists; F-025's priority weights, attention statuses and stale days: CR-F025-07, a move with no change of behaviour).
// F-006 gives `edit` on a setting to the hub administrator alone, so that decision guards the change and the reading of
// the row. If-Match is the row's version, or `new` when there is no row yet. Kept replies, the change log and the
// problem replies are the register's, so every settings door answers alike.
import type { RecordFields, StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction } from "../../../../packages/access-model";
import { withChangeLogged } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import type { RegisterReader } from "../register/register-reads";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { keyOf, once, problem, problemOfWrite, readyReader, refusedAndLogged, versionOf } from "./register-write-doors";
import { problemOfRead, refused, unavailable } from "./risk-door-call";

/** The If-Match value of the first write, when the environment has no row for the setting yet. */
export const SETTING_NO_ROW_YET = "new";

/** Whether the version a caller sent is out of date: the row's own version, or `new` when there is no row, is current. */
export function isStaleSettingVersion(sent: string, row: StoredRecord | undefined): boolean {
  return sent !== (row === undefined ? SETTING_NO_ROW_YET : String(row.version));
}

/** What a settings door gives `changeSetting`: the setting's key, its new fields and how to answer once it is saved. */
export interface SettingChange {
  key: string;
  fields: RecordFields;
  /** A rule of this setting that needs the request's access settings, asked once the change is allowed. */
  check?: (reader: RegisterReader) => RegisterDoorOutcome | undefined;
  reply: () => Promise<RegisterDoorOutcome>;
}

/** What a settings door is given: the caller, the request and the headers, and the route of the operation. */
export type SettingChangeCall = Pick<RegisterDoorCall, "claims" | "requestId" | "headers"> & { route: { operation: string; id?: string } };

/**
 * The setting row, once the signed-in user is allowed to change it; a refusal is logged by F-006.
 * `reading` says nothing will be written, so a store that does not answer is "unavailable", not "could not confirm".
 */
export async function ownSettingRow(
  reader: RegisterReader, operation: string, key: string, reading = false,
): Promise<{ row: StoredRecord | undefined } | { refusal: RegisterDoorOutcome }> {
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

/** One settings change: the checks of a write door, then the row created or updated on the version sent. */
export async function changeSetting(services: RegisterDoorServices, call: SettingChangeCall, { key, fields, check, reply }: SettingChange): Promise<RegisterDoorOutcome> {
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
    if (isStaleSettingVersion(version, row)) return problem("conflict");
    const written = await withChangeLogged(reader.request, {
      operation: call.route.operation, action: row === undefined ? "create" : "edit", storeTable: storeTableOf("setting"), id: row?.id,
      call: async () => (row === undefined
        ? reader.request.store.createRecord("setting", { key, ...fields })
        : reader.request.store.updateRecord("setting", row.id, version, fields)),
    });
    return written.status === "success" ? reply() : problemOfWrite(reader, written);
  });
}
