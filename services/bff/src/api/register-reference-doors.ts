// F-014 T035 (FR-026, FR-007, BRU-09, NFR-CAP-03, FS-REG-08) and F-034 T020 (CR-06; FR-001 to FR-008; contracts/register-bff.openapi.yaml):
// the reference-value doors that change a list, for the hub administrator.
//   POST  /api/v1/register/reference-values/{list}        addReferenceValue
//   PATCH /api/v1/register/reference-values/{list}/{id}   changeReferenceValue
// (reorderReferenceValues is in register-reference-order-door.ts.)
//
// Each does the same steps as the other changing doors (register-write-doors.ts), in this order:
//   1 checks the list in the path and the headers (Idempotency-Key; If-Match on a change), before the store is asked anything;
//   2 decides with F-006 as the signed-in user: `create` on a new value, `edit` on the stored one. Both are on the
//     `configuration` class, which only the hub administrator holds; no role is named here. Anyone else is 403, logged;
//   3 gives the kept reply of an earlier send with the same key;
//   4 reads the list's rows and checks the body against them (reference-value-rules.ts: name, parent, last active value...);
//   5 logs and writes through F-006 (`withChangeLogged`): one create or one update, one log entry that holds the changed
//     fields before and after (CR-05), and one `admin.action` event (CR-02);
//   6 answers the value as the list now shows it (contract ReferenceValue).
// A new value is usable at once: the list door reads the table on every call, so nothing is released or cached.
// A value is retired by `active: false` and brought back by `active: true` (FR-006); no door deletes one. The records that
// hold a retired value keep it (the pages mark it retired); a create or change that names it is refused by the doors of
// those records (`retired_value`), not here.
import { randomUUID } from "node:crypto";
import { decideAction } from "../../../../packages/access-model";
import type { RecordFields } from "../../../../connectors/record-store/port";
import type { TableName } from "../../../../packages/canonical-model/types";
import { withChangeLogged } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import { addWriting, changeWriting, isRefused } from "../register/reference-value-rules";
import {
  fieldsOfList, isReferenceList, ORGANISATION_STATUS_PARENT, ORGANISATION_TYPE_PARENT, rowsOfList, tableOfList, valueOfRow, type ReferenceList, type ReferenceRow, type ReferenceValue,
} from "../register/reference-values";
import type { RegisterReader } from "../register/register-reads";
import { mirrorTypeToSetting } from "../register/interaction-type-setting";
import { referenceRowOf } from "../register/stakeholder-cards";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import {
  decideOnStored, keyOf, once, problem, problemOfWrite, readyReader, refused, refusedAndLogged, unavailable, versionOf,
} from "./register-write-doors";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The list in the path, or the 400 naming it. */
export function listOf(call: RegisterDoorCall): { list: ReferenceList } | { refusal: RegisterDoorOutcome } {
  const list = call.route.list;
  return list !== undefined && isReferenceList(list) ? { list } : { refusal: refused("list") };
}

/** Every row of the list's table, and the rows that belong to the list (a category table holds four lists). */
export async function rowsOfListRead(reader: RegisterReader, list: ReferenceList): Promise<{ all: ReferenceRow[]; rows: ReferenceRow[] } | { refusal: RegisterDoorOutcome }> {
  const read = await reader.listAll(tableOfList(list), { fields: fieldsOfList(list) });
  if (!read.ok) return { refusal: problemOfWrite(reader, read.failure) };
  const all = read.value.rows.map(referenceRowOf);
  return { all, rows: rowsOfList(list, all) };
}

/** The id of the parent category of an organisation list, found by name among the top-level categories. */
function parentCategoryOf(all: readonly ReferenceRow[], list: ReferenceList): { parent?: string } | { refusal: RegisterDoorOutcome } {
  if (list !== "organisation-type" && list !== "organisation-status") return {};
  const wanted = list === "organisation-type" ? ORGANISATION_TYPE_PARENT : ORGANISATION_STATUS_PARENT;
  const parent = all.find((row) => row.parent === null && row.name === wanted)?.id;
  // No parent category means the list cannot take a value: told as unavailable, never as a refusal of the user.
  return parent === undefined ? { refusal: unavailable } : { parent };
}

/** The value as the list shows it now: read again after the write, by id. */
export async function valueAfter(reader: RegisterReader, list: ReferenceList, table: TableName, id: string): Promise<RegisterDoorOutcome> {
  const read = await reader.readOne(table, id, fieldsOfList(list));
  // Made, but not read back: "could not confirm", as the stakeholder doors say.
  if (!read.ok || read.value === undefined) return problem("outcome_unknown");
  return { kind: "ok", body: valueOfRow(list, referenceRowOf(read.value)) };
}

