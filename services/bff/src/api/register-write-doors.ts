// F-014 T019 (FR-006 to FR-011, FR-014 create part, FR-027; contracts/register-bff.openapi.yaml): the register's write
// side, the five doors of US2:
//   POST  /api/v1/register/duplicate-check      checkDuplicates
//   POST  /api/v1/register/people               createPerson
//   PATCH /api/v1/register/people/{id}          updatePerson
//   POST  /api/v1/register/organisations        createOrganisation
//   PATCH /api/v1/register/organisations/{id}   updateOrganisation
//
// A changing door does these steps, in this order:
//   1 checks its headers (Idempotency-Key; If-Match on a change) and its body against the contract's limits, and
//     refuses with 400 naming the first one at fault, before the store is asked anything (register-write-input.ts);
//   2 decides as the signed-in user with F-006's `decideAction` (a create on the facts it would have; a change on the
//     stored record's). A refusal is logged by F-006 and answered 403; a record the user may not open is 404; a body that names
//     `personStatus` is refused 403 too (`directory_owned`, F-031 FR-029): the directory sets that status, no user does;
//   3 gives the kept reply of an earlier send with the same key, if there is one (decided first, then replayed, as
//     F-006's changing routes do);
//   4 checks the references the body names, as the user: a hidden organisation is the same 400 as an unknown one;
//   5 logs and writes through F-006 (`withChangeLogged`): a create is one change set of the record and its primary
//     owner's assignment (ADR-F014-02), all or none; a change is one update with the version sent (If-Match);
//   6 reads the record's page again as the user and answers it (201 for a create, 200 for a change).
// Who is asking comes from the verified token only; a body naming a role, an owner field or `verified` is refused.
import { randomUUID } from "node:crypto";
import type { ChangeSetWrite, RecordFields, StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import type { VerifiedClaims } from "../auth/token-verifier";
import { decideAction, refusal, type Decision, type RecordFacts } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { refuse, withChangeLogged } from "../access/access-logging-steps";
import { entriesFor, type DoorChange } from "../activity/door-entries";
import { accessOfNamedUser, mayChangePrimaryOwner, mayOpen, newAssignment } from "../register/owners";
import { factsOf, storeTableOf } from "../access/record-facts";
import { likelyDuplicates } from "../register/duplicates";
import { renameFieldsOf } from "../register/organisation-change";
import { createRegisterReader, organisationReaderOf, type RegisterReader } from "../register/register-reads";
import {
  duplicateCheckOf, organisationChangeOf, organisationCreateOf, personChangeOf, personCreateOf, type InputCheck,
} from "../register/register-write-input";
import { rowsOfList } from "../register/reference-values";
import { reviewDateFieldFor } from "../data-quality/review-date-on-create";
import { referenceRowOf } from "../register/stakeholder-cards";
import { requestedOrganisation } from "../register/visible-organisation";
import type { RegisterDoor, RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problemOfRefusal, problemOfStoreFailure, type DoorProblem } from "./register-problems";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The contract's If-Match: the version the form read, at most 100 characters. */
const MAX_VERSION = 100;

// The helpers below are shared with the owner doors (register-owner-doors.ts), which change a record the same way.
export const refused = (field: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });
export const problem = (kind: DoorProblem["kind"]): RegisterDoorOutcome => ({ kind: "problem", problem: { kind } });
export const unavailable = problem("unavailable");

export type StakeholderTable = "person" | "organisation";

/**
 * The problem for a failed read or write of a changing door. As the read doors answer, except:
 * - the store did not answer in time: the change may or may not have been made, so "could not confirm" (503
 *   outcome_unknown), never "not saved";
 * - a stale version: 412 conflict (the server sends conflict with 412 on the register's doors).
 * A failed settings read is told as the store failure it was, never as a refusal.
 */
export function problemOfWrite(reader: RegisterReader, failure: ConnectorFailureResult): RegisterDoorOutcome {
  const cause = reader.settingsStoreFailure() ?? failure;
  if (cause.error.category === "timeout") return problem("outcome_unknown");
  if (cause.error.category === "conflict") return problem("conflict");
  return { kind: "problem", problem: problemOfStoreFailure(cause, "one") };
}

