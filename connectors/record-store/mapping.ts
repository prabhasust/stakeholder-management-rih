// The field mapping of the record store connector (FR-008, FR-024, SIM-CON-07): the only place where the
// store's column names meet the hub's canonical names. Every other file in this folder uses canonical
// names. The rules are read from the contract file (`x-canonical` names the canonical field of each
// column), so this file holds no second list of columns. mapping.md says the same in words.
import { ALL_TABLE_NAMES, POSITION_RETURN_TABLE_NAMES, type AccessLogEntryRow, type TableName } from "../../packages/canonical-model/types";
import { loadContract } from "./contract";

type Json = Record<string, unknown>;

/** A field the connector refuses to send; it names the field and never its value. */
export class FieldError extends Error {
  public constructor(public readonly fieldName: string, message: string) {
    super(message);
  }
}

interface FieldMapping {
  field: string;
  /** The column a read returns, or the column a filter uses. */
  readColumn?: string;
  /** The column a write sends: the lookup's bind name for a lookup. */
  writeColumn?: string;
  dataClass: string;
  isLookup: boolean;
  /** The contract marks the column `x-secured`: the column security profile guards it, so it reads as null without it. */
  isSecured?: boolean;
  /** For a choice column: the option numbers and the keys the hub uses for them. */
  choice?: { options: unknown[]; keys: string[] };
}

interface TableMapping {
  entitySet: string;
  idColumn: string;
  fields: Map<string, FieldMapping>;
  byReadColumn: Map<string, FieldMapping>;
}

const BIND_SUFFIX = "@odata.bind";
const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A lookup points at a row in another table. Most lookups always point at the same table.
const USER_LOOKUPS = [
  "responsiblePerson", "steward", "hubUser", "approver", "submittedBy", "approvedBy", "assessedBy",
  "escalatedBy", "actedBy", "flaggedBy", "closedBy", "facilitator", "generatedBy", "internalUser", "user", "participant",
  // F-033 (CR-F033-01): who started and signed off a batch, who acted on a row, who spot-checked and who decided.
  "startedBy", "signedOffBy", "stewardActionBy", "spotCheckBy", "decidedBy",
  // F-022 CR-F022-02, CR-F022-11: who retired a position, returned a version, or discarded one.
  "retiredBy", "returnedBy", "discardedBy",
  // F-045 CR-F045-02: who made or removed a watch link, decided a suggestion, recorded a receipt or stored its status.
  "linkedBy", "removedBy", "recordedBy", "statusStoredBy",
];
const LOOKUP_TARGETS: Record<string, string> = {
  group: "srih_stakeholdergroups", parentGroup: "srih_stakeholdergroups", parentOrganisation: "accounts",
  organisation: "accounts", person: "contacts", role: "srih_roles", category: "srih_categories",
  issue: "srih_issues", currentApprovedVersion: "srih_positionversions", position: "srih_positions",
  sourceInteraction: "srih_interactions", briefingPack: "srih_briefingpacks", migrationBatch: "srih_migrationbatches",
  risk: "srih_risks", interaction: "srih_interactions", commitment: "srih_commitments", document: "srih_documents",
  knowledgeSession: "srih_knowledgesessions",
  // F-022: a draft's proposed issue, and the version a return record is about.
  proposedIssue: "srih_issues", positionVersion: "srih_positionversions",
  // F-015 CR-F015-03 A: the person a role suggestion is about.
  suggestedPerson: "contacts",
  // F-045: the watch item a link, decision or receipt is about. (`target` and `link` of a decision are plain ids: they name
  // a person or issue, and a person link or watch link, by `targetKind`.)
  watchItem: "srih_watchitems",
};
// A polymorphic lookup says which table it points at, as `<table>:<id>`.
const POLYMORPHIC_LOOKUPS = ["artefact", "stakeholder"];
const PARENT_TARGET: Partial<Record<TableName, string>> = { topic: "srih_topics", category: "srih_categories" };

// What a search hit's entity name means, and which tables search covers (contract `SearchRequest`).
const SEARCH_ENTITIES: Record<string, TableName> = {
  srih_interaction: "interaction", srih_commitment: "commitment", srih_issue: "issue", srih_risk: "risk",
  contact: "person", account: "organisation", srih_position: "position",
};

let contract: ReturnType<typeof loadContract> | undefined;
const mappings = new Map<TableName, TableMapping>();

