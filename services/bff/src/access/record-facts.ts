// Record facts and masking for AccessControlledRecords (T048, T059; FR-002, FR-003, FR-010; contracts/access-model-port.md
// section 1): plain functions with no state. They name the store's table, pick the fact fields a decision reads, turn a
// stored row into the RecordFacts the access model decides on, and hide the fields a user may not see (FR-010).
import type { RecordFields, StoredRecord } from "../../../../connectors/record-store/port";
import { entitySetOf, vendorColumnOf } from "../../../../connectors/record-store/mapping";
import {
  kindClassOf, opinionFieldsOfCanonicalModel, ownerFieldOf, partyColumnsOf, type RecordFacts, type Scope, type Sensitivity, type UserAccess,
} from "../../../../packages/access-model";
import { TABLE_RULES } from "../../../../packages/canonical-model/table-rules";
import { currentAssignments } from "../register/owners";
import { TABLE_FIELDS, type TableName } from "../../../../packages/canonical-model/types";

/** The fields a decision reads about a record; never a value it shows (port section 1). */
// F-014 CR-F014-04: `personType`, so an internal person's create, edit and delete are refused (directory_owned).
// F-014 CR-F014-06: `verified`, so only an unverified organisation or person can be confirmed.
// F-016 CR-F016-02: `removal`, so a restore is decided by the kind that removed the interaction; `artefact`, so a link
// to another user's draft can be found.
// F-022 CR-F022-01 D: `authors` and `audience` (a version, and a never-approved position's audience), `approver` (a position's named approver).
const FACT_FIELDS = ["scope", "sensitivity", "responsiblePerson", "status", "submittedBy", "personType", "verified", "removal", "artefact", "authors", "audience", "approver", "position"];

/** The store's own table name (`srih_interaction`), which the access model's tables are keyed by. */
export function storeTableOf(table: TableName): string {
  const entitySet = entitySetOf(table);
  if (entitySet.endsWith("ies")) return `${entitySet.slice(0, -3)}y`;
  // F-033: `srih_migrationbatches` is the plural of `srih_migrationbatch`, so a plural in -ches drops its `es`.
  return entitySet.endsWith("ches") ? entitySet.slice(0, -2) : entitySet.slice(0, -1);
}

/** Every field of a table the store can return: the whole record, when the caller names no fields. */
function readableFieldsOf(table: TableName): string[] {
  return (TABLE_FIELDS[table] ?? []).filter((field) => vendorColumnOf(table, field) !== undefined);
}

/** The fact fields one table holds: the store refuses a field a table does not have. */
export function factFieldsOf(table: TableName): string[] {
  const readable = readableFieldsOf(table);
  // F-018: an owner-only table also needs its owner field, or the row would count as nobody's.
  const owner = ownerFieldOf(storeTableOf(table));
  // F-035: a party-only table also needs every party field, and the activity table its `actor`.
  const parties = partyColumnsOf(storeTableOf(table)) ?? [];
  return [...FACT_FIELDS, ...(owner ? [owner] : []), ...parties, ...(table === "activity" ? ["actor"] : [])].filter((field) => readable.includes(field));
}

/** The fields to ask the store for: the caller's (all of them when none are named), plus the facts the decision needs. */
export function withFactFields(table: TableName, fields: readonly string[] | undefined): string[] {
  return [...new Set([...(fields ?? readableFieldsOf(table)), ...factFieldsOf(table)])];
}

/** The facts of one stored or proposed record, as the access model reads them. Missing values stay undefined. */
export function factsOf(table: TableName, record: RecordFields, linkedDraftOwner?: string): RecordFacts {
  const storeTable = storeTableOf(table);
  const text = (value: unknown) => (typeof value === "string" ? value : undefined);
  const kindClass = kindClassOf(storeTable) ?? "technical";
  // A configuration row (a reference value) has no scope or level of its own: it is hub-wide and general, as F-006's
  // settings target is, so the only question left is the role's right (F-014 T035). So is a totals row (F-034 CR-01).
  const configuration = kindClass === "configuration" || kindClass === "totals";
  const ownerField = ownerFieldOf(storeTable);
  const partyFields = partyColumnsOf(storeTable);
  const parties = partyFields?.flatMap((field) => text(record[field]) ?? []);
  return {
    owner: ownerField ? text(record[ownerField]) : undefined,
    // F-035: everyone a party-only row names, and who wrote it (its first party field; an entry's `actor`).
    parties,
    actor: partyFields ? text(record[partyFields[0]]) : table === "activity" ? text(record.actor) : undefined,
    table: storeTable,
    kindClass,
    scope: (text(record.scope) ?? (configuration ? "hub-wide" : undefined)) as Scope | undefined,
    sensitivity: (text(record.sensitivity) ?? (configuration ? "general" : undefined)) as Sensitivity | undefined,
    responsiblePerson: text(record.responsiblePerson),
    submittedBy: text(record.submittedBy),
    status: text(record.status),
    hasParent: false,
    isLink: table === "link",
    personType: text(record.personType),
    // Anything but a stored true or false is "not known", which the confirm grant treats as verified.
    verified: typeof record.verified === "boolean" ? record.verified : undefined,
    removal: record.removal === "archived" || record.removal === "soft-deleted" ? record.removal : undefined,
    linkedDraftOwner,
    // F-022: lists of hub user ids; anything else is "not known", which bars nobody and grants nothing.
    authors: idsOf(record.authors),
    audience: idsOf(record.audience),
    // A position row names its approver in `approver`; a version takes it from its parent (versionFactsOf).
    namedApprover: table === "position" ? text(record.approver) : undefined,
  };
}

