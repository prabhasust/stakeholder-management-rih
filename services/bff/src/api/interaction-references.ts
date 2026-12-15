// F-016 (FR-013, FR-015, FR-021; contracts/interaction-bff.openapi.yaml createInteraction, updateInteraction): the checks
// of what an interaction write names, made as the signed-in user so a record the user may not open is checked as if it
// did not exist. Each gives `undefined` when all is well, or the 400 to answer, naming the field and never a value.
// - type: an active code of the setting `interaction.types` (not_on_list, retired_value);
// - topics: topic ids, each active or already held by the interaction (not_on_list, retired_value);
// - people: each person one the user may open, each role on the person's side, and active unless that person already
//   holds it on the interaction (person_not_found, role_side_mismatch, retired_value). A hidden person is the same 400
//   as an unknown one (FS-ACC-04);
// - the confirm rule over an interaction's links, for a confirm and for a change of a confirmed interaction
//   (confirm_rule_*).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { CONFIRM_RULE_SENTENCES, confirmRuleBroken } from "../interactions/confirm-rules";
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

/**
 * The problem for a failed interaction write that sent the type `typeCode` (undefined when the write sent no type).
 * F-034 FR-026 (DEC-F034-COORD-10): the interaction type rows are the one source of truth. The store refuses a type its
 * row retires (RS-33, with the RS-07 retired-value wording) even when the setting `typeProblem` reads still offers it.
 * A change set's refusal names the rule but not the field, and RS-07 also covers roles and topics, so the type's row is
 * read to be sure: a retired row is the 400 retired_value naming `type`, not a 503. The row is read only after such a
 * refusal, so a write that succeeds keeps its store-call budget (NFR-PERF-10).
 */
export async function problemOfInteractionWrite(
  reader: RegisterReader, failure: ConnectorFailureResult, typeCode: string | undefined,
): Promise<RegisterDoorOutcome> {
  const { category, ruleId, fieldName } = failure.error;
  const retiredValueRefused = category === "bad_data" && ruleId === "RS-07" && (fieldName === undefined || fieldName === "interactionType");
  if (retiredValueRefused && typeCode !== undefined) {
    const rows = await reader.listIn("interaction-type", "code", [typeCode], { fields: ["active"] });
    if (rows.ok && rows.value.some((row) => row.active === false)) return retired("type");
  }
  return problemOfWrite(reader, failure);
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
    const broken = confirmRuleBroken(facts, typeIsInternalOnly);
    if (broken === undefined) return undefined;
    return { kind: "problem", problem: { kind: "bad_request", field: "people", detail: CONFIRM_RULE_SENTENCES[broken] } };
  } catch (error) {
    if (error instanceof TimelineReadFailure) return problemOfWrite(reader, error.failure);
    throw error;
  }
}

/**
 * The topics: each one that exists, and no retired one that is newly chosen. A topic the interaction already holds
 * (`held`) stays on it though retired, so the interaction can still be changed (FR-027).
 */
export async function topicsProblem(reader: RegisterReader, topicIds: readonly string[], held: ReadonlySet<string>): Promise<RegisterDoorOutcome | undefined> {
  if (topicIds.length === 0) return undefined;
  const read = await reader.listIn("topic", "id", topicIds, { fields: ["name", "active"] });
  if (!read.ok) return problemOfWrite(reader, read.failure);
  const found = new Map(read.value.map((row) => [row.id.toLowerCase(), row]));
  if (topicIds.some((id) => !found.has(id))) return refused("topics");
  return topicIds.some((id) => found.get(id)!.active === false && !held.has(id)) ? retired("topics") : undefined;
}

/** One person on one role, as one text, so a new list can be compared with the links held. */
const pairKeyOf = (person: string, role: string | null): string => `${person} ${role}`.toLowerCase();

/**
 * The people of a new list: each one the user may open, each role on the person's side, and no retired role that is newly
 * chosen. What the interaction already holds (`held`) may stay: a person though archived, and a role though retired on
 * the same person (FR-015). An archived person cannot be added, and a retired role cannot be given to anyone else.
 */
export function peopleProblem(rows: LinkedRows, people: readonly PersonOnInteraction[], held: readonly LinkedPair[]): RegisterDoorOutcome | undefined {
  const heldPeople = new Set(held.map((pair) => pair.person.toLowerCase()));
  const heldPairs = new Set(held.map((pair) => pairKeyOf(pair.person, pair.role)));
  for (const { person, role } of people) {
    const personRow = rows.people.get(person);
    const roleRow = rows.roles.get(role);
    if (personRow === undefined || roleRow === undefined) return refused("people");
    if (personRow.state === "archived" && !heldPeople.has(person.toLowerCase())) return refused("people");
    // An internal person is one of our staff, so holds a client-side role; any other holds a stakeholder-side role.
    if (roleRow.side !== (personRow.personType === "internal" ? "client" : "stakeholder")) return refused("people");
    if (roleRow.active === false && !heldPairs.has(pairKeyOf(person, role))) return retired("people");
  }
  return undefined;
}
