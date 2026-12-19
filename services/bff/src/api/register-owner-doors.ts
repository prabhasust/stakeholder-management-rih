// F-014 T021 (FR-012 to FR-015, DEC-F014-12, ADR-F014-02; contracts/register-bff.openapi.yaml): the three owner doors.
//   PUT  /api/v1/register/{kind}/{id}/primary-owner                       changePrimaryOwner
//   POST /api/v1/register/{kind}/{id}/secondary-owners                    addSecondaryOwner
//   POST /api/v1/register/{kind}/{id}/secondary-owners/{assignmentId}/end endSecondaryOwner
//
// Each does the same steps as the other changing doors (register-write-doors.ts), in this order:
//   1 checks the path, the headers and the body, before the store is asked anything;
//   2 decides with F-006 as the signed-in user: the stakeholder must be one they may update (`edit`; a hidden one is
//     404, an internal person 403 `directory_owned`). A primary-owner change also needs an "edit by scope" grant;
//     without one it is 403 (`primary_owner_by_scope_only`), even for the stakeholder's own primary owner;
//   3 gives the kept reply of an earlier send with the same key;
//   4 checks the named user may open the stakeholder (FR-015, 400 naming `owner`), and the stakeholder's own owners;
//   5 logs and writes through F-006 (`withChangeLogged`): a primary change as one change set, all or none; a secondary
//     owner's add or end as one assignment write;
//   6 answers the owners section as the user now sees it, with the stakeholder's version (contract OwnersResult).
import { randomUUID } from "node:crypto";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import { refusal } from "../../../../packages/access-model";
import { withChangeLogged } from "../access/access-logging-steps";
import { entriesFor, type DoorChange } from "../activity/door-entries";
import { ownerChangeNotifications } from "../notifications/owner-change-rows";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { factsOf, storeTableOf } from "../access/record-facts";
import { assignmentsOf } from "../register/register-facts";
import type { RegisterReader } from "../register/register-reads";
import { ownerRequestOf } from "../register/register-write-input";
import { assignmentFieldsOf, currentAssignments, dayOf, mayChangePrimaryOwner, newAssignment, primaryChangeOf } from "../register/owners";
import type { RegisterDoor, RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problemOfRefusal } from "./register-problems";
import {
  checkedId, clock, decideEdit, keyOf, namedOwnerProblem, once, problem, problemOfWrite, readyReader, refused, refusedAndLogged, unavailable,
  versionOf, type StakeholderTable,
} from "./register-write-doors";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The store table a path's `{kind}` names (contract Kind: people or organisations). */
function tableOfKind(kind: string | undefined): StakeholderTable | undefined {
  if (kind === "people") return "person";
  if (kind === "organisations") return "organisation";
  return undefined;
}

/** The owners section as the user now sees it, from the stakeholder's page read again (contract OwnersResult). */
async function ownersAfterChange(services: RegisterDoorServices, call: RegisterDoorCall, page: RegisterDoor, id: string): Promise<RegisterDoorOutcome> {
  const read = await page(services, { ...call, route: { operation: call.route.operation, id }, query: new URLSearchParams(), body: undefined });
  if (read.kind !== "ok") return problem("outcome_unknown"); // made, but not read back: "could not confirm" (as T019)
  const { version, owners } = read.body as { version: string; owners: unknown };
  return { kind: "ok", body: { version, owners } };
}

/**
 * One owner change of a stakeholder, logged and written through F-006 (ADR-F014-02). A primary-owner change is a
 * change set; adding or ending a secondary owner is one assignment write (the store takes a change set of two or more).
 */
async function writeOwners(
  reader: RegisterReader, operation: string, table: StakeholderTable, id: string, write: () => Promise<ConnectorResult<unknown>>,
): Promise<RegisterDoorOutcome | undefined> {
  const written = await withChangeLogged(reader.request, { operation, action: "edit", storeTable: storeTableOf(table), id, call: write });
  return written.status === "success" ? undefined : problemOfWrite(reader, written);
}