function theContract() {
  contract ??= loadContract();
  return contract;
}

function schemas(): Record<string, Json> {
  return theContract().document.components.schemas as Record<string, Json>;
}

const schemaNameOf = (table: TableName): string => table.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join("");
const nameFromReference = (reference: string): string => reference.slice(reference.lastIndexOf("/") + 1);

function collectColumns(schemaName: string): Record<string, Json> {
  const schema = schemas()[schemaName];
  const inherited = ((schema.allOf ?? []) as Array<{ $ref: string }>).map((part) => collectColumns(nameFromReference(part.$ref)));
  return Object.assign({}, ...inherited, schema.properties as Record<string, Json>);
}

function referencedSchema(column: Json): Json | undefined {
  return typeof column.$ref === "string" ? schemas()[nameFromReference(column.$ref)] : undefined;
}

function buildMapping(table: TableName): TableMapping {
  const entitySets = (schemas().Record["x-schema-by-entity-set"] ?? {}) as Record<string, string>;
  const entitySet = Object.keys(entitySets).find((set) => entitySets[set] === schemaNameOf(table));
  if (!entitySet) throw new Error(`The contract has no table for ${table}`);

  const fields = new Map<string, FieldMapping>();
  for (const [column, declared] of Object.entries(collectColumns(schemaNameOf(table)))) {
    const field = declared["x-canonical"] as string | undefined;
    if (!field) continue;
    const referenced = referencedSchema(declared);
    const mapping = fields.get(field) ?? { field, dataClass: "general", isLookup: false };
    mapping.dataClass = (declared["x-data-class"] ?? referenced?.["x-data-class"] ?? mapping.dataClass) as string;
    if (declared["x-secured"] === true) mapping.isSecured = true;
    if (referenced?.["x-enum-keys"]) mapping.choice = { options: referenced.enum as unknown[], keys: referenced["x-enum-keys"] as string[] };
    if (column.endsWith(BIND_SUFFIX)) {
      mapping.writeColumn = column;
      mapping.isLookup = true;
    } else {
      mapping.readColumn = column;
      if (declared.readOnly !== true && field !== "id") mapping.writeColumn = column;
    }
    fields.set(field, mapping);
  }

  const byReadColumn = new Map<string, FieldMapping>();
  for (const mapping of fields.values()) if (mapping.readColumn) byReadColumn.set(mapping.readColumn, mapping);
  return { entitySet, idColumn: fields.get("id")?.readColumn as string, fields, byReadColumn };
}

function mappingOf(table: TableName): TableMapping {
  let mapping = mappings.get(table);
  if (!mapping) {
    mapping = buildMapping(table);
    mappings.set(table, mapping);
  }
  return mapping;
}

function fieldMappingOf(table: TableName, field: string): FieldMapping {
  const mapping = mappingOf(table).fields.get(field);
  if (!mapping) throw new FieldError(field, `${table} has no field ${field}`);
  return mapping;
}

/** Whether the name is one of the 36 tables the port knows: FS section 5.2's 25, F-023's three, F-008's and F-018's four. */
export function isTableName(name: unknown): name is TableName {
  return typeof name === "string" && (ALL_TABLE_NAMES as readonly string[]).includes(name);
}

// ----- F-006: the access log and the count-only read (record-store-access.openapi.yaml) -----

/** The access log's address word. It is not in ALL_TABLE_NAMES: no user operation reads or writes it. */
export const ACCESS_LOG_ENTITY_SET = "srih_accesslogentries";

/**
 * The create body of an access log entry: each canonical field becomes its column, which is `srih_` and the field
 * name in lower case, as the overlay declares; the entry's id is `srih_accesslogentryid`. Empty fields are not sent,
 * and the connector's contract check refuses any column the overlay does not declare.
 */
export function accessLogBodyOf(entry: Record<string, unknown>): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const [field, value] of Object.entries(entry)) {
    if (value === undefined) continue;
    body[field === "id" ? "srih_accesslogentryid" : `srih_${field.toLowerCase()}`] = value;
  }
  return body;
}

