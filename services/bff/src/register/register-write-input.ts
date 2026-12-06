// F-014 (FR-006, FR-007, FR-011; contracts/register-bff.openapi.yaml PersonCreate, PersonChange, OrganisationCreate,
// OrganisationChange, DuplicateCheckRequest): the input limits of the register's write bodies, checked before the store
// is asked anything. A body outside them is refused 400 naming the first property at fault, never its value.
// - Only the contract's properties are taken; any other (a role, an owner field, `verified`) is refused by name.
// - A required text is refused when it is empty or only spaces (FR-007: required fields).
// - Ids are uuids; lists are the contract's enums; texts keep the contract's lengths and patterns.
// What is kept is in the store's field names (data-model "Name mapping"): `organisationStatus` → `status`.
import type { RecordFields } from "../../../../connectors/record-store/port";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// A plain work-email shape: something, one @, a domain with a dot; no spaces (contract `format: email`).
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[0-9 +()-]{3,40}$/;
const TEAM_SCOPES = ["network", "retail-facing"] as const;
const SENSITIVITIES = ["general", "sensitive", "restricted"] as const;
const PERSON_STATUSES = ["active", "moved", "left"] as const;

export type InputCheck<T> = { ok: true; value: T } | { ok: false; field: string };

const refused = (field: string): { ok: false; field: string } => ({ ok: false, field: field.slice(0, 60) });

/** One property's rule: whether a value is allowed. */
type Rule = (value: unknown) => boolean;

const text = (max: number, required = false): Rule => (value) =>
  typeof value === "string" && value.length <= max && (!required || value.trim() !== "");
const uuid: Rule = (value) => typeof value === "string" && UUID.test(value);
const oneOf = (values: readonly string[]): Rule => (value) => typeof value === "string" && values.includes(value);
const email: Rule = (value) => typeof value === "string" && value.length <= 254 && EMAIL.test(value);
const phone: Rule = (value) => typeof value === "string" && PHONE.test(value);

/** Checks a body against its properties' rules, and that each required one is there. */
function checkedBody(
  body: unknown, rules: Readonly<Record<string, Rule>>, required: readonly string[], atLeastOne = false,
): InputCheck<Record<string, unknown>> {
  if (body === null || typeof body !== "object" || Array.isArray(body)) return refused("body");
  const values = body as Record<string, unknown>;
  const unknown = Object.keys(values).find((property) => !(property in rules));
  if (unknown !== undefined) return refused(unknown);
  for (const property of required) if (values[property] === undefined) return refused(property);
  for (const [property, value] of Object.entries(values)) if (!rules[property](value)) return refused(property);
  if (atLeastOne && Object.keys(values).length === 0) return refused("body");
  return { ok: true, value: values };
}

const PERSON_FIELDS: Readonly<Record<string, Rule>> = {
  givenName: text(100), familyName: text(100, true), organisation: uuid, positionTitle: text(200), branch: text(200),
  workEmail: email, workPhone: phone, personStatus: oneOf(PERSON_STATUSES),
};

export interface PersonCreateInput {
  personType: "external" | "internal";
  fields: RecordFields;
  organisation: string;
  scope: typeof TEAM_SCOPES[number];
  sensitivity: typeof SENSITIVITIES[number];
  primaryOwner?: string;
}

/** POST /people: PersonCreate. */
export function personCreateOf(body: unknown): InputCheck<PersonCreateInput> {
  const checked = checkedBody(body, {
    ...PERSON_FIELDS, personType: oneOf(["external", "internal"]), scope: oneOf(TEAM_SCOPES), sensitivity: oneOf(SENSITIVITIES), primaryOwner: uuid,
  }, ["familyName", "organisation", "scope", "sensitivity"]);
  if (!checked.ok) return checked;
  const { personType = "external", scope, sensitivity, primaryOwner, ...rest } = checked.value;
  return {
    ok: true,
    value: {
      personType: personType as PersonCreateInput["personType"], scope: scope as PersonCreateInput["scope"],
      sensitivity: sensitivity as PersonCreateInput["sensitivity"], organisation: String(rest.organisation),
      fields: trimmedTexts(rest), ...(primaryOwner === undefined ? {} : { primaryOwner: String(primaryOwner) }),
    },
  };
}