/** The checks every owner door starts with: the id and kind in the path, and the Idempotency-Key. */
function checkedOwnerCall(call: RegisterDoorCall): { table: StakeholderTable; id: string; key: string } | { refusal: RegisterDoorOutcome } {
  const idRefusal = checkedId(call);
  if (idRefusal) return { refusal: idRefusal };
  const table = tableOfKind(call.route.kind);
  if (table === undefined) return { refusal: refused("kind") };
  const key = keyOf(call);
  if ("refusal" in key) return key;
  return { table, id: call.route.id!, key: key.key };
}

/** PUT /{kind}/{id}/primary-owner: the named hub user becomes primary owner; the earlier one ends at the same moment. */
export async function changePrimaryOwnerDoor(services: RegisterDoorServices, call: RegisterDoorCall, page: RegisterDoor): Promise<RegisterDoorOutcome> {
  const checked = checkedOwnerCall(call);
  if ("refusal" in checked) return checked.refusal;
  const { table, id, key } = checked;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const input = ownerRequestOf(call.body);
  if (!input.ok) return refused(input.field);
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const decided = await decideEdit(reader, "changePrimaryOwner", table, id, []);
  if ("refusal" in decided) return decided.refusal;
  if (!mayChangePrimaryOwner(await reader.user())) {
    return refusedAndLogged(reader, "changePrimaryOwner", "edit", table, refusal("action_not_allowed"), id);
  }
  return once(services, call, key, async () => {
    const ownerRefusal = namedOwnerProblem(services, reader, input.value.user, factsOf(table, decided.row));
    if (ownerRefusal) return ownerRefusal;
    const assignments = await assignmentsOf(reader, [id]);
    if (!assignments.ok) return problemOfWrite(reader, assignments.failure);
    const now = clock(services);
    const earlierPrimaries = currentAssignments(assignments.value.get(id) ?? [], "primary-owner", now);
    // F-032 (CR-F032-06): the old and the new primary owner are each told, in this same change set. A former owner's row goes first, while the
    // stakeholder still names them; the new owner's follows the stakeholder's update (owner-change-rows.ts).
    const told = await ownerChangeNotifications(reader, services, {
      table, stakeholderId: id, version, facts: factsOf(table, decided.row), earlierOwners: earlierPrimaries.map((row) => String(row.internalUser)),
      newOwner: input.value.user, changedBy: (await reader.user()).hubUserId, now,
    });
    const [update, ...rest] = primaryChangeOf({
      table, stakeholderId: id, version, assignments: assignments.value.get(id) ?? [], newOwner: input.value.user, newAssignmentId: randomUUID(), now,
    });
    const writes = [
      ...told.beforeChange, update, ...rest, ...told.afterChange,
      // F-035 (CR-F035-03 B): one `owner-removed` for each primary that ends and one `owner-added`, in the same change set.
      ...await entriesFor(reader, [
        ...earlierPrimaries.map((row): DoorChange => ({ recordTable: table, record: id, change: "owner-removed", revision: version, person: String(row.internalUser), ownerRole: "primary" })),
        { recordTable: table, record: id, change: "owner-added", revision: version, person: input.value.user, ownerRole: "primary" },
      ], now),
    ];
    const failed = await writeOwners(reader, "changePrimaryOwner", table, id, () => reader.applyChangeSet(writes));
    if (failed) return failed;
    const after = await ownersAfterChange(services, call, page, id);
    return after.kind === "ok" ? { ...after, body: { ...(after.body as object), notNotifiedCount: told.notNotifiedCount } } : after;
  });
}

/**
 * POST /{kind}/{id}/secondary-owners: any user who may update the stakeholder adds a secondary owner, one assignment
 * write with no If-Match. A user who is already a current owner, primary or secondary, is 400 naming `user`.
 */