// The compliance reviewer's list of entries (T087; RS-15, record-store-access.openapi.yaml listAccessLogEntries).
// The `$filter` is built from checked values only, so nothing a caller sends can change its shape; a stored row is
// turned back into the canonical entry (`srih_<field>` columns, `createdon` the time, `_createdby_value` the writer).
const LOG_TABLE_PATTERN = /^[a-z][a-z0-9_]{0,63}$/;
const LOG_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** An OData date-time literal in UTC, as the store sends `createdon`. */
const LOG_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
/** The canonical fields of an entry; each is stored as `srih_` and its name in lower case (as accessLogBodyOf writes it). */
const LOG_ENTRY_FIELDS: ReadonlyArray<keyof AccessLogEntryRow> = [
  "actingUser", "requestId", "action", "outcome", "receipt", "recordTable", "recordIds", "recordCount", "partNumber",
  "partCount", "page", "documentsHeld", "fieldNames", "settingKey", "oldValue", "newValue", "oldValueHash", "newValueHash", "oldScope", "newScope",
  "oldSensitivity", "newSensitivity", "childrenReset", "linksReset", "queryRecord", "queryFrom", "queryTo",
  "entriesReturned", "detail",
];

function checkedLogValue(value: string | undefined, pattern: RegExp, fieldName: string): string | undefined {
  if (value === undefined) return undefined;
  if (!pattern.test(value)) throw new FieldError(fieldName, `${fieldName} is not in the accepted form`);
  return value;
}

/** A UTC time literal for the filter; any ISO 8601 time with an offset is turned into UTC first. */
function utcTimeOf(value: string | undefined, fieldName: string): string | undefined {
  if (value === undefined) return undefined;
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) throw new FieldError(fieldName, `${fieldName} is not a date-time`);
  return checkedLogValue(new Date(parsed).toISOString(), LOG_TIME_PATTERN, fieldName);
}

/** The `$filter` of a list query, or undefined for no filter. Throws FieldError naming a value outside its form. */
// The filter parts of port.ts's AccessLogListQuery, named here so this file does not import port.ts (which imports it).
export function accessLogFilterOf(query: { recordTable?: string; recordId?: string; from?: string; to?: string }): string | undefined {
  const table = checkedLogValue(query.recordTable, LOG_TABLE_PATTERN, "recordTable");
  const id = checkedLogValue(query.recordId, LOG_ID_PATTERN, "recordId");
  const from = utcTimeOf(query.from, "from");
  const to = utcTimeOf(query.to, "to");
  const terms = [
    ...(table === undefined ? [] : [`srih_recordtable eq '${table}'`]),
    ...(id === undefined ? [] : [`contains(srih_recordids,'${id}')`]),
    ...(from === undefined ? [] : [`createdon ge ${from}`]),
    ...(to === undefined ? [] : [`createdon lt ${to}`]),
  ];
  return terms.length === 0 ? undefined : terms.join(" and ");
}

/** The list's order: oldest entry first, by the time the store set. */
export const ACCESS_LOG_ORDER = "createdon asc";

/**
 * A stored row split into the columns the BFF wrote (checked against the overlay's create schema) and whether the two
 * columns the store sets hold a date-time and a uuid. ASSUMPTION (contract gap): the overlay's AccessLogEntryRow is
 * AccessLogEntryCreate (additionalProperties false) plus these two columns, so no stored row can pass it as written.
 */
export function splitStoredLogRow(row: Record<string, unknown>): { created: Record<string, unknown>; storeColumnsValid: boolean } {
  const { createdon, _createdby_value: writer, ...created } = row;
  const storeColumnsValid = typeof createdon === "string" && !Number.isNaN(Date.parse(createdon))
    && typeof writer === "string" && LOG_ID_PATTERN.test(writer.toLowerCase());
  return { created, storeColumnsValid };
}

/** A stored row as the canonical entry. Columns the entry does not name are left out. */
export function accessLogEntryOfRow(row: Record<string, unknown>): AccessLogEntryRow {
  const entry: Record<string, unknown> = { id: row.srih_accesslogentryid, time: row.createdon, writer: row._createdby_value };
  for (const field of LOG_ENTRY_FIELDS) {
    const value = row[`srih_${field.toLowerCase()}`];
    if (value !== undefined && value !== null) entry[field] = value;
  }
  return entry as AccessLogEntryRow;
}

/** The only filter the count-only read sends: one scope and one sensitivity (R-12). The caller checks both values. */
export function countFilterOf(scope: string, sensitivity: string): string {
  return `srih_scope eq '${scope}' and srih_sensitivity eq '${sensitivity}'`;
}

