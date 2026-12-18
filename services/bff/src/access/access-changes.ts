// The change operations of AccessControlledRecords (T048, T059; FR-002, FR-003, FR-015, FR-017; contracts/access-model-port.md
// section 3): create, edit, archive and approve, and the role step for a kind no store table holds. Each is decided
// (decideAction) before the store is asked to change anything, and a refusal is logged before the reply.
import type { RecordFields, Relationship } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult, ConnectorResult } from "../../../../connectors/shared/result";
import {
  decideAction, kindClassOf, refusal, type Action, type Decision, type KindClass, type RecordFacts, type UserAccess,
} from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { roleStep, userAccess, type AccessRequest } from "./access-request";
import { refuse, withChangeLogged } from "./access-logging-steps";
import { factFieldsOf, factsOf, storeTableOf, versionFactsOf, withLinkedStakeholderOwners } from "./record-facts";

/** Reads the facts of one record as the user, for a decision about changing it. */
async function factsFor(request: AccessRequest, table: TableName, id: string): Promise<RecordFacts | undefined> {
  const read = await request.store.readRecord(table, id, factFieldsOf(table));
  if (read.status !== "success") return undefined;
  if (table !== "position-version") return factsOf(table, read.value);
  // F-022 CR-F022-01 H: a version has no owner of its own; its owner, named approver and position status are the parent's,
  // read as the user. A parent the user cannot read means the version is not found (fail closed).
  const parentId = read.value.position;
  if (typeof parentId !== "string") return undefined;
  const parent = await request.store.readRecord("position", parentId, factFieldsOf("position"));
  return parent.status === "success" ? versionFactsOf(read.value, parent.value) : undefined;
}

/** The decision for a change to an existing record: the role step, then the record's own facts. */
async function decideChange(
  request: AccessRequest, operation: string, action: Action, table: TableName, id: string, askedFacts: Partial<RecordFacts> = {},
): Promise<ConnectorFailureResult | undefined> {
  const user = await userAccess(request);
  const storeTable = storeTableOf(table);
  const early = roleStep(user, action, kindClassOf(storeTable), storeTable);
  if (early) return refuse(request, operation, action, storeTable, early, id);
  const facts = await factsFor(request, table, id);
  const decision = facts ? await decideWithLinkedOwners(request, user, action, table, id, { ...facts, ...askedFacts }) : refusal("not_found");
  if ("status" in decision) return decision;
  return decision.allowed ? undefined : refuse(request, operation, action, storeTable, decision, id);
}

/** The most stakeholders one interaction can name: 40 links (FR-015), so at most 40 people. */
const MOST_LINKED_PEOPLE = 40;

/**
 * F-016 CR-F016-02 C: who owns the relationship with the linked stakeholders: the responsible person of each person, and
 * of that person's own organisation record. Rows must be ones the user may read: a missing one adds no one (fail closed).
 */
export function stakeholderOwnersAmong(people: Iterable<RecordFields>, organisations: ReadonlyMap<string, RecordFields>): string[] {
  const owners = new Set<string>();
  for (const person of people) {
    // Our own staff are on an interaction as the client side, not as stakeholders: nobody owns a relationship with them,
    // and the hub user an internal person stands for is not their owner.
    if (person.personType === "internal") continue;
    if (typeof person.responsiblePerson === "string") owners.add(person.responsiblePerson);
    const organisation = typeof person.organisation === "string" ? organisations.get(person.organisation) : undefined;
    if (typeof organisation?.responsiblePerson === "string") owners.add(organisation.responsiblePerson);
  }
  return [...owners];
}

/**
 * The same owners, reading the links, people and organisations as the user. A person or organisation the user may not
 * read adds no one. Any other failed read is given back: an outage must not look like "owns nobody".
 */
async function linkedStakeholderOwnersOf(request: AccessRequest, interactionId: string): Promise<string[] | ConnectorFailureResult> {
  const links = await request.store.listRecords("link", { where: { artefact: interactionId }, fields: ["person"], pageSize: MOST_LINKED_PEOPLE });
  if (links.status === "failure") return links;
  const people: RecordFields[] = [];
  const organisations = new Map<string, RecordFields>();
  const personIds = new Set(links.value.records.map((link) => link.person).filter((person): person is string => typeof person === "string"));
  for (const personId of personIds) {
    const person = await request.store.readRecord("person", personId, ["responsiblePerson", "organisation", "personType"]);
    if (person.status === "failure") {
      if (person.error.category === "not_found") continue;
      return person;
    }
    people.push(person.value);
    if (person.value.personType === "internal" || typeof person.value.organisation !== "string") continue;
    const organisation = await request.store.readRecord("organisation", person.value.organisation, ["responsiblePerson"]);
    if (organisation.status === "success") organisations.set(person.value.organisation, organisation.value);
    else if (organisation.error.category !== "not_found") return organisation;
  }
  return stakeholderOwnersAmong(people, organisations);
}

/**
 * The decision for a change. When it is an edit of an interaction that the facts alone refuse for want of a right,
 * the linked stakeholders' owners are read and the decision is asked again, so those reads cost nothing for a user
 * whose right does not depend on them. The role is never named here: the rights table decides.
 */
