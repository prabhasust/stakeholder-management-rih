// The interaction types a timeline names (F-016 data-model section 1.5; FR-005, FR-026, ADR-F016-03). The list is the
// setting `interaction.types`: each type has a code, a name, whether it is internal only and whether it is still
// offered. A retired type stays on the interactions that hold it, so an entry shows it with `retired: true`.
//
// The setting is read once for each door call, as the signed-in user, through the same store the access settings are
// read from. While the setting does not exist the six default types of the record store contract are used, as the
// store does (record store contract `x-default-types`).
import { INTERACTION_TYPES_KEY } from "../../../../packages/access-model";
import type { RegisterReader } from "../register/register-reads";
import { TimelineReadFailure } from "../timeline/entry-kinds";

/** A type as an entry names it (contract TypeRef). */
export interface InteractionTypeRef {
  code: string;
  name: string;
  retired: boolean;
}

/**
 * A type as the setting holds it: the reference an entry shows, and whether the type is internal only (an interaction of
 * such a type may be confirmed with internal people alone, FR-021). `internalOnly` never goes into a reply: `typeRefOf`
 * hands out the reference alone.
 */
export interface InteractionTypeSetting extends InteractionTypeRef {
  internalOnly: boolean;
}

/** The six types in use while the setting does not exist. ASSUMPTION (T025): none of them is internal only until a setting says so. */
const DEFAULT_TYPES: readonly InteractionTypeSetting[] = [
  { code: "meeting", name: "Meeting", retired: false, internalOnly: false },
  { code: "email", name: "Email", retired: false, internalOnly: false },
  { code: "call", name: "Call", retired: false, internalOnly: false },
  { code: "briefing", name: "Briefing", retired: false, internalOnly: false },
  { code: "workshop", name: "Workshop", retired: false, internalOnly: false },
  { code: "informal", name: "Informal talk", retired: false, internalOnly: false },
];

/** Reads the setting's JSON text into types, or undefined when the text is not a list the checks accept. */
function typesOfSettingText(text: unknown): InteractionTypeSetting[] | undefined {
  if (typeof text !== "string") return undefined;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!Array.isArray(value)) return undefined;
  const types: InteractionTypeSetting[] = [];
  for (const member of value as Array<Record<string, unknown>>) {
    if (typeof member?.code !== "string" || typeof member.name !== "string") return undefined;
    types.push({ code: member.code, name: member.name, retired: member.active === false, internalOnly: member.internalOnly === true });
  }
  return types;
}

const typesAlreadyRead = new WeakMap<RegisterReader, Promise<ReadonlyMap<string, InteractionTypeSetting>>>();

/**
 * The types by code, read once for this reader (one door call). A store that fails fails the call, with the failure.
 * A setting that is there but unusable is treated as absent: the defaults are shown, never a guess.
 */
export function interactionTypesOf(reader: RegisterReader): Promise<ReadonlyMap<string, InteractionTypeSetting>> {
  const known = typesAlreadyRead.get(reader);
  if (known) return known;
  const read = (async () => {
    const listed = await reader.request.store.listRecords("setting", { where: { key: INTERACTION_TYPES_KEY }, fields: ["key", "value"], pageSize: 2 });
    if (listed.status === "failure") throw new TimelineReadFailure(listed);
    const types = typesOfSettingText(listed.value.records[0]?.value) ?? DEFAULT_TYPES;
    return new Map(types.map((type) => [type.code, type] as const));
  })();
  typesAlreadyRead.set(reader, read);
  return read;
}

/** The type an entry names. A code the list does not hold is shown by its code, not hidden. */
export function typeRefOf(types: ReadonlyMap<string, InteractionTypeRef>, code: string): InteractionTypeRef {
  const type = types.get(code);
  // Only the three members of the contract's TypeRef go out; `internalOnly` stays inside the hub.
  return type === undefined ? { code, name: code, retired: false } : { code: type.code, name: type.name, retired: type.retired };
}