/** PATCH /people/{id}: PersonChange; only the fields sent change. */
export function personChangeOf(body: unknown): InputCheck<RecordFields> {
  const checked = checkedBody(body, PERSON_FIELDS, [], true);
  return checked.ok ? { ok: true, value: trimmedTexts(checked.value) } : checked;
}

export interface OrganisationCreateInput {
  fields: RecordFields;
  scope: typeof TEAM_SCOPES[number];
  sensitivity: typeof SENSITIVITIES[number];
  primaryOwner?: string;
}

const ORGANISATION_FIELDS: Readonly<Record<string, Rule>> = {
  name: text(200, true), group: uuid, organisationType: uuid, organisationStatus: uuid,
};

/** POST /organisations: OrganisationCreate. */
export function organisationCreateOf(body: unknown): InputCheck<OrganisationCreateInput> {
  const checked = checkedBody(body, {
    ...ORGANISATION_FIELDS, parentOrganisation: uuid, scope: oneOf(TEAM_SCOPES), sensitivity: oneOf(SENSITIVITIES), primaryOwner: uuid,
  }, ["name", "group", "organisationType", "organisationStatus", "scope", "sensitivity"]);
  if (!checked.ok) return checked;
  const { scope, sensitivity, primaryOwner, ...rest } = checked.value;
  return {
    ok: true,
    value: {
      scope: scope as OrganisationCreateInput["scope"], sensitivity: sensitivity as OrganisationCreateInput["sensitivity"],
      fields: storeNamesOf(trimmedTexts(rest)), ...(primaryOwner === undefined ? {} : { primaryOwner: String(primaryOwner) }),
    },
  };
}

/**
 * PATCH /organisations/{id}: OrganisationChange. A move (`parentOrganisation`) and a rename (`name`) are taken by the
 * contract but are T026's (the move dialog and the rename's earlier name); until then they are refused by name.
 */
export function organisationChangeOf(body: unknown, movesAndRenames: boolean): InputCheck<RecordFields> {
  const rules: Record<string, Rule> = { group: uuid, organisationType: uuid, organisationStatus: uuid };
  if (movesAndRenames) {
    rules.name = text(200, true);
    rules.parentOrganisation = (value) => value === null || uuid(value);
  }
  const checked = checkedBody(body, rules, [], true);
  return checked.ok ? { ok: true, value: storeNamesOf(trimmedTexts(checked.value)) } : checked;
}

/** POST /duplicate-check: DuplicateCheckRequest. */
export function duplicateCheckOf(body: unknown): InputCheck<{
  kind: "person" | "organisation"; exceptId?: string; fullName?: string; workEmail?: string; organisation?: string; name?: string;
}> {
  const checked = checkedBody(body, {
    kind: oneOf(["person", "organisation"]), exceptId: uuid, fullName: text(200), workEmail: text(254), organisation: uuid, name: text(200),
  }, ["kind"]);
  if (!checked.ok) return checked;
  return { ok: true, value: checked.value as { kind: "person" | "organisation" } };
}

/** The owner doors' body (contract OwnerRequest): exactly one hub user id, `user`. */
export function ownerRequestOf(body: unknown): InputCheck<{ user: string }> {
  const checked = checkedBody(body, { user: uuid }, ["user"]);
  if (!checked.ok) return checked;
  return { ok: true, value: checked.value as { user: string } };
}

/** Texts are stored without surrounding spaces; nothing else is changed. */
function trimmedTexts(values: Record<string, unknown>): RecordFields {
  return Object.fromEntries(Object.entries(values).map(([field, value]) => [field, typeof value === "string" ? value.trim() : value])) as RecordFields;
}

/** The contract's `organisationStatus` is the store's `status` (data-model "Name mapping"). */
function storeNamesOf(values: RecordFields): RecordFields {
  const { organisationStatus, ...rest } = values as Record<string, unknown>;
  return (organisationStatus === undefined ? rest : { ...rest, status: organisationStatus }) as RecordFields;
}
