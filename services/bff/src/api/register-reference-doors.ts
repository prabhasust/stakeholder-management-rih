// F-014 T035 (FR-026, FR-007, BRU-09, NFR-CAP-03, FS-REG-08; contracts/register-bff.openapi.yaml): the two reference-value
// doors, for the hub administrator.
//   POST  /api/v1/register/reference-values/{list}        addReferenceValue
//   PATCH /api/v1/register/reference-values/{list}/{id}   changeReferenceValue
//
// Each does the same steps as the other changing doors (register-write-doors.ts), in this order:
//   1 checks the list in the path, the headers (Idempotency-Key; If-Match on a change) and the body against the contract,
//     before the store is asked anything;
//   2 decides with F-006 as the signed-in user: `create` on a new value, `edit` on the stored one. Both are on the
//     `configuration` class, which only the hub administrator holds; no role is named here. Anyone else is 403, logged;
//   3 gives the kept reply of an earlier send with the same key;
//   4 logs and writes through F-006 (`withChangeLogged`): one create or one update with the version sent;
//   5 answers the value as the list now shows it (contract ReferenceValue).
// A new value is usable at once: the list door reads the table on every call, so nothing is released or cached.
// A value is retired by `active: false`, once and for good; the door does not bring one back (no source asks for it), and
// the records that hold it keep it (the pages mark it retired). A create or change that names a retired value is refused
// by the stakeholder doors (`retired_value`), not here.
import { decideAction } from "../../../../packages/access-model";
import type { RecordFields } from "../../../../connectors/record-store/port";
import type { TableName } from "../../../../packages/canonical-model/types";
import { withChangeLogged } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import {
  isReferenceList, ORGANISATION_STATUS_PARENT, ORGANISATION_TYPE_PARENT, rowsOfList, tableOfList, valuesOfList, type ReferenceList, type ReferenceValue,
} from "../register/reference-values";
import { referenceRowOf } from "../register/stakeholder-cards";
import type { RegisterReader } from "../register/register-reads";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import {
  decideOnStored, keyOf, once, problem, problemOfWrite, readyReader, refused, refusedAndLogged, unavailable, versionOf,
} from "./register-write-doors";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_NAME = 200;

/** The columns a reference row is read with: only the category table has a parent. */
const fieldsOf = (table: TableName): string[] => (table === "category" ? ["name", "parent", "active"] : table === "role" ? ["name", "side", "active"] : ["name", "active"]);

/** The list in the path, or the 400 naming it. */
function listOf(call: RegisterDoorCall): { list: ReferenceList } | { refusal: RegisterDoorOutcome } {
  const list = call.route.list;
  return list !== undefined && isReferenceList(list) ? { list } : { refusal: refused("list") };
}

/** A name: text of 1 to 200 characters, not only spaces. */
const nameOk = (value: unknown): value is string => typeof value === "string" && value.trim().length >= 1 && value.length <= MAX_NAME;

/** The body of an add (contract ReferenceValueCreate): a name, and for a role a side. The first field at fault is named. */
function createBodyOf(body: unknown, list: ReferenceList): { name: string; side?: "stakeholder" | "client" } | { field: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { field: "body" };
  const sent = body as Record<string, unknown>;
  for (const field of Object.keys(sent)) if (field !== "name" && field !== "side") return { field: field.slice(0, 60) };
  if (!nameOk(sent.name)) return { field: "name" };
  if (sent.side === undefined) return { name: sent.name.trim() };
  if (list !== "role" || (sent.side !== "stakeholder" && sent.side !== "client")) return { field: "side" };
  return { name: sent.name.trim(), side: sent.side };
}

/** The body of a change (contract ReferenceValueChange): a new name and/or `active: false`, at least one. */
function changeBodyOf(body: unknown): { name?: string; active?: false } | { field: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { field: "body" };
  const sent = body as Record<string, unknown>;
  for (const field of Object.keys(sent)) if (field !== "name" && field !== "active") return { field: field.slice(0, 60) };
  if (sent.name === undefined && sent.active === undefined) return { field: "name" };
  if (sent.name !== undefined && !nameOk(sent.name)) return { field: "name" };
  // Retire only: `true` would bring a value back, which no door does.
  if (sent.active !== undefined && sent.active !== false) return { field: "active" };
  return { ...(sent.name === undefined ? {} : { name: (sent.name as string).trim() }), ...(sent.active === false ? { active: false as const } : {}) };
}