/** A refusal F-006 has logged: 403, or 503 log_unavailable when the refusal could not be logged (FR-017). */
export async function refusedAndLogged(reader: RegisterReader, operation: string, action: "create" | "edit" | "delete" | "approve", table: TableName, decision: Decision, id?: string): Promise<RegisterDoorOutcome> {
  const logged = await refuse(reader.request, operation, action, storeTableOf(table), decision, id);
  return logged.error.category === "log_unavailable" ? problem("log_unavailable") : problem("not_allowed");
}

/** The Idempotency-Key header: a uuid, or the door answers 400 naming it. */
export function keyOf(call: Pick<RegisterDoorCall, "headers">): { key: string } | { refusal: RegisterDoorOutcome } {
  const key = call.headers?.idempotencyKey;
  return key !== undefined && UUID.test(key) ? { key } : { refusal: refused("Idempotency-Key") };
}

/** The If-Match header of a change: the version sent, at most 100 characters. */
export function versionOf(call: Pick<RegisterDoorCall, "headers">): string | undefined {
  const version = call.headers?.ifMatch;
  return version !== undefined && version.length >= 1 && version.length <= MAX_VERSION ? version : undefined;
}

/** A reply worth keeping for a repeat: a success, or a refusal a repeat would get again. Not one a retry may change. */
function isFinal(outcome: RegisterDoorOutcome): boolean {
  if (outcome.kind !== "problem") return true;
  return !["unavailable", "throttled", "source_throttled", "log_unavailable", "outcome_unknown", "not_signed_in"].includes(outcome.problem.kind);
}

/**
 * Serves one change once per caller, operation, record and key: a repeat gets the kept reply; a repeat sent while the
 * first is still being served waits for the first and gets its reply (FR-010, FR-027 "in flight").
 * F-016's interaction doors use it too, so it asks only for what it reads: the caller and the operation's route.
 */
export async function once(
  services: Pick<RegisterDoorServices, "replies">, call: { claims: VerifiedClaims; route: { operation: string; id?: string } }, key: string, change: () => Promise<RegisterDoorOutcome>,
): Promise<RegisterDoorOutcome> {
  const replies = services.replies!;
  const caller = call.claims.oid;
  const route = `${call.route.operation} ${call.route.id ?? ""}`;
  const kept = replies.kept.replayOf(caller, route, key);
  if (kept !== undefined) return kept;
  const flight = `${caller} ${route} ${key.toLowerCase()}`;
  const running = replies.inFlight.get(flight);
  if (running !== undefined) return running;
  const served = change()
    .then((outcome) => {
      if (isFinal(outcome)) replies.kept.keep(caller, route, key, outcome);
      return outcome;
    })
    .finally(() => replies.inFlight.delete(flight));
  replies.inFlight.set(flight, served);
  return served;
}

/** The record's page, read again as the user after the change; the reply to a change. */
export async function pageAfterChange(services: RegisterDoorServices, call: RegisterDoorCall, page: RegisterDoor, id: string, created: boolean): Promise<RegisterDoorOutcome> {
  // The page doors read only the id from the route; the operation stays the write's, for the request's own log.
  const read = await page(services, { ...call, route: { operation: call.route.operation, id }, query: new URLSearchParams(), body: undefined });
  if (read.kind === "ok") return created ? { kind: "ok", body: read.body, status: 201 } : read;
  // The change was made but its page could not be read back: the user is told it could not be confirmed.
  // ASSUMPTION (T019): "could not confirm" is the safest of the form's messages here; "not saved" would be wrong.
  return problem("outcome_unknown");
}

/** The reader of a changing door: undefined when the store token or the kept replies are missing (fail closed). */
export async function readyReader(services: RegisterDoorServices, call: Pick<RegisterDoorCall, "claims" | "requestId">): Promise<RegisterReader | undefined> {
  if (services.replies === undefined) return undefined;
  return createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
}

/**
 * FR-015: a named owner must be able to open the stakeholder, judged on their own access (owners.ts). One who may not
 * is 400 naming `owner` (`owner_cannot_open`). Call after `reader.user()`, which reads this request's settings.
 */
export function namedOwnerProblem(services: RegisterDoorServices, reader: RegisterReader, hubUserId: string, facts: RecordFacts): RegisterDoorOutcome | undefined {
  if (services.groupsOfNamedUser === undefined) return unavailable;
  const named = accessOfNamedUser(services.groupsOfNamedUser, reader.request.settings, hubUserId);
  return mayOpen(named, facts) ? undefined : { kind: "problem", problem: problemOfRefusal("owner_cannot_open") };
}

