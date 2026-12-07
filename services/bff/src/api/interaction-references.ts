// F-016 (FR-013, FR-015, FR-021; contracts/interaction-bff.openapi.yaml createInteraction, updateInteraction): the checks
// of what an interaction write names, made as the signed-in user so a record the user may not open is checked as if it
// did not exist. Each gives `undefined` when all is well, or the 400 to answer, naming the field and never a value.
// - type: an active code of the setting `interaction.types` (not_on_list, retired_value);
// - topics: active topic ids (not_on_list, retired_value);
// - people: each person one the user may open, each role on the person's side and active (person_not_found,
//   role_side_mismatch, retired_value). A hidden person is the same 400 as an unknown one (FS-ACC-04);
// - the confirm rule over an interaction's links, for a confirm and for a change of a confirmed interaction
//   (confirm_rule_*).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { confirmRuleBroken } from "../interactions/confirm-rules";
import type { PersonOnInteraction } from "../interactions/interaction-write-input";
import { interactionTypesOf } from "../interactions/interaction-types";
import type { RegisterReader } from "../register/register-reads";
import { TimelineReadFailure } from "../timeline/entry-kinds";
import type { RegisterDoorOutcome } from "./register-door-call";
import { problemOfRefusal } from "./register-problems";
import { problemOfWrite, refused } from "./register-write-doors";

const retired = (field: string): RegisterDoorOutcome => ({ kind: "problem", problem: problemOfRefusal("retired_value", field) });

/** The interaction type: a code the setting holds, and not a retired one. A failed setting read is a store failure. */
export async function typeProblem(reader: RegisterReader, code: string): Promise<RegisterDoorOutcome | undefined> {
  try {
    const type = (await interactionTypesOf(reader)).get(code);
    if (type === undefined) return refused("type");
    return type.retired ? retired("type") : undefined;
  } catch (error) {
    if (error instanceof TimelineReadFailure) return problemOfWrite(reader, error.failure);
    throw error;
  }
}

/** One person on one role, as a link holds it. A draft's link may have no role yet. */
export interface LinkedPair {
  person: string;
  role: string | null;
}

/** The people and roles that a set of links names, as the signed-in user may read them, by id. */
export interface LinkedRows {
  /** A person the user may not open is not here. An archived one is. */
  people: ReadonlyMap<string, StoredRecord>;
  roles: ReadonlyMap<string, StoredRecord>;
}

/** Reads each person and each role the pairs name, once. */
export async function linkedRowsOf(reader: RegisterReader, pairs: readonly LinkedPair[]): Promise<LinkedRows | RegisterDoorOutcome> {
  const readById = async (table: "person" | "role", ids: Array<string | null>, fields: string[]) => {
    const wanted = [...new Set(ids.filter((id): id is string => id !== null).map((id) => id.toLowerCase()))];
    return wanted.length === 0 ? { ok: true as const, value: [] } : reader.listIn(table, "id", wanted, { fields, includeArchived: true });
  };
  const people = await readById("person", pairs.map((pair) => pair.person), ["personType", "state"]);
  if (!people.ok) return problemOfWrite(reader, people.failure);
  const roles = await readById("role", pairs.map((pair) => pair.role), ["side", "active"]);
  if (!roles.ok) return problemOfWrite(reader, roles.failure);
  const byId = (rows: readonly StoredRecord[]) => new Map(rows.map((row) => [row.id.toLowerCase(), row]));
  return { people: byId(people.value), roles: byId(roles.value) };
}

/**
 * The confirm rule (FR-021) over the links as they would be. Whose side a link is on is read from its role (a client-side
 * role is held only by our staff, FR-015), so a person the user may not open, and an archived one, count without being
 * read or named. A type the setting does not hold needs an external person.
 */
export async function confirmRuleProblem(
  reader: RegisterReader, roles: LinkedRows["roles"], links: readonly LinkedPair[], typeCode: string,
): Promise<RegisterDoorOutcome | undefined> {
  const facts = links.map((link) => ({ role: link.role, internalPerson: link.role !== null && roles.get(link.role.toLowerCase())?.side === "client" }));
  try {
    const typeIsInternalOnly = (await interactionTypesOf(reader)).get(typeCode)?.internalOnly === true;
    // The reply names the field alone, whichever rule is broken (data-model section 6).
    return confirmRuleBroken(facts, typeIsInternalOnly) === undefined ? undefined : refused("people");
  } catch (error) {
    if (error instanceof TimelineReadFailure) return problemOfWrite(reader, error.failure);
    throw error;
  }
}

/** The topics: each one that exists, and not a retired one. */
export async function topicsProblem(reader: RegisterReader, topicIds: readonly string[]): Promise<RegisterDoorOutcome | undefined> {
  if (topicIds.length === 0) return undefined;
  const read = await reader.listIn("topic", "id", topicIds, { fields: ["name", "active"] });
  if (!read.ok) return problemOfWrite(reader, read.failure);
  const found = new Map(read.value.map((row) => [row.id.toLowerCase(), row]));
  if (topicIds.some((id) => !found.has(id))) return refused("topics");
  return topicIds.some((id) => found.get(id)!.active === false) ? retired("topics") : undefined;
}

/**
 * The people of a new list: each one the user may open and each role on the person's side and active. A person already
 * on the interaction (`held`) may stay though archived; an archived one cannot be added.
 */
export function peopleProblem(rows: LinkedRows, people: readonly PersonOnInteraction[], held: ReadonlySet<string>): RegisterDoorOutcome | undefined {
  for (const { person, role } of people) {
    const personRow = rows.people.get(person);
    const roleRow = rows.roles.get(role);
    if (personRow === undefined || roleRow === undefined) return refused("people");
    if (personRow.state === "archived" && !held.has(person)) return refused("people");
    // An internal person is one of our staff, so holds a client-side role; any other holds a stakeholder-side role.
    if (roleRow.side !== (personRow.personType === "internal" ? "client" : "stakeholder")) return refused("people");
    if (roleRow.active === false) return retired("people");
  }
  return undefined;
}