/** The values of changed columns as the log keeps them: JSON of the changed fields only (data-model §8). */
export const logTextOf = (fields: RecordFields): string => JSON.stringify(fields);

/** POST /reference-values/{list}: a new value, usable at once. */
export async function addReferenceValueDoor(services: RegisterDoorServices, call: RegisterDoorCall): Promise<RegisterDoorOutcome> {
  const checked = listOf(call);
  if ("refusal" in checked) return checked.refusal;
  const { list } = checked;
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const table = tableOfList(list);
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  const decision = decideAction(user, "create", factsOf(table, {}));
  if (!decision.allowed) return refusedAndLogged(reader, "addReferenceValue", "create", table, decision);
  return once(services, call, key.key, async () => {
    const read = await rowsOfListRead(reader, list);
    if ("refusal" in read) return read.refusal;
    const codesTaken = new Set(read.rows.flatMap((row) => (row.code === undefined ? [] : [row.code])));
    const writing = addWriting(list, call.body, read.rows, codesTaken);
    if (isRefused(writing)) return refused(writing.field);
    const parent = parentCategoryOf(read.all, list);
    if ("refusal" in parent) return parent.refusal;
    const fields: RecordFields = { ...writing.fields, ...(parent.parent === undefined ? {} : { parent: parent.parent }) };
    // The door chooses the id first, so the one log entry names the new record (data-model section 8).
    const id = randomUUID();
    const written = await withChangeLogged(reader.request, {
      operation: "addReferenceValue", action: "create", storeTable: storeTableOf(table), id,
      call: () => reader.request.store.createRecord(table, fields, id), newValue: logTextOf(fields),
    });
    if (written.status !== "success") return problemOfWrite(reader, written);
    const after = await valueAfter(reader, list, table, id);
    if (after.kind !== "ok") return after;
    const mirrored = await mirroredToSetting(reader, list, after.body as ReferenceValue);
    return mirrored ?? { kind: "ok", body: after.body, status: 201 };
  });
}

/** PATCH /reference-values/{list}/{id}: rename, retire or reinstate, or change another field the list has, on the version sent (If-Match). */
export async function changeReferenceValueDoor(services: RegisterDoorServices, call: RegisterDoorCall): Promise<RegisterDoorOutcome> {
  const checked = listOf(call);
  if ("refusal" in checked) return checked.refusal;
  const { list } = checked;
  const id = call.route.id;
  if (id === undefined || !UUID.test(id)) return refused("id");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const table = tableOfList(list);
  const decided = await decideOnStored(reader, "changeReferenceValue", "edit", table, id, fieldsOfList(list));
  if ("refusal" in decided) return decided.refusal;
  return once(services, call, key.key, async () => {
    const read = await rowsOfListRead(reader, list);
    if ("refusal" in read) return read.refusal;
    // A value of another list is the same 404 as a missing one: a table can hold several lists.
    const row = read.rows.find((candidate) => candidate.id === id);
    if (row === undefined) return problem("not_found");
    const writing = changeWriting(list, call.body, row, read.rows);
    if (isRefused(writing)) return refused(writing.field);
    const written = await withChangeLogged(reader.request, {
      operation: "changeReferenceValue", action: "edit", storeTable: storeTableOf(table), id,
      call: () => reader.request.store.updateRecord(table, id, version, writing.fields),
      oldValue: logTextOf(writing.before ?? {}), newValue: logTextOf(writing.fields),
    });
    if (written.status !== "success") return problemOfWrite(reader, written);
    const after = await valueAfter(reader, list, table, id);
    if (after.kind !== "ok") return after;
    return (await mirroredToSetting(reader, list, after.body as ReferenceValue)) ?? after;
  });
}

/**
 * An interaction type is also kept in F-016's setting `interaction.types` (FR-026: the rows are the truth, the setting
 * follows). Undefined when it is in step; otherwise the problem to answer, as the write was made but the setting was not.
 */
async function mirroredToSetting(reader: RegisterReader, list: ReferenceList, value: ReferenceValue): Promise<RegisterDoorOutcome | undefined> {
  if (list !== "interaction-type") return undefined;
  const failure = await mirrorTypeToSetting(reader, value);
  return failure === undefined ? undefined : problemOfWrite(reader, failure);
}