/** The bound action that moves a no-parent record, its children and its links in one step (RS-14). */
export const SCOPE_CHANGE_ACTION = "Microsoft.Dynamics.CRM.srih_ChangeScopeAndSensitivity";

/** F-022's three actions bound to a position (contracts/record-store-f022.openapi.yaml). */
export const POSITION_ACTION_PREFIX = "Microsoft.Dynamics.CRM";
export const POSITION_ACTIONS = {
  openVersionState: `${POSITION_ACTION_PREFIX}.srih_PositionOpenVersionState`,
  discardOpenDraft: `${POSITION_ACTION_PREFIX}.srih_DiscardOpenDraft`,
  changePositionState: `${POSITION_ACTION_PREFIX}.srih_ChangePositionState`,
} as const;

/**
 * The tables whose rules (RS-38 to RS-44 in the mock; the plan's RS-20 to RS-26) exist in the records mock only. Outside simulated
 * mode every port operation on one of them is `unavailable` with no store call (record-store-delta.md section 4, P18, IA-19).
 */
const SIMULATED_ONLY_TABLES: readonly TableName[] = [
  "position", "position-version", "position-return", "issue-interaction",
  // F-045 CR-F045-02 (DEC-F005-02): the five watch tables exist in the records mock only until the real solution holds them.
  "watch-item", "watch-item-issue", "watch-decision", "watch-receipt", "watch-read-position",
];

export function isSimulatedOnlyTable(table: unknown): boolean {
  return SIMULATED_ONLY_TABLES.includes(table as TableName);
}

/**
 * Whether a filter value points at a position: a polymorphic lookup is written `<table>:<id>`, so a person's link list for a
 * position names it as `position:<id>`.
 */
export function pointsAtPosition(value: unknown): boolean {
  return typeof value === "string" && value.startsWith("position:");
}

/** The Web API address word of a table, such as `srih_interactions`. */
export function entitySetOf(table: TableName): string {
  return mappingOf(table).entitySet;
}

export function tableOfEntitySet(entitySet: string): TableName {
  const table = [...ALL_TABLE_NAMES, ...POSITION_RETURN_TABLE_NAMES].find((name) => mappingOf(name).entitySet === entitySet);
  if (!table) throw new Error(`No table is held in ${entitySet}`);
  return table;
}

/** The column a read returns for a canonical field, or nothing when the table has no such field. */
export function vendorColumnOf(table: TableName, field: string): string | undefined {
  return mappingOf(table).fields.get(field)?.readColumn;
}

/** The data class of a field: one of the seven, or `by-target-field`. */
export function classOf(table: TableName, field: string): string {
  return fieldMappingOf(table, field).dataClass;
}

/** The class of a field the table declares, or undefined for a name it does not know (such a field has no class). */
export function knownClassOf(table: TableName, field: string): string | undefined {
  return mappingOf(table).fields.get(field)?.dataClass;
}

// F-020 CR-F020-01 (data-model 3.1): the class of an AI suggestion's value, fixed for each target field. Every capture-item
// field the AI proposes is restricted (as `proposedSummaryAndFields` is) except sentiment, which is an opinion.
const SUGGESTED_VALUE_CLASSES: Record<string, string> = {
  "capture-item:sentiment": "opinion",
  "interaction:sentiment": "opinion",
  "interaction:summary": "sensitive",
  "interaction:topics": "general-personal",
  "interaction:organisations": "general-personal",
  "link:people": "general-personal",
  "link:roles": "general-personal",
  "commitment:deadlines": "general",
};
const CAPTURE_ITEM_FIELDS = ["summary", "topics", "people", "organisations", "roles", "deadlines"];

/**
 * The class of the value of an AI suggestion about `field` of a record in `targetTable`, or nothing for a pair the
 * model does not list. A caller that gets nothing must not store the value: it has no class to be filtered by.
 */
export function suggestedValueClassOf(targetTable: string, field: string): string | undefined {
  const listed = SUGGESTED_VALUE_CLASSES[`${targetTable}:${field}`];
  if (listed) return listed;
  return targetTable === "capture-item" && CAPTURE_ITEM_FIELDS.includes(field) ? "restricted" : undefined;
}

/** True when the table has the field and a caller may send it. */
export function isWritableField(table: TableName, field: string): boolean {
  return mappingOf(table).fields.get(field)?.writeColumn !== undefined;
}