/**
 * The create decision on the facts the new record would have, and its primary owner. With no `primaryOwner`, or the
 * signed-in user named, the creator is the primary owner (FR-014). Naming anyone else needs an "edit by scope" grant
 * (DEC-F014-12): without one it is refused 403 (`primary_owner_by_scope_only`), the same refusal a primary-owner change
 * gets; with one, the named user must be able to open the new record (FR-015).
 * A scope the user does not belong to, or a level above their clearance, is refused 403 too: there is no record yet
 * to be missing (ASSUMPTION recorded in implementation-notes, T018).
 */
async function decideCreate(
  services: RegisterDoorServices, reader: RegisterReader, operation: string, table: StakeholderTable, facts: RecordFields, primaryOwner: string | undefined,
): Promise<{ owner: string } | { refusal: RegisterDoorOutcome }> {
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return { refusal: problemOfWrite(reader, storeFailure) };
  const decision = decideAction(user, "create", factsOf(table, { ...facts, responsiblePerson: user.hubUserId }));
  if (!decision.allowed) return { refusal: await refusedAndLogged(reader, operation, "create", table, decision) };
  if (primaryOwner === undefined || primaryOwner === user.hubUserId) return { owner: user.hubUserId };
  if (!mayChangePrimaryOwner(user)) {
    return { refusal: await refusedAndLogged(reader, operation, "create", table, refusal("action_not_allowed")) };
  }
  const ownerRefusal = namedOwnerProblem(services, reader, primaryOwner, factsOf(table, { ...facts, responsiblePerson: primaryOwner }));
  return ownerRefusal ? { refusal: ownerRefusal } : { owner: primaryOwner };
}

/**
 * The edit decision on the stored record, read as the user. One the user may not open is the same 404 as a missing
 * one (FS-ACC-04); one they may open but not change is 403 (an internal person: `directory_owned`).
 */
export async function decideEdit(
  reader: RegisterReader, operation: string, table: StakeholderTable, id: string, fields: string[],
): Promise<{ row: StoredRecord } | { refusal: RegisterDoorOutcome }> {
  return decideOnStored(reader, operation, "edit", table, id, fields);
}

/**
 * F-006's decision of one action on the stored record, read as the user (edit, archive as `delete`, `approve`). One the
 * user may not open is the same 404 as a missing one; a refusal is logged by F-006 and answered 403.
 */
export async function decideOnStored(
  reader: RegisterReader, operation: string, action: "edit" | "delete" | "approve", table: TableName, id: string, fields: string[],
): Promise<{ row: StoredRecord } | { refusal: RegisterDoorOutcome }> {
  await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return { refusal: problemOfWrite(reader, storeFailure) };
  const read = await reader.readOne(table, id, fields);
  if (!read.ok) return { refusal: problemOfWrite(reader, read.failure) };
  if (read.value === undefined) return { refusal: problem("not_found") };
  const decision = decideAction(await reader.user(), action, factsOf(table, read.value));
  if (!decision.allowed) return { refusal: await refusedAndLogged(reader, operation, action, table, decision, id) };
  return { row: read.value };
}

/** An organisation the body names, read as the user; hidden and unknown are the same 400 naming the property. */
async function organisationProblem(reader: RegisterReader, id: string, field: string): Promise<RegisterDoorOutcome | undefined> {
  const requested = await requestedOrganisation(organisationReaderOf(reader, new Map(), new Set()), id);
  if (!requested.ok) return problemOfWrite(reader, requested.failure);
  return requested.value.kind === "found" ? undefined : refused(field);
}

/**
 * The reference values an organisation's body names: each must be a value of its list (400 naming the field), and
 * not retired (`retired_value`, 400 naming the field; FR-026: a retired value is not offered for a new choice).
 */
