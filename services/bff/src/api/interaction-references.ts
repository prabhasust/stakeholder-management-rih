// F-016 (FR-013, FR-015, FR-021; contracts/interaction-bff.openapi.yaml createInteraction, updateInteraction): the checks
// of what an interaction write names, made as the signed-in user so a record the user may not open is checked as if it
// did not exist. Each gives `undefined` when all is well, or the 400 to answer, naming the field and never a value.
// - type: an active code of the setting `interaction.types` (not_on_list, retired_value);
// - topics: active topic ids (not_on_list, retired_value);
// - people: each person one the user may open, each role on the person's side and active, and (a confirmed
//   interaction) still holding an internal and an external person (person_not_found, role_side_mismatch,
//   retired_value, confirm_rule_*). A hidden person is the same 400 as an unknown one (FS-ACC-04).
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

/** What the confirm rule needs of a type: whether it is internal only. A code the setting does not hold needs an external person. */
export async function confirmRuleOfType(reader: RegisterReader, code: string): Promise<{ typeIsInternalOnly: boolean } | RegisterDoorOutcome> {
  try {
    return { typeIsInternalOnly: (await interactionTypesOf(reader)).get(code)?.internalOnly === true };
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
 * The people of an interaction. `confirmed` (given for a confirmed interaction, with its type's internal-only flag) adds
 * the confirm rule (FR-021), so a change to a confirmed interaction cannot take that away.
 */
export async function peopleProblem(reader: RegisterReader, people: readonly PersonOnInteraction[], confirmed: { typeIsInternalOnly: boolean } | undefined): Promise<RegisterDoorOutcome | undefined> {
  const personIds = [...new Set(people.map((entry) => entry.person))];
  const roleIds = [...new Set(people.map((entry) => entry.role))];
  const read = personIds.length === 0 ? { ok: true as const, value: [] } : await reader.listIn("person", "id", personIds, { fields: ["personType"] });
  if (!read.ok) return problemOfWrite(reader, read.failure);
  const found = new Map(read.value.map((row) => [row.id.toLowerCase(), row]));
  if (personIds.some((id) => !found.has(id))) return refused("people");

  const roles = roleIds.length === 0 ? { ok: true as const, value: [] } : await reader.listIn("role", "id", roleIds, { fields: ["side", "active"] });
  if (!roles.ok) return problemOfWrite(reader, roles.failure);
  const roleRows = new Map(roles.value.map((row) => [row.id.toLowerCase(), row]));
  for (const { person, role } of people) {
    const roleRow = roleRows.get(role);
    if (roleRow === undefined) return refused("people");
    const internal = found.get(person)!.personType === "internal";
    // An internal person is one of our staff, so holds a client-side role; any other holds a stakeholder-side role.
    if (roleRow.side !== (internal ? "client" : "stakeholder")) return refused("people");
    if (roleRow.active === false) return retired("people");
  }
  if (confirmed === undefined) return undefined;
  const links = people.map((entry) => ({ role: entry.role, internalPerson: found.get(entry.person)!.personType === "internal" }));
  // The reply names the field alone, whichever rule is broken (data-model section 6).
  return confirmRuleBroken(links, confirmed.typeIsInternalOnly) === undefined ? undefined : refused("people");
}