function decode(mapping: FieldMapping, value: unknown): unknown {
  if (!mapping.choice || value === null || value === undefined) return value;
  const key = mapping.choice.keys[mapping.choice.options.indexOf(value)];
  if (key === undefined) throw new Error(`${mapping.field} holds an option the contract does not list`);
  return key;
}

/** A store row as canonical fields. A column the table does not map is left out. */
export function fromRow(table: TableName, row: Json): Json {
  const { byReadColumn } = mappingOf(table);
  const record: Json = {};
  for (const [column, value] of Object.entries(row)) {
    const mapping = byReadColumn.get(column);
    if (mapping) record[mapping.field] = decode(mapping, value);
  }
  return record;
}

/**
 * The row without its secured columns that read as null. A user without the column profile gets null for
 * a secured column (RS-10), which the contract's text allows but its column schemas do not list, so the
 * contract check is made on the row without them and the null is kept in the record the caller gets.
 * Secured means the contract marks the column `x-secured` (every opinion column, and issue description since
 * CR-F013-06), or its class follows another field's.
 */
export function withoutSecuredNulls(table: TableName, row: Json): Json {
  const { byReadColumn } = mappingOf(table);
  const kept: Json = {};
  for (const [column, value] of Object.entries(row)) {
    const mapping = byReadColumn.get(column);
    const dataClass = mapping?.dataClass;
    const isSecured = mapping?.isSecured === true || dataClass === "opinion" || dataClass === "by-target-field";
    if (!(isSecured && value === null)) kept[column] = value;
  }
  return kept;
}

function lookupAddress(table: TableName, field: string, value: unknown): string {
  const text = String(value);
  if (POLYMORPHIC_LOOKUPS.includes(field)) {
    const [targetTable, id] = text.split(":");
    if (!isTableName(targetTable) || !id) throw new FieldError(field, `${field} must be written as <table>:<id>`);
    return `/${entitySetOf(targetTable)}(${id})`;
  }
  const target = field === "parent" ? PARENT_TARGET[table] : USER_LOOKUPS.includes(field) ? "systemusers" : LOOKUP_TARGETS[field];
  if (!target) throw new FieldError(field, `${table}.${field} has no lookup target`);
  return `/${target}(${text})`;
}

function encode(table: TableName, mapping: FieldMapping, value: unknown): unknown {
  // A list for one lookup is passed on as it is, so the store's own rule refuses it (a link has one role).
  if (mapping.isLookup && Array.isArray(value)) return value.map((entry) => lookupAddress(table, mapping.field, entry));
  if (mapping.isLookup) return value === null ? null : lookupAddress(table, mapping.field, value);
  if (!mapping.choice || value === null) return value;
  const option = mapping.choice.options[mapping.choice.keys.indexOf(String(value))];
  if (option === undefined) throw new FieldError(mapping.field, `${mapping.field} is not one of the values the store accepts`);
  return option;
}

/** The body of a create or change. A field the table lacks or the store sets is refused. */
export function toWriteBody(table: TableName, fields: Json): Json {
  const body: Json = {};
  for (const [field, value] of Object.entries(fields)) {
    const mapping = fieldMappingOf(table, field);
    if (!mapping.writeColumn) throw new FieldError(field, `${table}.${field} is set by the store and cannot be written`);
    body[mapping.writeColumn] = encode(table, mapping, value);
  }
  return body;
}

/** The `$select` value for the chosen canonical fields; the id is always included. */
export function selectOf(table: TableName, fields: readonly string[]): string {
  const { idColumn } = mappingOf(table);
  const columns = fields.map((field) => {
    const column = fieldMappingOf(table, field).readColumn;
    if (!column) throw new Error(`${table}.${field} cannot be read`);
    return column;
  });
  return [...new Set([idColumn, ...columns])].join(",");
}

/**
 * Whether a value can stand in an `eq` term for the field: a lookup takes only an id and a choice only one of its
 * declared keys, because both are written without quotes. Any other value is quoted as text. Without this rule a
 * lookup value could carry query syntax into the store's `$filter`, and an unknown choice key became `undefined`
 * (F-013 PR feedback 1, B3).
 */
function acceptsValue(mapping: FieldMapping, value: unknown): boolean {
  if (mapping.isLookup) return typeof value === "string" && ID_PATTERN.test(value);
  if (mapping.choice) return mapping.choice.keys.includes(String(value));
  return true;
}

