// F-021 T030, T037, T042 (FR-001 to FR-009, FR-025, FR-029; contracts/commitment-bff.openapi.yaml): creating and changing
// a commitment. The shared steps are in commitment-write-call.ts. Each door writes the change and its history rows as one
// change set, logged through F-006 before the store is called.
import { randomUUID } from "node:crypto";
import type { ChangeSetWrite, RecordFields, StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import { decideAction, type RecordFacts, type UserAccess } from "../../../../packages/access-model";
import { canberraDateOf } from "../../../../packages/commitment-rules";
import { withChangeLogged } from "../access/access-logging-steps";
import { mayOwnRecord } from "../access/may-own";
import { factsOf, hiddenFieldsOf, storeTableOf } from "../access/record-facts";
import { checkPersonLink, linkFieldsOf } from "../commitments/commitment-links";
import type { IdOf } from "../interactions/confirmed-write";
import { isRemovedRow, statusOf } from "../commitments/commitment-page";
import { firstHistory, historyWrite, statusFieldsOf, statusProblem, type HistoryChange } from "../commitments/commitment-status";
import { newCommitmentOf, commitmentChangeOf, namesChangeOf, ownerChangeOf, statusChangeOf, type NewCommitment } from "../commitments/commitment-write-input";
import { relationshipWrites, resolveNames, type PersonOfUser } from "../commitments/consulted-informed";
import { accessOfNamedUser } from "../register/owners";
import type { RegisterReader } from "../register/register-reads";
import { idFromKey, type Send } from "./interaction-retries";
import { keyOf, once, problemOfWrite, readyReader, refusedAndLogged } from "./register-write-doors";
import { refusal } from "../../../../packages/access-model";
import { refused, refusedFor, unavailable, type CommitmentDoorCall, type CommitmentDoorOutcome, type CommitmentDoorServices } from "./commitment-door-call";
import { changeStoredCommitment, pageAfter, type StoredChange } from "./commitment-write-call";

/** The most writes one change set holds (record store contract). */
const MOST_WRITES = 60;
const clockOf = (services: CommitmentDoorServices) => (services.now ?? (() => new Date()))();
const sendOf = (call: CommitmentDoorCall, key: string): Send => ({ claims: call.claims, operation: call.route.operation, id: call.route.id?.toLowerCase(), key });

/** A named owner who may not own the commitment is `owner_cannot_own`. The signed-in user is judged on this request's access. */
function ownerProblem(services: CommitmentDoorServices, reader: RegisterReader, user: UserAccess, owner: string, facts: RecordFacts): CommitmentDoorOutcome | undefined {
  if (services.groupsOfNamedUser === undefined) return unavailable;
  const named = owner === user.hubUserId ? user : accessOfNamedUser(services.groupsOfNamedUser, reader.request.settings, owner);
  return mayOwnRecord(named, { ...facts, responsiblePerson: owner }) ? undefined : refusedFor("owner_cannot_own");
}

/**
 * The writes of one change, applied together or not at all. One write alone is not a change set (the store takes 2 to 60),
 * so it is sent as the single create or update it is. The commitment is the first write of every change set.
 */
export async function applyLogged(reader: RegisterReader, operation: string, writes: ChangeSetWrite[]): Promise<{ id: string } | CommitmentDoorOutcome> {
  const [first] = writes;
  const isCreate = first.action === "create";
  const id = "id" in first ? first.id : "";
  const storeTable = storeTableOf("commitment");
  if (writes.length === 1 && first.action === "update") {
    const changed = await withChangeLogged(reader.request, {
      operation, action: "edit", storeTable, id, call: () => reader.request.store.updateRecord(first.table, first.id, first.version, first.changes),
    });
    return changed.status === "success" ? { id } : problemOfWrite(reader, changed);
  }
  if (writes.length > MOST_WRITES) return refused("people");
  const written = await withChangeLogged(reader.request, {
    operation, action: isCreate ? "create" : "edit", storeTable, id: isCreate ? undefined : id,
    call: () => reader.applyChangeSet(writes), newIdOf: isCreate ? () => id : undefined,
  });
  return written.status === "success" ? { id } : problemOfWrite(reader, written);
}

/** An update of the stored commitment with its version, then the history rows that go with it. */
const updateWrite = (id: string, version: unknown, changes: RecordFields): ChangeSetWrite => ({ action: "update", table: "commitment", id, version: String(version), changes });

async function sourceProblem(reader: RegisterReader, source: string | null | undefined): Promise<CommitmentDoorOutcome | undefined> {
  if (typeof source !== "string") return undefined;
  const read = await reader.readOne("interaction", source, ["state", "removal", "status"]);
  if (!read.ok) return problemOfWrite(reader, read.failure);
  const interaction = read.value;
  const removed = interaction?.removal === "archived" || interaction?.removal === "soft-deleted";
  return interaction === undefined || removed ? refusedFor("source_not_openable") : undefined;
}

async function peopleProblem(reader: RegisterReader, people: NewCommitment["people"]): Promise<CommitmentDoorOutcome | undefined> {
  for (const entry of people ?? []) {
    const checked = await checkPersonLink(reader, entry.person, entry.role);
    if ("failure" in checked) return problemOfWrite(reader, checked.failure);
    if ("refusal" in checked) return refusedFor(checked.refusal, "people");
  }
  return undefined;
}

/** The names of a new or changed commitment, checked against what the commitment would be. */
async function namesProblem(
  services: CommitmentDoorServices, reader: RegisterReader, facts: RecordFacts, names: { consulted: readonly string[]; informed: readonly string[] },
): Promise<{ outcome: CommitmentDoorOutcome } | { personOf: PersonOfUser }> {
  const resolved = await resolveNames(services, reader, facts, names);
  if (!resolved.ok) return { outcome: problemOfWrite(reader, resolved.failure) };
  if ("unavailable" in resolved.value) return { outcome: unavailable };
  if (!resolved.value.ok) return { outcome: refusedFor("name_not_allowed", resolved.value.field) };
  return { personOf: resolved.value.personOf };
}

/** The user wrote a text field hidden from them (F-006 FR-003): refused as an action not allowed, and logged. */
const writesHiddenDescription = (user: UserAccess, body: unknown): boolean =>
  typeof body === "object" && body !== null && "description" in body && hiddenFieldsOf(user, "commitment").includes("description");

/** The facts F-006 decides a new commitment on: the team and level chosen, and the owner as its responsible person. */
const proposedFactsOf = (commitment: NewCommitment) =>
  factsOf("commitment", { scope: commitment.scope, sensitivity: commitment.sensitivity, responsiblePerson: commitment.owner });

/**
 * Step 1 of a new commitment, for the door to run before it keeps any reply (P7): may this user create it, and may they write
 * the description. A refusal is logged by F-006. Nothing is read from the store here, so a repeat of a send is decided again.
 */
export async function decideNewCommitment(reader: RegisterReader, operation: string, commitment: NewCommitment, body: unknown): Promise<CommitmentDoorOutcome | undefined> {
  const user = await reader.user();
  const decision = decideAction(user, "create", proposedFactsOf(commitment));
  if (!decision.allowed) return refusedAndLogged(reader, operation, "create", "commitment", decision);
  if (writesHiddenDescription(user, body)) return refusedAndLogged(reader, operation, "create", "commitment", refusal("action_not_allowed"));
  return undefined;
}

/** What `buildNewCommitment` makes: the commitment's id and the writes of its one change set. */
export interface NewCommitmentBuilt {
  id: string;
  writes: ChangeSetWrite[];
}

/**
 * Step 2: F-021's rules for a commitment that is about to be created (the owner rule, the source interaction, each person with
 * their role, the consulted and informed names), then the writes: the commitment first, a link for each person, the
 * associations and the three first history rows. `idOf` names every new row, so the same ids always give the same writes.
 */
export async function buildNewCommitment(
  services: CommitmentDoorServices, reader: RegisterReader, commitment: NewCommitment, idOf: IdOf, now: Date,
): Promise<NewCommitmentBuilt | CommitmentDoorOutcome> {
  const user = await reader.user();
  const facts = proposedFactsOf(commitment);
  const ownerRefusal = ownerProblem(services, reader, user, commitment.owner, facts);
  if (ownerRefusal) return ownerRefusal;
  const refusedReference = await sourceProblem(reader, commitment.sourceInteraction) ?? await peopleProblem(reader, commitment.people);
  if (refusedReference) return refusedReference;
  const names = await namesProblem(services, reader, facts, { consulted: commitment.consulted ?? [], informed: commitment.informed ?? [] });
  if ("outcome" in names) return names.outcome;

  const id = idOf("commitment");
  const today = canberraDateOf(now);
  const { owner, consulted = [], informed = [], people = [], sourceInteraction, description, ...rest } = commitment;
  const writes: ChangeSetWrite[] = [
    {
      action: "create", table: "commitment", id,
      fields: {
        ...rest, responsiblePerson: owner, dueDateSetOn: today,
        ...(description === undefined ? {} : { description }), ...(typeof sourceInteraction === "string" ? { sourceInteraction } : {}),
      },
    },
    ...people.map((entry): ChangeSetWrite => ({ action: "create", table: "link", id: idOf(`link ${entry.person} ${entry.role}`), fields: linkFieldsOf(id, entry.person, entry.role, today) })),
    ...relationshipWrites(id, "consulted", [], consulted, names.personOf), ...relationshipWrites(id, "informed", [], informed, names.personOf),
    ...firstHistory({ dueDate: commitment.dueDate, owner, status: commitment.status }, user.hubUserId, now)
      .map((change) => historyWrite(idOf(`history ${change.field}`), id, change)),
  ];
  return { id, writes };
}

/** What `checkAndBuildNewCommitment` is asked (CR-F020-05). */
export interface NewCommitmentAsked {
  /** The name the refusals are logged under: the door that asked. */
  operation: string;
  /** The body of the contract's create, as a browser would send it. */
  body: unknown;
  /** Names each new row from a part (`commitment`, `link <person> <role>`, `history <field>`), so a caller may fix every id. */
  idOf: IdOf;
  now: Date;
}

/**
 * CR-F020-05, F-020 FR-021: the whole of F-021's create in one call, for a caller that has no Idempotency-Key of its own
 * (F-020's second phase of confirm, which names each row from the commitment's fixed id). The body is checked, the user's right to
 * create it decided and any refusal logged, then the writes are built. Applying them is `applyLogged`. The door runs
 * the same two steps itself, one on each side of its kept reply, so its behaviour is the same.
 */
export async function checkAndBuildNewCommitment(
  services: CommitmentDoorServices, reader: RegisterReader, { operation, body, idOf, now }: NewCommitmentAsked,
): Promise<NewCommitmentBuilt | CommitmentDoorOutcome> {
  const input = newCommitmentOf(body);
  if (!input.ok) return refused(input.field);
  const refusedNow = await decideNewCommitment(reader, operation, input.value, body);
  return refusedNow ?? buildNewCommitment(services, reader, input.value, idOf, now);
}

/** POST /api/v1/commitments */
export async function createCommitmentDoor(services: CommitmentDoorServices, call: CommitmentDoorCall): Promise<CommitmentDoorOutcome> {
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const input = newCommitmentOf(call.body);
  if (!input.ok) return refused(input.field);
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  // The settings are read by the first question about the user; a store that failed there is the cause, not a refusal.
  await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  const refusedNow = await decideNewCommitment(reader, call.route.operation, input.value, call.body);
  if (refusedNow) return refusedNow;
  const send = sendOf(call, idempotency.key);
  const idOf: IdOf = (part) => idFromKey(send, part);
  return once(services, call, idempotency.key, async () => {
    // An earlier send of this key may have made the commitment and lost its reply: it is then the answer.
    const id = idOf("commitment");
    const made = await reader.request.store.readRecord("commitment", id, ["status"]);
    if (made.status === "success") return pageAfter(services, call, id, 201);
    if (made.error.category !== "not_found") return problemOfWrite(reader, made);

    const built = await buildNewCommitment(services, reader, input.value, idOf, clockOf(services));
    if (!("writes" in built)) return built;
    const applied = await applyLogged(reader, call.route.operation, built.writes);
    return "id" in applied ? pageAfter(services, call, applied.id, 201) : applied;
  });
}

/** What every change but a restore says of a removed commitment. */
const removedProblem = (row: StoredRecord): CommitmentDoorOutcome | undefined => (isRemovedRow(row) ? refusedFor("commitment_removed", "state") : undefined);

/** PATCH /api/v1/commitments/{id} */
export async function updateCommitmentDoor(services: CommitmentDoorServices, call: CommitmentDoorCall): Promise<CommitmentDoorOutcome> {
  const input = commitmentChangeOf(call.body);
  if (!input.ok) return refused(input.field);
  return changeStoredCommitment(services, call, "edit", async ({ reader, row, id }: StoredChange) => {
    const removed = removedProblem(row);
    if (removed) return removed;
    if (writesHiddenDescription(await reader.user(), call.body)) return refusedAndLogged(reader, call.route.operation, "edit", "commitment", refusal("action_not_allowed"), id);
    const now = clockOf(services);
    // The contract lets a caller clear the description with null; the stored column is text, so it is kept empty and the
    // page reads an empty text back as null.
    const changes: RecordFields = { ...input.value, ...(input.value.description === null ? { description: "" } : {}) };
    const history: HistoryChange[] = [];
    if (typeof input.value.dueDate === "string" && input.value.dueDate !== row.dueDate) {
      changes.dueDateSetOn = canberraDateOf(now);
      history.push({ field: "due-date", fromValue: String(row.dueDate), toValue: input.value.dueDate, actedBy: (await reader.user()).hubUserId, actedOn: now });
    }
    const applied = await applyLogged(reader, call.route.operation, [updateWrite(id, row.version, changes), ...history.map((change) => historyWrite(randomUUID(), id, change))]);
    return "id" in applied ? pageAfter(services, call, id) : applied;
  });
}

/** PUT /api/v1/commitments/{id}/owner: the "own" rights move with the responsible person in the same save. */
export async function changeCommitmentOwnerDoor(services: CommitmentDoorServices, call: CommitmentDoorCall): Promise<CommitmentDoorOutcome> {
  const input = ownerChangeOf(call.body);
  if (!input.ok) return refused(input.field);
  return changeStoredCommitment(services, call, "edit", async ({ reader, row, id }: StoredChange) => {
    const removed = removedProblem(row);
    if (removed) return removed;
    const user = await reader.user();
    const { owner } = input.value;
    const ownerRefusal = ownerProblem(services, reader, user, owner, factsOf("commitment", row));
    if (ownerRefusal) return ownerRefusal;
    if (owner === row.responsiblePerson) return pageAfter(services, call, id);
    const change: HistoryChange = { field: "owner", fromValue: String(row.responsiblePerson), toValue: owner, actedBy: user.hubUserId, actedOn: clockOf(services) };
    const applied = await applyLogged(reader, call.route.operation, [updateWrite(id, row.version, { responsiblePerson: owner }), historyWrite(randomUUID(), id, change)]);
    return "id" in applied ? pageAfter(services, call, id) : applied;
  });
}

/** PUT /api/v1/commitments/{id}/status: one door for the form, the close and cancel dialogs and a board move (FR-007 to FR-009). */
export async function changeCommitmentStatusDoor(services: CommitmentDoorServices, call: CommitmentDoorCall): Promise<CommitmentDoorOutcome> {
  const input = statusChangeOf(call.body);
  if (!input.ok) return refused(input.field);
  return changeStoredCommitment(services, call, "edit", async ({ reader, row, id }: StoredChange) => {
    const removed = removedProblem(row);
    if (removed) return removed;
    const wanted = input.value;
    const problem = statusProblem(wanted);
    if (problem) return refusedFor(problem.reason, problem.field);
    // The same status again changes nothing: no row is written and no history line is made.
    if (wanted.status === statusOf(row)) return pageAfter(services, call, id);
    const user = await reader.user();
    const now = clockOf(services);
    const change: HistoryChange = {
      field: "status", fromValue: statusOf(row), toValue: wanted.status, actedBy: user.hubUserId, actedOn: now,
      ...(wanted.closureNote === undefined ? {} : { closureNote: wanted.closureNote }),
    };
    const applied = await applyLogged(reader, call.route.operation, [updateWrite(id, row.version, statusFieldsOf(wanted, user.hubUserId, now)), historyWrite(randomUUID(), id, change)]);
    return "id" in applied ? pageAfter(services, call, id) : applied;
  });
}

/** PUT /api/v1/commitments/{id}/consulted-and-informed: the two lists as they should now be. Naming writes only associations. */
export async function changeConsultedAndInformedDoor(services: CommitmentDoorServices, call: CommitmentDoorCall): Promise<CommitmentDoorOutcome> {
  const input = namesChangeOf(call.body);
  if (!input.ok) return refused(input.field);
  return changeStoredCommitment(services, call, "edit", async ({ reader, row, id }: StoredChange) => {
    const removed = removedProblem(row);
    if (removed) return removed;
    const names = await namesProblem(services, reader, factsOf("commitment", row), input.value);
    if ("outcome" in names) return names.outcome;
    const writes: ChangeSetWrite[] = [];
    for (const relationship of ["consulted", "informed"] as const) {
      const current = await reader.request.store.listRelated("commitment", id, relationship, { fields: ["hubUser"] });
      if (current.status === "failure") return problemOfWrite(reader, current);
      writes.push(...relationshipWrites(id, relationship, current.value.records, input.value[relationship], names.personOf));
    }
    if (writes.length === 0) return pageAfter(services, call, id);
    // The store takes a change set of two or more writes; one association alone is sent as itself.
    const storeTable = storeTableOf("commitment");
    const written = await withChangeLogged<unknown>(reader.request, {
      operation: call.route.operation, action: "edit", storeTable, id,
      call: () => (writes.length === 1 ? sendOne(reader, writes[0]) : reader.applyChangeSet(writes)) as Promise<ConnectorResult<unknown>>,
    });
    return written.status === "success" ? pageAfter(services, call, id) : problemOfWrite(reader, written);
  });
}

/** One association or disassociation, sent as the single call it is. */
function sendOne(reader: RegisterReader, write: ChangeSetWrite) {
  if (write.action === "associate") return reader.request.store.associate(write.table, write.id, write.relationship, write.targetId);
  if (write.action === "disassociate") return reader.request.store.disassociate!(write.table, write.id, write.relationship, write.targetId);
  throw new Error("commitment-write-not-an-association");
}
