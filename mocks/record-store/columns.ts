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