/** Whether a filter value is taken for the table's field; the list door asks this before the store is asked. */
export function isFilterValueAccepted(table: TableName, field: string, value: unknown): boolean {
  const mapping = mappingOf(table).fields.get(field);
  return mapping !== undefined && acceptsValue(mapping, value);
}

function literalOf(mapping: FieldMapping, value: unknown): string {
  if (!acceptsValue(mapping, value)) throw new FieldError(mapping.field, `${mapping.field} cannot be compared with that value`);
  if (mapping.choice) return String(mapping.choice.options[mapping.choice.keys.indexOf(String(value))]);
  // An id is written without quotes; any other text is quoted, with a quote inside doubled.
  if (typeof value === "string" && !mapping.isLookup && !ID_PATTERN.test(value)) return `'${value.replaceAll("'", "''")}'`;
  return String(value);
}

/** One `eq` term of a `$filter` for a canonical field and value. Throws FieldError for a value the field refuses. */
export function equalsTerm(table: TableName, field: string, value: unknown): string {
  const mapping = fieldMappingOf(table, field);
  if (!mapping.readColumn) throw new Error(`${table}.${field} cannot be filtered`);
  return `${mapping.readColumn} eq ${literalOf(mapping, value)}`;
}

/** The filter term for "has a link whose role is this role" (FR-019). */
export function hasRoleTerm(roleId: string): string {
  const roleColumn = fieldMappingOf("link", "role").readColumn as string;
  return `${entitySetOf("link")}/any(l:l/${roleColumn} eq ${roleId})`;
}

/** The filter term that keeps archived records as well as active ones (RS-12). */
export function includeArchivedTerm(): string {
  const stateColumn = fieldMappingOf("interaction", "state").readColumn as string;
  return `(${stateColumn} eq 0 or ${stateColumn} eq 1)`;
}

/** The value a write sets to archive a record. */
export function archiveBody(table: TableName): Json {
  return toWriteBody(table, { state: "archived" });
}

/** The tables whose removal is written with `state`, so a restore clears it in the same update (RS-12). */
const TABLES_WITH_REMOVAL: readonly TableName[] = ["interaction", "commitment", "document"];

/**
 * The value a write sets to restore a removed interaction (F-016 CR-F016-01 part B) or commitment (F-021 CR-F021-01
 * part D): active again, with `removal` cleared in the same update. Any other table is sent the state alone, and the
 * store refuses it (RS-12).
 */
export function restoreBody(table: TableName): Json {
  return toWriteBody(table, TABLES_WITH_REMOVAL.includes(table) ? { state: "active", removal: null } : { state: "active" });
}

/** The canonical field a column belongs to, for a refusal that names a column (`SRIH:<rule>:<column>`). */
export function fieldOfColumn(table: TableName, column: string): string | undefined {
  const base = column.replace(BIND_SUFFIX, "");
  for (const mapping of mappingOf(table).fields.values()) {
    const candidates = [mapping.readColumn, mapping.writeColumn, mapping.writeColumn?.replace(BIND_SUFFIX, ""), `_${base}_value`];
    if (candidates.includes(column) || (mapping.readColumn === `_${base}_value`)) return mapping.field;
  }
  return undefined;
}

// ----- many-to-many relationships -----

const ASSOCIATIONS: Record<string, { table: TableName; navigation: string; targetSet: string }> = {
  topics: { table: "interaction", navigation: "srih_interaction_topic", targetSet: "srih_topics" },
  documents: { table: "interaction", navigation: "srih_interaction_document", targetSet: "srih_documents" },
  // F-024 CR-F024-01 part C: a document's topics, on the same footing as an interaction's.
  documentTopics: { table: "document", navigation: "srih_document_topic", targetSet: "srih_topics" },
  consulted: { table: "commitment", navigation: "srih_commitment_consulted", targetSet: "contacts" },
  informed: { table: "commitment", navigation: "srih_commitment_informed", targetSet: "contacts" },
};

/** The relationship's address word and the address of the record to attach, or nothing if the table lacks it. */
export function associationOf(table: TableName, relationship: string, targetId: string): { navigation: string; targetPath: string } | undefined {
  const association = ASSOCIATIONS[relationship];
  if (!association || association.table !== table) return undefined;
  return { navigation: association.navigation, targetPath: `/${association.targetSet}(${targetId})` };
}