export async function addSecondaryOwnerDoor(services: RegisterDoorServices, call: RegisterDoorCall, page: RegisterDoor): Promise<RegisterDoorOutcome> {
  const checked = checkedOwnerCall(call);
  if ("refusal" in checked) return checked.refusal;
  const { table, id, key } = checked;
  const input = ownerRequestOf(call.body);
  if (!input.ok) return refused(input.field);
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const decided = await decideEdit(reader, "addSecondaryOwner", table, id, []);
  if ("refusal" in decided) return decided.refusal;
  return once(services, call, key, async () => {
    const ownerRefusal = namedOwnerProblem(services, reader, input.value.user, factsOf(table, decided.row));
    if (ownerRefusal) return ownerRefusal;
    const assignments = await assignmentsOf(reader, [id]);
    if (!assignments.ok) return problemOfWrite(reader, assignments.failure);
    const now = clock(services);
    const current = [...currentAssignments(assignments.value.get(id) ?? [], "primary-owner", now), ...currentAssignments(assignments.value.get(id) ?? [], "secondary", now)];
    // ASSUMPTION (T021): the primary owner is not also added as a secondary one; both are 400 naming user.
    if (current.some((row) => row.internalUser === input.value.user)) return refused("user");
    const assignmentId = randomUUID();
    // F-035 (CR-F035-03 B): the assignment and its `owner-added` entry are one change set of two writes.
    const writes = [
      newAssignment(table, id, input.value.user, "secondary", assignmentId, now),
      ...await entriesFor(reader, [{ recordTable: table, record: id, change: "owner-added", revision: assignmentId, person: input.value.user, ownerRole: "secondary" }], now),
    ];
    const failed = await writeOwners(reader, "addSecondaryOwner", table, id, () => writes.length === 1
      ? reader.request.store.createRecord("relationship-assignment", assignmentFieldsOf(table, id, input.value.user, "secondary", now))
      : reader.applyChangeSet(writes));
    return failed ?? ownersAfterChange(services, call, page, id);
  });
}

/**
 * POST /{kind}/{id}/secondary-owners/{assignmentId}/end: ends a current secondary owner's assignment today, on the
 * assignment's version (If-Match). It stays in the owners history. The primary owner's assignment is not ended here:
 * a primary owner is removed only by naming another (FR-012), so it is 400 naming `owner` (`primary_owner_required`).
 */
export async function endSecondaryOwnerDoor(services: RegisterDoorServices, call: RegisterDoorCall, page: RegisterDoor): Promise<RegisterDoorOutcome> {
  const checked = checkedOwnerCall(call);
  if ("refusal" in checked) return checked.refusal;
  const { table, id, key } = checked;
  const assignmentId = call.route.assignmentId;
  if (assignmentId === undefined || !UUID.test(assignmentId)) return refused("assignmentId");
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const decided = await decideEdit(reader, "endSecondaryOwner", table, id, []);
  if ("refusal" in decided) return decided.refusal;
  return once(services, call, key, async () => {
    const assignments = await assignmentsOf(reader, [id]);
    if (!assignments.ok) return problemOfWrite(reader, assignments.failure);
    const now = clock(services);
    const stakeholderAssignments = assignments.value.get(id) ?? [];
    if (currentAssignments(stakeholderAssignments, "primary-owner", now).some((row) => row.id === assignmentId)) {
      return { kind: "problem", problem: problemOfRefusal("primary_owner_required") };
    }
    // Only a current secondary owner of this stakeholder is ended; any other id is the same 404 as a missing one.
    if (!currentAssignments(stakeholderAssignments, "secondary", now).some((row) => row.id === assignmentId)) return problem("not_found");
    // An end is the update a change set's `end-assignment` sends: the end date on the assignment's version.
    // F-035 (CR-F035-03 B): the end and its `owner-removed` entry are one change set of two writes.
    const ended = (stakeholderAssignments.find((row) => row.id === assignmentId) as StoredRecord).internalUser;
    const [entry] = await entriesFor(reader, [{ recordTable: table, record: id, change: "owner-removed", revision: assignmentId, person: String(ended), ownerRole: "secondary" }], now);
    const end = () => entry === undefined
      ? reader.request.store.updateRecord("relationship-assignment", assignmentId, version, { end: dayOf(now) })
      : reader.applyChangeSet([{ action: "end-assignment", id: assignmentId, version, end: dayOf(now) }, entry]);
    const failed = await writeOwners(reader, "endSecondaryOwner", table, id, end);
    return failed ?? ownersAfterChange(services, call, page, id);
  });
}