/** The id of the parent category of an organisation list, found by name among the top-level categories. */
async function parentCategoryOf(reader: RegisterReader, list: ReferenceList): Promise<{ parent?: string } | { refusal: RegisterDoorOutcome }> {
  if (list !== "organisation-type" && list !== "organisation-status") return {};
  const categories = await reader.listAll("category", { fields: ["name", "parent", "active"] });
  if (!categories.ok) return { refusal: problemOfWrite(reader, categories.failure) };
  const wanted = list === "organisation-type" ? ORGANISATION_TYPE_PARENT : ORGANISATION_STATUS_PARENT;
  const parent = categories.value.rows.map(referenceRowOf).find((row) => row.parent === null && row.name === wanted)?.id;
  // No parent category means the list cannot take a value: told as unavailable, never as a refusal of the user.
  return parent === undefined ? { refusal: unavailable } : { parent };
}

/** The value as the list shows it now: read again after the write, by id. */
async function valueAfter(reader: RegisterReader, list: ReferenceList, table: TableName, id: string): Promise<RegisterDoorOutcome> {
  const read = await reader.readOne(table, id, fieldsOf(table));
  // Made, but not read back: "could not confirm", as the stakeholder doors say.
  if (!read.ok || read.value === undefined) return problem("outcome_unknown");
  const value = valuesOfList(list, [referenceRowOf(read.value)], true)[0] ?? valuesOfRow(list, read.value);
  return { kind: "ok", body: value };
}

/** A row that `valuesOfList` leaves out (a category list needs its siblings to be told apart) shown as a value of the list. */
function valuesOfRow(list: ReferenceList, row: RecordFields): ReferenceValue {
  const referenced = referenceRowOf(row as never);
  return { id: referenced.id, list, name: referenced.name ?? "", active: referenced.active, version: referenced.version };
}

/** POST /reference-values/{list}: a new value, usable at once. */
export async function addReferenceValueDoor(services: RegisterDoorServices, call: RegisterDoorCall): Promise<RegisterDoorOutcome> {
  const checked = listOf(call);
  if ("refusal" in checked) return checked.refusal;
  const { list } = checked;
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const input = createBodyOf(call.body, list);
  if ("field" in input) return refused(input.field);
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const table = tableOfList(list);
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  const decision = decideAction(user, "create", factsOf(table, {}));
  if (!decision.allowed) return refusedAndLogged(reader, "addReferenceValue", "create", table, decision);
  return once(services, call, key.key, async () => {
    const parent = await parentCategoryOf(reader, list);
    if ("refusal" in parent) return parent.refusal;
    const fields: RecordFields = {
      name: input.name, active: true,
      ...(table === "role" ? { side: input.side ?? "stakeholder" } : {}),
      ...(parent.parent === undefined ? {} : { parent: parent.parent }),
    };
    const written = await withChangeLogged(reader.request, {
      operation: "addReferenceValue", action: "create", storeTable: storeTableOf(table), id: undefined,
      call: () => reader.request.store.createRecord(table, fields), newIdOf: (result) => result.id,
    });
    if (written.status !== "success") return problemOfWrite(reader, written);
    const read = await valueAfter(reader, list, table, written.value.id);
    return read.kind === "ok" ? { kind: "ok", body: read.body, status: 201 } : read;
  });
}

/** PATCH /reference-values/{list}/{id}: rename, or retire (`active: false`), on the version sent (If-Match). */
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
  const input = changeBodyOf(call.body);
  if ("field" in input) return refused(input.field);
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const table = tableOfList(list);
  const decided = await decideOnStored(reader, "changeReferenceValue", "edit", table, id, fieldsOf(table));
  if ("refusal" in decided) return decided.refusal;
  // A value of another list is the same 404 as a missing one: the category table holds four of the lists.
  if (table === "category") {
    const categories = await reader.listAll("category", { fields: ["name", "parent", "active"] });
    if (!categories.ok) return problemOfWrite(reader, categories.failure);
    if (!rowsOfList(list, categories.value.rows.map(referenceRowOf)).some((row) => row.id === id)) return problem("not_found");
  }
  return once(services, call, key.key, async () => {
    const written = await withChangeLogged(reader.request, {
      operation: "changeReferenceValue", action: "edit", storeTable: storeTableOf(table), id,
      call: () => reader.request.store.updateRecord(table, id, version, input as RecordFields),
    });
    if (written.status !== "success") return problemOfWrite(reader, written);
    return valueAfter(reader, list, table, id);
  });
}