/** The address word of a relationship and the table it leads to (an interaction's topics lead to `topic`), or nothing if the table lacks it. */
export function relatedOf(table: TableName, relationship: string): { navigation: string; relatedTable: TableName } | undefined {
  const association = ASSOCIATIONS[relationship];
  if (!association || association.table !== table) return undefined;
  return { navigation: association.navigation, relatedTable: tableOfEntitySet(association.targetSet) };
}

/** The topics relationship of the tables that have one, and the word it is asked for by (`topics`, or `documentTopics`). */
const TOPICS_RELATIONSHIP_OF: Partial<Record<TableName, string>> = { interaction: "topics", document: "documentTopics" };

/** The address word of a table's topics, or nothing when the table has none (only interactions and documents do). */
export function topicsNavigationOf(table: TableName): string | undefined {
  const relationship = TOPICS_RELATIONSHIP_OF[table];
  return relationship === undefined ? undefined : ASSOCIATIONS[relationship].navigation;
}

/** The relationship word of a table's topics, for `associationOf`. */
export function topicsRelationshipOf(table: TableName): string | undefined {
  return TOPICS_RELATIONSHIP_OF[table];
}

// ----- change history (the audit rows) -----

export interface ChangeHistoryEntry {
  action: "create" | "change" | "archive";
  by: string;
  at: string;
}

// The mock's action numbers; the real ones are a [Confirm] item (DEC-F005-15).
const AUDIT_ACTIONS: Record<number, ChangeHistoryEntry["action"]> = { 1: "create", 2: "change", 4: "archive" };
const AUDIT_COLUMNS = "auditid,action,createdon,_userid_value,_objectid_value";

export const AUDIT_SELECT = AUDIT_COLUMNS;

export function auditFilterOf(id: string): string {
  return `_objectid_value eq ${id}`;
}

/** An audit row as a change-history entry. A row for an action the hub does not show is left out. */
export function toHistoryEntry(row: Json): ChangeHistoryEntry | undefined {
  const action = AUDIT_ACTIONS[row.action as number];
  return action ? { action, by: row._userid_value as string, at: row.createdon as string } : undefined;
}

// ----- F-014 CR-F014-01: history values, In, Above and Under, organisation defaults -----

/** One audited column's earlier and new value, by canonical field (DEC-F014-13). */
export interface ChangedValue {
  field: string;
  earlier: unknown;
  new: unknown;
}

/** A history entry with the values of the audited columns it changed. Given to the audit call context only (RS-19). */
export interface AuditedChangeHistoryEntry extends ChangeHistoryEntry {
  changes: ChangedValue[];
}

/** The audit columns with `changedata`, which only the audit identity is sent (RS-19). */
export const AUDIT_SELECT_WITH_VALUES = `${AUDIT_COLUMNS},changedata`;

/** A stored value of one column as the canonical value, so an option number reads as its key. */
function canonicalValueOf(table: TableName, column: string, value: unknown): unknown {
  const mapping = mappingOf(table).byReadColumn.get(column);
  return mapping ? decode(mapping, value) : value;
}

/**
 * An audit row with its values as a history entry. `changedata` is `{"changedAttributes":[{logicalName, oldValue,
 * newValue}]}`; a column the table does not map is left out, and text that cannot be read is refused as bad data.
 */
export function toAuditedHistoryEntry(table: TableName, row: Json): AuditedChangeHistoryEntry | undefined {
  const entry = toHistoryEntry(row);
  if (!entry) return undefined;
  let parsed: unknown;
  try {
    parsed = typeof row.changedata === "string" ? JSON.parse(row.changedata) : { changedAttributes: [] };
  } catch {
    throw new FieldError("changes", "changedata is not JSON");
  }
  const attributes = (parsed as { changedAttributes?: unknown }).changedAttributes;
  if (!Array.isArray(attributes)) throw new FieldError("changes", "changedata holds no changedAttributes list");
  const changes = (attributes as Json[]).flatMap((attribute): ChangedValue[] => {
    const column = String(attribute.logicalName);
    const field = fieldOfColumn(table, column);
    return field ? [{ field, earlier: canonicalValueOf(table, column, attribute.oldValue), new: canonicalValueOf(table, column, attribute.newValue) }] : [];
  });
  return { ...entry, changes };
}