async function referencesProblem(reader: RegisterReader, fields: RecordFields): Promise<RegisterDoorOutcome | undefined> {
  if (typeof fields.group === "string") {
    const groups = await reader.listAll("stakeholder-group", { fields: ["name", "active"] });
    if (!groups.ok) return problemOfWrite(reader, groups.failure);
    const group = groups.value.rows.map(referenceRowOf).find((row) => row.id === fields.group);
    if (group === undefined) return refused("group");
    if (!group.active) return { kind: "problem", problem: problemOfRefusal("retired_value", "group") };
  }
  const named: Array<{ field: string; contractName: string; list: "organisation-type" | "organisation-status" }> = [
    { field: "organisationType", contractName: "organisationType", list: "organisation-type" },
    { field: "status", contractName: "organisationStatus", list: "organisation-status" },
  ];
  if (named.every(({ field }) => typeof fields[field] !== "string")) return undefined;
  const categories = await reader.listAll("category", { fields: ["name", "parent", "active"] });
  if (!categories.ok) return problemOfWrite(reader, categories.failure);
  const rows = categories.value.rows.map(referenceRowOf);
  for (const { field, contractName, list } of named) {
    if (typeof fields[field] !== "string") continue;
    const value = rowsOfList(list, rows).find((row) => row.id === fields[field]);
    if (value === undefined) return refused(contractName);
    if (!value.active) return { kind: "problem", problem: problemOfRefusal("retired_value", contractName) };
  }
  return undefined;
}

/** The new record and its primary owner's assignment, written as one change set, all or none (ADR-F014-02). */
async function createWithOwner(
  reader: RegisterReader, operation: string, table: StakeholderTable, fields: RecordFields, owner: string, now: Date,
): Promise<{ id: string } | { refusal: RegisterDoorOutcome }> {
  const id = randomUUID();
  const writes: ChangeSetWrite[] = [
    { action: "create", table, id, fields: { ...fields, responsiblePerson: owner, verified: true, source: "hub" } },
    newAssignment(table, id, owner, "primary-owner", randomUUID(), now),
    // F-035 (CR-F035-03 A): the activity entry is saved with the record, or neither is.
    ...await entriesFor(reader, [{ recordTable: table, record: id, change: "created", revision: "created" }], now),
  ];
  const written = await withChangeLogged(reader.request, {
    operation, action: "create", storeTable: storeTableOf(table), id: undefined, call: () => reader.applyChangeSet(writes), newIdOf: () => id,
  });
  return written.status === "success" ? { id } : { refusal: problemOfWrite(reader, written) };
}

/**
 * The activity entries of an update (CR-F035-03 A): a move to another organisation is `moved-organisation`; any other
 * field sent is `details-updated` (field names only; opinion fields never reach an entry, so such an update adds none).
 * `revision` is the version the change starts from: it is fixed by the change, so a retry meets the entry already written.
 */
function updateChanges(table: StakeholderTable, id: string, version: string, sent: RecordFields): DoorChange[] {
  const { organisation, ...others } = sent;
  const changes: DoorChange[] = [];
  if (table === "person" && typeof organisation === "string") {
    changes.push({ recordTable: table, record: id, change: "moved-organisation", revision: version, related: organisation });
  }
  const fieldNames = Object.keys(others);
  if (fieldNames.length > 0) changes.push({ recordTable: table, record: id, change: "details-updated", revision: version, fieldNames });
  return changes;
}

/**
 * One update of a stored record with the version the form read (If-Match). When the update has activity entries, it and
 * they are one change set, all or none; otherwise it is the one update as before. `sent` names what the user sent
 * (before any renaming helper fields were added), so an entry names only fields the user chose.
 */
async function updateWithVersion(
  reader: RegisterReader, operation: string, table: StakeholderTable, id: string, version: string, changes: RecordFields, sent: RecordFields, now: Date,
): Promise<RegisterDoorOutcome | undefined> {
  const entries = await entriesFor(reader, updateChanges(table, id, version, sent), now);
  const call = () => entries.length === 0
    ? reader.request.store.updateRecord(table, id, version, changes)
    : reader.applyChangeSet([{ action: "update", table, id, version, changes }, ...entries]);
  const written = await withChangeLogged<unknown>(reader.request, { operation, action: "edit", storeTable: storeTableOf(table), id, call });
  return written.status === "success" ? undefined : problemOfWrite(reader, written);
}

/** The fields of a body without one name. */
const omit = (fields: RecordFields, name: string): RecordFields => Object.fromEntries(Object.entries(fields).filter(([key]) => key !== name));

export const clock = (services: RegisterDoorServices) => (services.now ?? (() => new Date()))();
const refusalOf = <T>(check: InputCheck<T>) => (check.ok ? undefined : refused(check.field));

