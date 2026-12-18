// Facts about the tables and columns, read from the contract file the connector also reads, so the
// mock never keeps a second list of columns (FR-030, FR-024, SIM-MCK-01). Used for column security
// (RS-10), the search column rule and the request log's data classes.
import type { OpenApiContract } from "../../connectors/shared/openapi-contract";
import { loadRecordStoreContract } from "../shared/contract-loader";

export type Sensitivity = "general" | "sensitive" | "restricted";

/** The data class of a column that only a user with the column profile may read (FR-024). */
export const OPINION_CLASS = "opinion";
/** The data class of free text that search never matches (CHK018). */
export const RESTRICTED_CLASS = "restricted";

interface ColumnSchema {
  $ref?: string;
  "x-data-class"?: string;
  "x-canonical"?: string;
  /** The column is in the platform's column security profile (F-005 contract). */
  "x-secured"?: boolean;
}

interface SchemaNode {
  allOf?: Array<{ $ref: string }>;
  properties?: Record<string, ColumnSchema>;
  enum?: unknown[];
  "x-enum-keys"?: string[];
  "x-data-class"?: string;
  "x-schema-by-entity-set"?: Record<string, string>;
}

let loadedContract: OpenApiContract | undefined;
const columnsByEntitySet = new Map<string, Record<string, ColumnSchema>>();

/** The contract, read once for the whole process. */
export function recordStoreContract(): OpenApiContract {
  loadedContract ??= loadRecordStoreContract();
  return loadedContract;
}

function schemas(): Record<string, SchemaNode> {
  return recordStoreContract().document.components.schemas as Record<string, SchemaNode>;
}

function nameFromReference(reference: string): string {
  return reference.slice(reference.lastIndexOf("/") + 1);
}

// A table schema is its own properties plus those of the shared parts it lists under `allOf`.
function collectColumns(schemaName: string): Record<string, ColumnSchema> {
  const schema = schemas()[schemaName];
  const inherited = (schema.allOf ?? []).map((part) => collectColumns(nameFromReference(part.$ref)));
  return Object.assign({}, ...inherited, schema.properties);
}

function columnsOf(entitySet: string): Record<string, ColumnSchema> {
  const cached = columnsByEntitySet.get(entitySet);
  if (cached) return cached;
  const schemaName = schemas().Record["x-schema-by-entity-set"]?.[entitySet];
  const columns = schemaName ? collectColumns(schemaName) : {};
  columnsByEntitySet.set(entitySet, columns);
  return columns;
}

/** Whether the contract declares this table. */
export function isKnownEntitySet(entitySet: string): boolean {
  return Object.keys(columnsOf(entitySet)).length > 0;
}

/** The column names the contract declares for a table. */
export function columnNamesOf(entitySet: string): string[] {
  return Object.keys(columnsOf(entitySet));
}

/** The data class of a column, or nothing when the table does not declare it. */
export function columnClass(entitySet: string, column: string): string | undefined {
  const declared = columnsOf(entitySet)[column];
  if (!declared) return undefined;
  const referenced = declared.$ref ? schemas()[nameFromReference(declared.$ref)] : undefined;
  return declared["x-data-class"] ?? referenced?.["x-data-class"];
}

/** The name of the column that holds a record's own id (`x-canonical: id`). */
export function idColumnOf(entitySet: string): string {
  const entry = Object.entries(columnsOf(entitySet)).find(([, column]) => column["x-canonical"] === "id");
  if (!entry) throw new Error(`The contract names no id column for ${entitySet}`);
  return entry[0];
}

// A choice column holds an option number; the contract lists the key for each number.
function choiceKeyOf(schemaName: string, optionValue: unknown): string | undefined {
  const schema = schemas()[schemaName];
  const position = schema.enum?.indexOf(optionValue) ?? -1;
  return position < 0 ? undefined : schema["x-enum-keys"]?.[position];
}

/** The scope key (`network`, `retail-facing`, ...) for a stored option number. */
export function scopeKeyOf(optionValue: unknown): string | undefined {
  return choiceKeyOf("Scope", optionValue);
}

/** The sensitivity key for a stored option number. */
export function sensitivityKeyOf(optionValue: unknown): Sensitivity | undefined {
  return choiceKeyOf("Sensitivity", optionValue) as Sensitivity | undefined;
}

// ----- what the write rules need from the contract (record-rules.ts) -----

/** The contract schema name of a table, for example `Interaction`. */
export function schemaNameOfEntitySet(entitySet: string): string | undefined {
  return schemas().Record["x-schema-by-entity-set"]?.[entitySet];
}

function schemaOf(entitySet: string): SchemaNode & Record<string, unknown> {
  const name = schemaNameOfEntitySet(entitySet);
  if (!name) throw new Error(`The contract has no table ${entitySet}`);
  return schemas()[name] as SchemaNode & Record<string, unknown>;
}

/** How the table gets its scope and sensitivity: `no-parent`, `reference`, `link-stricter` or `child-of:...`. */
export function scopeRuleOf(entitySet: string): string {
  const written = schemaOf(entitySet)["x-scope-rule"] as string;
  // F-045 (record-store-f045-delta.md section 1) writes `own` for a table whose scope is set at create and `parent:<table>`
  // for a child. They mean what `no-parent` and `child-of:<table>` mean, so the rules below read them as those.
  if (written === "own") return "no-parent";
  return written.startsWith("parent:") ? `child-of:${written.slice("parent:".length)}` : written;
}