/** The most values one `whereIn` may name (CR-F014-01 F). */
export const MAX_WHERE_IN_VALUES = 100;

/** `Microsoft.Dynamics.CRM.In` for a canonical field and 1 to 100 values; each value is checked as an `eq` value is. */
export function inTerm(table: TableName, field: string, values: readonly unknown[]): string {
  const mapping = fieldMappingOf(table, field);
  if (!mapping.readColumn) throw new FieldError(field, `${table}.${field} cannot be filtered`);
  if (!Array.isArray(values) || values.length < 1 || values.length > MAX_WHERE_IN_VALUES) {
    throw new FieldError("whereIn", `whereIn takes 1 to ${MAX_WHERE_IN_VALUES} values`);
  }
  const literals = values.map((value) => {
    if (!acceptsValue(mapping, value)) throw new FieldError(field, `${field} cannot be compared with that value`);
    const text = mapping.choice ? String(mapping.choice.options[mapping.choice.keys.indexOf(String(value))]) : String(value);
    return `'${text.replaceAll("'", "''")}'`;
  });
  return `Microsoft.Dynamics.CRM.In(PropertyName='${mapping.readColumn}',PropertyValues=[${literals.join(",")}])`;
}

/** `Microsoft.Dynamics.CRM.Above` or `Under` an organisation (FR-020, FR-024). The id is checked before it is sent. */
export function hierarchyTerm(direction: "Above" | "Under", organisationId: string): string {
  if (typeof organisationId !== "string" || !ID_PATTERN.test(organisationId)) throw new FieldError("id", "the organisation id is not an id");
  return `Microsoft.Dynamics.CRM.${direction}(PropertyName='${idColumnOfTable("organisation")}',PropertyValue='${organisationId}')`;
}

/**
 * F-014 CR-F014-01 D: an organisation stored before `verified` existed reads as verified, when `verified` was asked
 * for. A person is left as stored.
 */
export function withStoredDefaults(table: TableName, fields: readonly string[], record: Json): Json {
  if (table !== "organisation" || !fields.includes("verified")) return record;
  return record.verified === undefined || record.verified === null ? { ...record, verified: true } : record;
}

/** Whether a value is a record id: a change set names only ids it made or read. */
export function isRecordId(value: unknown): value is string {
  return typeof value === "string" && ID_PATTERN.test(value);
}

// ----- search -----

/** The search request's `entities` text: the seven tables search covers. */
export function searchEntities(): string {
  return JSON.stringify(Object.keys(SEARCH_ENTITIES));
}

/**
 * F-013 CR-F013-01: the `entities` text for chosen tables, each with the columns of the chosen fields. A table that
 * search does not cover, or a field the table lacks, throws a FieldError naming `tables` or `fields`.
 */
export function searchEntitiesFor(tables: readonly TableName[], fields: readonly string[] | undefined): string {
  return JSON.stringify(tables.map((table) => {
    const name = Object.keys(SEARCH_ENTITIES).find((entityName) => SEARCH_ENTITIES[entityName] === table);
    if (!name) throw new FieldError("tables", `${table} is not searched`);
    if (fields === undefined) return { name };
    const selectColumns = fields.map((field) => {
      const column = vendorColumnOf(table, field);
      if (!column) throw new FieldError("fields", `${table}.${field} cannot be read`);
      return column;
    });
    return { name, selectColumns };
  }));
}

/** The column of a table's record id, which every sort ends with (F-013 CR-F013-01). */
export function idColumnOfTable(table: TableName): string {
  return mappingOf(table).idColumn;
}

export function tableOfEntityName(entityName: string): TableName | undefined {
  return SEARCH_ENTITIES[entityName];
}

/** The one value a search hit shows: its name, title, subject or full name. */
export function displayOf(attributes: Json): string {
  const shown = attributes.fullname ?? attributes.name ?? attributes.srih_subject ?? attributes.srih_title;
  return typeof shown === "string" ? shown : "";
}

// ----- list replies -----

/** The id of a change-feed entry that only says a record was removed from the view (an archive). */
export function idOfDeletedEntry(entry: Json): string | undefined {
  return typeof entry.id === "string" && typeof entry.reason === "string" ? entry.id : undefined;
}

/** The contract schema a record of this table must fit. */
export function schemaNameFor(table: TableName): string {
  return schemaNameOf(table);
}