/** The id from the path, and no query string: a change takes none. */
export function checkedId(call: RegisterDoorCall): RegisterDoorOutcome | undefined {
  if (call.route.id === undefined || !UUID.test(call.route.id)) return refused("id");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  return undefined;
}

/** POST /people. */
export async function createPersonDoor(services: RegisterDoorServices, call: RegisterDoorCall, page: RegisterDoor): Promise<RegisterDoorOutcome> {
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const input = personCreateOf(call.body);
  if (!input.ok) return refusalOf(input)!;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const { scope, sensitivity, personType, organisation, primaryOwner, fields } = input.value;
  const decided = await decideCreate(services, reader, "createPerson", "person", { scope, sensitivity, personType }, primaryOwner);
  if ("refusal" in decided) return decided.refusal;
  if (fields.personStatus !== undefined) return refusedAndLogged(reader, "createPerson", "create", "person", refusal("directory_owned"));
  return once(services, call, key.key, async () => {
    const organisationRefusal = await organisationProblem(reader, organisation, "organisation");
    if (organisationRefusal) return organisationRefusal;
    // The full name is the store's own column, made from the given and family names; it is never written (CON-08).
    // An external person is dated by the review period setting (FR-004); an internal person never has a review date (FR-029).
    const reviewDate = personType === "internal" ? {} : await reviewDateFieldFor(reader, "person", clock(services));
    const created = await createWithOwner(reader, "createPerson", "person", {
      ...fields, ...reviewDate, scope, sensitivity, personType, personStatus: fields.personStatus ?? "active",
    }, decided.owner, clock(services));
    if ("refusal" in created) return created.refusal;
    return pageAfterChange(services, call, page, created.id, true);
  });
}

/** PATCH /people/{id}: only the fields sent change. */
export async function updatePersonDoor(services: RegisterDoorServices, call: RegisterDoorCall, page: RegisterDoor): Promise<RegisterDoorOutcome> {
  const idRefusal = checkedId(call);
  if (idRefusal) return idRefusal;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const input = personChangeOf(call.body);
  if (!input.ok) return refusalOf(input)!;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const id = call.route.id!;
  const decided = await decideEdit(reader, "updatePerson", "person", id, ["organisation"]);
  if ("refusal" in decided) return decided.refusal;
  if (input.value.personStatus !== undefined) return refusedAndLogged(reader, "updatePerson", "edit", "person", refusal("directory_owned"), id);
  return once(services, call, key.key, async () => {
    const changes: RecordFields = input.value;
    if (typeof changes.organisation === "string") {
      const organisationRefusal = await organisationProblem(reader, changes.organisation, "organisation");
      if (organisationRefusal) return organisationRefusal;
    }
    // A person already in that organisation is not "moved" (the stored one was read for the edit decision above).
    const sent = decided.row.organisation === changes.organisation ? omit(changes, "organisation") : changes;
    const failed = await updateWithVersion(reader, "updatePerson", "person", id, version, changes, sent, clock(services));
    return failed ?? pageAfterChange(services, call, page, id, false);
  });
}

/** POST /organisations. */
export async function createOrganisationDoor(services: RegisterDoorServices, call: RegisterDoorCall, page: RegisterDoor): Promise<RegisterDoorOutcome> {
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const input = organisationCreateOf(call.body);
  if (!input.ok) return refusalOf(input)!;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const { scope, sensitivity, primaryOwner, fields } = input.value;
  const decided = await decideCreate(services, reader, "createOrganisation", "organisation", { scope, sensitivity }, primaryOwner);
  if ("refusal" in decided) return decided.refusal;
  return once(services, call, key.key, async () => {
    if (typeof fields.parentOrganisation === "string") {
      const parentRefusal = await organisationProblem(reader, fields.parentOrganisation, "parentOrganisation");
      if (parentRefusal) return parentRefusal;
    }
    const referenceRefusal = await referencesProblem(reader, fields);
    if (referenceRefusal) return referenceRefusal;
    const reviewDate = await reviewDateFieldFor(reader, "organisation", clock(services));
    const created = await createWithOwner(reader, "createOrganisation", "organisation", { ...fields, ...reviewDate, scope, sensitivity }, decided.owner, clock(services));
    if ("refusal" in created) return created.refusal;
    return pageAfterChange(services, call, page, created.id, true);
  });
}

