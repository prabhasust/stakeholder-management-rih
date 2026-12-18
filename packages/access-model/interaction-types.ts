// The checks on a new value of the setting `interaction.types` (F-016 CR-F016-02 E; data-model section 1.5; FR-026). Pure.
// The setting is the list of interaction types: a code, a name, whether it is internal only, whether it is active.
// Only the hub administrator may change it; that is decided in `decideSettingsChange`, which calls this check.

/** The key of the setting row that holds the list. */
export const INTERACTION_TYPES_KEY = "interaction.types";
/** The 40 types that fit the setting's 4,000 characters (data-model section 1.5). */
export const MAX_INTERACTION_TYPES = 40;
const MAX_NAME_LENGTH = 60;
/** The same pattern as the `interactionType` field of an interaction. */
const CODE_PATTERN = /^[a-z][a-z0-9-]{0,49}$/;
const MEMBERS = ["code", "name", "internalOnly", "active"];

export type InteractionTypesProblem =
  | "not_a_list" | "too_many_types" | "bad_type" | "name_too_long" | "duplicate_code" | "used_code_removed";

export type InteractionTypesCheck =
  | { kind: "complete" }
  | { kind: "invalid"; problem: InteractionTypesProblem; field?: string };

const invalid = (problem: InteractionTypesProblem, field?: string): InteractionTypesCheck => ({ kind: "invalid", problem, field });

/** Whether one member of the list is exactly {code, name, internalOnly, active} with the right kinds of value. */
function isWellFormed(type: unknown): type is { code: string; name: string; internalOnly: boolean; active: boolean } {
  if (typeof type !== "object" || type === null || Array.isArray(type)) return false;
  const keys = Object.keys(type);
  if (keys.length !== MEMBERS.length || !MEMBERS.every((member) => keys.includes(member))) return false;
  const { code, name, internalOnly, active } = type as Record<string, unknown>;
  return typeof code === "string" && CODE_PATTERN.test(code) && typeof name === "string" && name.length > 0
    && typeof internalOnly === "boolean" && typeof active === "boolean";
}

/**
 * `codesInUse` are the type codes some interaction already holds. A used code may be retired (`active: false`) but
 * never dropped from the list, or the interactions that hold it would name a type that does not exist.
 */
export function checkInteractionTypes(value: unknown, codesInUse: readonly string[]): InteractionTypesCheck {
  if (!Array.isArray(value)) return invalid("not_a_list");
  if (value.length > MAX_INTERACTION_TYPES) return invalid("too_many_types");
  const codes = new Set<string>();
  for (const type of value) {
    if (!isWellFormed(type)) return invalid("bad_type");
    if (type.name.length > MAX_NAME_LENGTH) return invalid("name_too_long", type.code);
    if (codes.has(type.code)) return invalid("duplicate_code", type.code);
    codes.add(type.code);
  }
  const dropped = codesInUse.find((code) => !codes.has(code));
  return dropped === undefined ? { kind: "complete" } : invalid("used_code_removed", dropped);
}