/** The columns a create must carry, as the contract lists them. */
export function requiredOnCreate(entitySet: string): string[] {
  return (schemaOf(entitySet)["x-required-on-create"] as string[] | undefined) ?? [];
}

/** The columns that together identify a row apart from its id (a Dataverse alternate key); none for most tables. */
export function alternateKeyOf(entitySet: string): string[] {
  return (schemaOf(entitySet)["x-alternate-key"] as string[] | undefined) ?? [];
}

/** F-018 (RS-21): the column naming the only user who may see a row of this table; nothing for any other table. */
export function ownerColumnOf(entitySet: string): string | undefined {
  const name = schemaNameOfEntitySet(entitySet);
  return name ? (schemas()[name] as { "x-owner-column"?: string })["x-owner-column"] : undefined;
}

/** F-035 (RS-37): the columns naming every user a row belongs to, first the one who wrote it; none for any other table. */
export function partyColumnsOfEntitySet(entitySet: string): string[] {
  const name = schemaNameOfEntitySet(entitySet);
  return name ? ((schemas()[name] as { "x-party-columns"?: string[] })["x-party-columns"] ?? []) : [];
}

/**
 * The interaction types the contract names as the defaults (`x-default-types` on `srih_interactiontype`): the list in
 * force while the setting `interaction.types` does not exist (F-016 CR-F016-01 part A).
 */
export function defaultInteractionTypes(): string[] {
  const column = columnsOf("srih_interactions").srih_interactiontype as { "x-default-types"?: string[] } | undefined;
  return column?.["x-default-types"] ?? [];
}

/** True for a column the store sets (the contract marks it read only); a writer may not send it. */
export function isReadOnlyColumn(entitySet: string, column: string): boolean {
  return (columnsOf(entitySet)[column] as { readOnly?: boolean } | undefined)?.readOnly === true;
}

/** The column that holds a canonical field, for example `notes` is `srih_notes`; a lookup's read column. */
export function columnOfCanonical(entitySet: string, canonical: string): string | undefined {
  return Object.entries(columnsOf(entitySet)).find(([name, column]) => column["x-canonical"] === canonical && !name.endsWith("@odata.bind"))?.[0];
}

/** The entity set of a table named canonically (such as `position-version`). */
export function entitySetOfTable(table: string): string | undefined {
  const schemaName = table.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join("");
  const sets = schemas().Record["x-schema-by-entity-set"] ?? {};
  return Object.keys(sets).find((set) => sets[set] === schemaName);
}

/** The canonical table name of an entity set (`srih_positionversions` is `position-version`); the inverse of entitySetOfTable. */
export function tableNameOfEntitySet(entitySet: string): string | undefined {
  const schemaName = schemaNameOfEntitySet(entitySet);
  // `PositionVersion` becomes `position-version`: a hyphen before each capital but the first, then lower case.
  return schemaName?.replace(/(?<!^)([A-Z])/g, "-$1").toLowerCase();
}

/** The store's own table name of an entity set (`srih_positions` is `srih_position`), as an access log entry names the table. */
export function logicalNameOfEntitySet(entitySet: string): string {
  return entitySet.endsWith("ies") ? `${entitySet.slice(0, -3)}y` : entitySet.slice(0, -1);
}

/**
 * The canonical field name of a column with its table, as `access.hiddenFields` names fields (`srih_notes` of
 * `srih_interactions` is `interaction.notes`), or nothing for a column the contract gives no canonical name.
 */
export function canonicalFieldOf(entitySet: string, column: string): string | undefined {
  const canonical = columnsOf(entitySet)[column]?.["x-canonical"];
  // The setting writes the table in camel case (`captureItem.noteText`), not as `capture-item`.
  const table = tableNameOfEntitySet(entitySet)?.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
  return canonical && table ? `${table}.${canonical}` : undefined;
}

/**
 * The canonical fields of every column the contract marks `x-secured`: what the platform's column security profile
 * secures, which the platform match check compares with the hub's `access.hiddenFields` (F-006 FR-037).
 */
export function securedCanonicalFields(): string[] {
  const entitySets = Object.keys(schemas().Record["x-schema-by-entity-set"] ?? {});
  return entitySets.flatMap((entitySet) => Object.entries(columnsOf(entitySet))
    .filter(([, column]) => column["x-secured"] === true)
    .flatMap(([name]) => canonicalFieldOf(entitySet, name) ?? []));
}

function optionOfKey(schemaName: string, key: string): number | undefined {
  const schema = schemas()[schemaName];
  const position = schema["x-enum-keys"]?.indexOf(key) ?? -1;
  return position < 0 ? undefined : (schema.enum?.[position] as number);
}

/** The stored option number of a scope key. */
export function scopeOptionOf(key: string): number | undefined {
  return optionOfKey("Scope", key);
}

/** The stored option number of a sensitivity key. */
export function sensitivityOptionOf(key: string): number | undefined {
  return optionOfKey("Sensitivity", key);
}