async function decideWithLinkedOwners(
  request: AccessRequest, user: UserAccess, action: Action, table: TableName, id: string, facts: RecordFacts,
  linkedOwners: () => Promise<string[] | ConnectorFailureResult> = () => linkedStakeholderOwnersOf(request, id),
): Promise<Decision | ConnectorFailureResult> {
  const decision = decideAction(user, action, facts);
  const mayDependOnLinks = !decision.allowed && decision.reason === "action_not_allowed" && action === "edit" && table === "interaction";
  if (!mayDependOnLinks) return decision;
  const owners = await linkedOwners();
  return Array.isArray(owners) ? decideAction(user, action, withLinkedStakeholderOwners(facts, owners)) : owners;
}

/**
 * F-016: whether the user may edit a stored interaction they have already opened. The same decision as `updateRecord`
 * makes, taken on the row in hand so a door can answer 404 (missing) and 403 (refused) apart. A Relationship Owner's
 * right depends on who owns the linked stakeholders (CR-F016-02 C). A caller that has already read those rows as the
 * user passes `linkedOwners`; without it they are read here.
 */
export async function decideInteractionEdit(
  request: AccessRequest, id: string, stored: RecordFields, linkedOwners?: () => Promise<string[]>,
): Promise<Decision | ConnectorFailureResult> {
  return decideWithLinkedOwners(request, await userAccess(request), "edit", "interaction", id, factsOf("interaction", stored), linkedOwners);
}

/** Puts a record on a relationship (an interaction's topic): decided as an edit of the interaction, and logged first. */
export async function associateRecord(
  request: AccessRequest, table: TableName, id: string, relationship: Relationship, targetId: string,
): Promise<ConnectorResult<Record<string, never>>> {
  const refused = await decideChange(request, "associate", "edit", table, id);
  return refused ?? withChangeLogged(request, {
    operation: "associate", action: "edit", storeTable: storeTableOf(table), id,
    call: () => request.store.associate(table, id, relationship, targetId),
  });
}

/** Takes a record off a relationship: the same decision and logging as `associateRecord`. */
export async function disassociateRecord(
  request: AccessRequest, table: TableName, id: string, relationship: Relationship, targetId: string,
): Promise<ConnectorResult<Record<string, never>>> {
  const refused = await decideChange(request, "disassociate", "edit", table, id);
  return refused ?? withChangeLogged(request, {
    operation: "disassociate", action: "edit", storeTable: storeTableOf(table), id,
    call: () => request.store.disassociate(table, id, relationship, targetId),
  });
}

/** Creates a record when the user may create it with the values it would be saved with. */
export async function createRecord(request: AccessRequest, table: TableName, fields: RecordFields): Promise<ConnectorResult<{ id: string; version: string }>> {
  const user = await userAccess(request);
  const storeTable = storeTableOf(table);
  const early = roleStep(user, "create", kindClassOf(storeTable), storeTable);
  if (early) return refuse(request, "create", "create", storeTable, early);
  // A new record is judged by the values it would be saved with: its scope, level and responsible person.
  const decision = decideAction(user, "create", factsOf(table, fields));
  if (!decision.allowed) return refuse(request, "create", "create", storeTable, decision);
  return withChangeLogged(request, {
    operation: "create", action: "create", storeTable, id: undefined,
    call: () => request.store.createRecord(table, fields), newIdOf: (created) => created.id,
  });
}

/** Edits a record the user may edit. */
export async function updateRecord(
  request: AccessRequest, table: TableName, id: string, version: string, changes: RecordFields,
): Promise<ConnectorResult<{ version: string }>> {
  const refused = await decideChange(request, "update", "edit", table, id);
  return refused ?? withChangeLogged(request, {
    operation: "update", action: "edit", storeTable: storeTableOf(table), id,
    call: () => request.store.updateRecord(table, id, version, changes),
  });
}

/** Archives a record the user may archive. */
export async function archiveRecord(request: AccessRequest, table: TableName, id: string, version: string): Promise<ConnectorResult<{ version: string }>> {
  // This operation is the archive kind of removal (CR-F016-02 B); the soft delete is a different right.
  const refused = await decideChange(request, "archive", "delete", table, id, { removalKind: "archive" });
  return refused ?? withChangeLogged(request, {
    operation: "archive", action: "delete", storeTable: storeTableOf(table), id,
    call: () => request.store.archiveRecord(table, id, version),
  });
}

/** The approval decision on a record the user may approve. */
export async function approveRecord(request: AccessRequest, table: TableName, id: string, version: string): Promise<ConnectorResult<{ version: string }>> {
  const refused = await decideChange(request, "approve", "approve", table, id);
  // The decision only: the approval workflow is F-022's, so the store is not called here.
  return refused ?? withChangeLogged(request, {
    operation: "approve", action: "approve", storeTable: storeTableOf(table), id,
    call: async () => ({ status: "success" as const, operation: "approve", value: { version }, durationMilliseconds: 0, retryCount: 0 }),
  });
}

/** The role step for a kind no store table holds (job actions, run history): allowed only by the roles' rights. */
export async function decideWithoutRecord(request: AccessRequest, action: Action, kindClass: KindClass): Promise<{ allowed: boolean }> {
  const user = await userAccess(request);
  const decision = roleStep(user, action, kindClass) ?? { allowed: true as const, receipt: "action" as const };
  if (!decision.allowed) await refuse(request, "decide", action, kindClass, decision);
  return { allowed: decision.allowed };
}