function idsOf(value: unknown): readonly string[] | undefined {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string") ? (value as string[]) : undefined;
}

/**
 * F-022 CR-F022-01 H: the facts of a position version. A version has no owner of its own, so every decision on it takes the
 * owner, the named approver and the position's status from the parent position, read as the caller (a parent the caller
 * cannot read means the version is not found, which the caller of this function decides before getting here). The version
 * keeps its own scope, level, status, authors and audience.
 */
export function versionFactsOf(version: RecordFields, parent: RecordFields): RecordFacts {
  const own = factsOf("position-version", version);
  const text = (value: unknown) => (typeof value === "string" ? value : undefined);
  return { ...own, responsiblePerson: text(parent.responsiblePerson), namedApprover: text(parent.approver), positionStatus: text(parent.status), hasParent: true };
}

/** The same facts with the owners of the stakeholders an interaction is linked to (CR-F016-02 C), read as the user. */
export function withLinkedStakeholderOwners(facts: RecordFacts, owners: readonly string[]): RecordFacts {
  return { ...facts, linkedStakeholderOwners: owners };
}

/**
 * F-025 CR-F025-01 A: the same facts with the current owners of an assessment's stakeholder, read as the user. Only a
 * current primary or secondary owner counts (F-014 `currentAssignments`, reused); a `steward` row never does, and an
 * assignment with no internal user names nobody. `assignments` are the stakeholder's rows as the user was allowed to read them.
 */
export function withStakeholderOwners(facts: RecordFacts, assignments: readonly StoredRecord[], now: Date): RecordFacts {
  const current = [...currentAssignments(assignments, "primary-owner", now), ...currentAssignments(assignments, "secondary", now)];
  const owners = current.map((row) => row.internalUser).filter((user): user is string => typeof user === "string");
  return { ...facts, stakeholderOwners: [...new Set(owners)] };
}

/** The facts AM-07 reads: those of any decision, and whether the record takes its scope from a parent. */
export function scopeChangeFactsOf(table: TableName, record: RecordFields): RecordFacts {
  const kind = TABLE_RULES[table].kind;
  // F-015: a role suggestion has a parent (its target record) just as a `child-of` row does.
  return { ...factsOf(table, record), hasParent: kind === "child-of" || kind === "suggestion-stricter" };
}

/** The `table.` prefix of a hidden field (`positionVersion.stance`): the canonical table name in camel case. */
function hiddenFieldPrefixOf(table: TableName): string {
  return `${table.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())}.`;
}

/** The fields of this table hidden from the user (FR-010): none for a holder of the column profile. */
export function hiddenFieldsOf(user: UserAccess, table: TableName): string[] {
  const prefix = hiddenFieldPrefixOf(table);
  return user.hiddenFields.filter((field) => field.startsWith(prefix)).map((field) => field.slice(prefix.length));
}

/** A copy of the row with every hidden field set to null; the value never leaves the BFF. */
export function masked<Row extends RecordFields>(row: Row, hidden: readonly string[]): Row {
  const copy: RecordFields = { ...row };
  for (const field of hidden) if (Object.hasOwn(copy, field)) copy[field] = null;
  return copy as Row;
}

/** The opinion fields of one table (FR-010), as field names without the table prefix. */
export function opinionFieldsOf(table: TableName): string[] {
  const prefix = hiddenFieldPrefixOf(table);
  return opinionFieldsOfCanonicalModel().filter((field) => field.startsWith(prefix)).map((field) => field.slice(prefix.length));
}

/** The opinion fields a returned row shows the user: not hidden from them, and holding a value. Names only. */
export function openedOpinionFieldsOf(user: UserAccess, table: TableName, row: RecordFields): string[] {
  const hidden = hiddenFieldsOf(user, table);
  const opened = opinionFieldsOf(table).filter((field) => !hidden.includes(field) && row[field] !== null && row[field] !== undefined);
  // F-020 (FR-015, data-model 3.1): a log row's `suggestedValue` takes the class of its target field, so the value of the
  // `sentiment` row is an opinion although the column is not one. Reading it is logged like any other opinion field.
  const isSentimentValue = table === "ai-suggestion" && row.field === "sentiment" && row.suggestedValue !== null && row.suggestedValue !== undefined;
  return isSentimentValue && !hidden.includes("suggestedValue") ? [...opened, "suggestedValue"] : opened;
}