/**
 * A new parent for an organisation (`null` moves it to the top). The parent must be one the user may open (a hidden or
 * unknown id is the same 400 naming `parentOrganisation`) and must not be the organisation itself or any organisation
 * below it, which would make it its own ancestor. "Below" is asked of the store as the user, so it needs the hierarchy
 * queries: without them the move is 503 and nothing is written.
 */
async function moveProblem(reader: RegisterReader, id: string, newParent: unknown): Promise<RegisterDoorOutcome | undefined> {
  if (newParent === null) return undefined;
  const parent = String(newParent);
  if (parent === id) return { kind: "problem", problem: problemOfRefusal("would_make_own_ancestor", "parentOrganisation") };
  const parentRefusal = await organisationProblem(reader, parent, "parentOrganisation");
  if (parentRefusal) return parentRefusal;
  const below = await reader.listUnder(id, ["name"], MAX_MOVE_CHECK_PAGES);
  if (!below.ok) return below.failure.error.category === "unavailable" ? unavailable : problemOfWrite(reader, below.failure);
  // A hierarchy too big to read in full cannot be proved safe, so the move is not made (the most restrictive answer).
  if (!below.value.complete) return unavailable;
  return below.value.rows.some((row) => row.id === parent)
    ? { kind: "problem", problem: problemOfRefusal("would_make_own_ancestor", "parentOrganisation") } : undefined;
}

/** The pages of 100 the own-ancestor check reads under the organisation being moved. */
const MAX_MOVE_CHECK_PAGES = 10;

/**
 * PATCH /organisations/{id}: only the fields sent change. A move changes the parent and nothing else (A-08). A rename
 * keeps the name it replaces and the Canberra date in the same write (FR-021). Both are decided as `edit` (FR-019).
 */
export async function updateOrganisationDoor(services: RegisterDoorServices, call: RegisterDoorCall, page: RegisterDoor): Promise<RegisterDoorOutcome> {
  const idRefusal = checkedId(call);
  if (idRefusal) return idRefusal;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const input = organisationChangeOf(call.body, true);
  if (!input.ok) return refusalOf(input)!;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const id = call.route.id!;
  const decided = await decideEdit(reader, "updateOrganisation", "organisation", id, ["name"]);
  if ("refusal" in decided) return decided.refusal;
  return once(services, call, key.key, async () => {
    const referenceRefusal = await referencesProblem(reader, input.value);
    if (referenceRefusal) return referenceRefusal;
    const { name, ...others } = input.value as Record<string, unknown>;
    // The entry names the rename too (`name` is a field the user sent); the former-name helper fields are not.
    if (Object.hasOwn(others, "parentOrganisation")) {
      const moveRefusal = await moveProblem(reader, id, others.parentOrganisation);
      if (moveRefusal) return moveRefusal;
    }
    const changes: RecordFields = { ...others, ...(typeof name === "string" ? renameFieldsOf(decided.row.name, name, clock(services)) : {}) } as RecordFields;
    // The same name sent again is no change: nothing is written and the page is read as it is.
    if (Object.keys(changes).length === 0) return pageAfterChange(services, call, page, id, false);
    const failed = await updateWithVersion(reader, "updateOrganisation", "organisation", id, version, changes, { ...others, ...(typeof name === "string" ? { name } : {}) } as RecordFields, clock(services));
    return failed ?? pageAfterChange(services, call, page, id, false);
  });
}

/**
 * POST /duplicate-check: the likely duplicates the user may open. Changes nothing and takes no key. Without the
 * hierarchy queries (no register store, or the store refuses them) it answers 503 whatever was sent, so the reply never
 * depends on a hidden record (contract; A-04: the form then says the check could not run and the user may still save).
 */
export async function checkDuplicatesDoor(services: RegisterDoorServices, call: RegisterDoorCall): Promise<RegisterDoorOutcome> {
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const input = duplicateCheckOf(call.body);
  if (!input.ok) return refused(input.field);
  if (services.access.registerStore === undefined) return unavailable;
  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return unavailable;
  // Outside simulated mode the store answers no hierarchy query; the reply is then 503 whatever was sent, so it never
  // depends on a hidden record (TS-24).
  if (!await reader.hierarchyAvailable()) return unavailable;
  const found = await likelyDuplicates(reader, input.value);
  if (!found.ok) {
    if (found.failure.error.category === "unavailable") return unavailable;
    return { kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? found.failure, "many") };
  }
  return { kind: "ok", body: { matches: found.value } };
}
