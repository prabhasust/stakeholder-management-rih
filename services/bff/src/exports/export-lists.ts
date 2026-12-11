// F-033 T073 and T075 (FR-030, CR-F033-04; data-model §4.1): the export list registry. A list that may be exported to Excel is one row
// here: its id, its words, the table it reads, the columns it shows in order, the filters it takes, and the query that gives its
// rows. Each column's data class is read from the canonical schema (`x-data-class`), never typed in, so the one rule of what may
// leave the hub (a column of class general or general-personal, FS-ACC-03) is decided by the schema and not by this file.
// Later features register their lists by adding a row here (data-model §4.1).
//
// How the rows are asked for is the same for every list: `queryOf` turns the caller's filters and sort into a store query, as the
// list's own page would, and the export door reads that query as the user (F-006 `exportAllRows`), so scope, level and column
// masking apply before a row reaches this file's callers.
import { loadTableSchema, mergedProperties } from "../../../../packages/canonical-model/schemas";
import type { TableName } from "../../../../packages/canonical-model/types";
import type { ListQuery } from "../../../../connectors/record-store/port";

export interface ExportColumn {
  /** The canonical field the column holds. */
  field: string;
  /** The heading in the workbook. */
  header: string;
  /** From the canonical schema's `x-data-class`. */
  dataClass: string;
}

/** What the caller may say about a list: the contract's `ListQuery`. */
export interface ExportQuery {
  filters?: Record<string, string>;
  search?: string;
  sort?: string;
}

export interface ExportList {
  listId: string;
  title: string;
  table: TableName;
  columns: readonly ExportColumn[];
  /** The canonical fields a caller may filter on. A filter on any other field is refused. */
  filterFields: readonly string[];
  /** Equality filters the list always applies, as its own page does. */
  fixedWhere: Record<string, string | boolean>;
}

/** A list as one row of the registry: field and heading only; the class is added from the schema. */
interface ListDefinition {
  listId: string;
  title: string;
  table: TableName;
  columns: ReadonlyArray<readonly [field: string, header: string]>;
  filterFields?: readonly string[];
  fixedWhere?: Record<string, string | boolean>;
}

const MAX_FILTERS = 10;
const MAX_FILTER_VALUE = 200;
const MAX_SEARCH = 100;

/** Reads a field's data class from the table's canonical schema; a field the schema does not have is an error in this registry. */
function dataClassOf(table: TableName, field: string): string {
  const property = mergedProperties(loadTableSchema(table))[field];
  if (property === undefined) throw new Error(`The export registry names ${table}.${field}, which the canonical schema does not have.`);
  return property["x-data-class"];
}

function listOf(definition: ListDefinition): ExportList {
  return {
    listId: definition.listId, title: definition.title, table: definition.table,
    columns: definition.columns.map(([field, header]) => ({ field, header, dataClass: dataClassOf(definition.table, field) })),
    filterFields: definition.filterFields ?? [],
    fixedWhere: definition.fixedWhere ?? {},
  };
}

const PERSON_COLUMNS = [
  ["id", "Record id"], ["fullName", "Name"], ["positionTitle", "Position"], ["branch", "Branch"], ["workEmail", "Work email"],
  ["workPhone", "Work phone"], ["personStatus", "Status"],
] as const;

/**
 * The nine lists of this feature (data-model §4.1). ASSUMPTION: `stakeholders` is the external people, the government stakeholders
 * the hub exists for, as the answer key's `exports[]` has it; the organisations are not in it. Each list's columns are the ones its
 * page shows; a column above `general-personal` stays in the list so that the About table can name it as left out.
 */
const DEFINITIONS: readonly ListDefinition[] = [
  { listId: "stakeholders", title: "Stakeholders", table: "person", columns: PERSON_COLUMNS, filterFields: ["personStatus", "organisation"], fixedWhere: { personType: "external" } },
  { listId: "organisation-people", title: "People in an organisation", table: "person", columns: PERSON_COLUMNS, filterFields: ["organisation", "personType", "personStatus"] },
  {
    listId: "risks", title: "Risk register", table: "risk",
    columns: [["id", "Record id"], ["title", "Title"], ["rating", "Rating"], ["likelihood", "Likelihood"], ["consequence", "Consequence"], ["status", "Status"], ["escalated", "Escalated"], ["description", "Description"], ["actions", "Actions"]],
    filterFields: ["status", "category", "escalated"],
  },
  {
    listId: "escalated-risks", title: "Escalated risks", table: "risk",
    columns: [["id", "Record id"], ["title", "Title"], ["rating", "Rating"], ["status", "Status"], ["escalatedTo", "Escalated to"], ["escalatedOn", "Escalated on"], ["description", "Description"]],
    filterFields: ["status", "escalatedTo"], fixedWhere: { escalated: true },
  },
  {
    listId: "commitments", title: "Commitments", table: "commitment",
    columns: [["id", "Record id"], ["title", "Title"], ["madeBy", "Made by"], ["dueDate", "Due date"], ["status", "Status"], ["description", "Description"]],
    filterFields: ["status", "madeBy"],
  },
  {
    listId: "capture-inbox", title: "Capture inbox", table: "capture-item",
    columns: [["id", "Record id"], ["sourceType", "Source"], ["sourceTitle", "Title"], ["sourceChangedAt", "Changed"], ["status", "Status"]],
    filterFields: ["status", "sourceType"],
  },
  {
    listId: "removed-interactions", title: "Removed interactions", table: "interaction",
    columns: [["id", "Record id"], ["subject", "Subject"], ["interactionType", "Type"], ["occurredAt", "Occurred"], ["removal", "Removal"], ["summary", "Summary"]],
    filterFields: ["removal", "interactionType"],
  },
  {
    listId: "relationship-priority", title: "Relationship priority", table: "assessment",
    columns: [["id", "Record id"], ["stakeholder", "Stakeholder"], ["assessedOn", "Assessed on"], ["statusRating", "Relationship status"], ["priorityScore", "Priority score"]],
    filterFields: ["statusRating"],
  },
  {
    listId: "migration-batches", title: "Migration batches", table: "migration-batch",
    columns: [["id", "Record id"], ["source", "Source"], ["templateCode", "Template"], ["fileKind", "File kind"], ["sourceName", "File"], ["status", "Status"], ["rowCount", "Rows"], ["createdOn", "Started"]],
    filterFields: ["status", "source"],
  },
];

export const EXPORT_LISTS: readonly ExportList[] = DEFINITIONS.map(listOf);

/** The list with this id, or undefined: a list that is not registered cannot be exported. */
export function exportListOf(listId: string): ExportList | undefined {
  return EXPORT_LISTS.find((list) => list.listId === listId);
}

type Checked<Value> = { ok: true; value: Value } | { ok: false; field: string };

/** The sort the caller asked for: a column's field, or `-field` for the other way round; anything else is refused. */
function sortOf(list: ExportList, sort: string | undefined): Checked<ListQuery["orderBy"]> {
  if (sort === undefined || sort === "") return { ok: true, value: undefined };
  const descending = sort.startsWith("-");
  const field = descending ? sort.slice(1) : sort;
  if (!list.columns.some((column) => column.field === field)) return { ok: false, field: "sort" };
  return { ok: true, value: { field, direction: descending ? "desc" : "asc" } };
}

/** The default order of a list's own page: the first column after the record id, ascending. */
function defaultOrderOf(list: ExportList): NonNullable<ListQuery["orderBy"]> {
  const named = list.columns.find((column) => column.field !== "id");
  return { field: named?.field ?? "id", direction: "asc" };
}

/**
 * The store query for a list and what the caller said about it. A filter the list does not take, a value that is not text of at
 * most 200 characters, more than 10 filters, a search that is not text of at most 100, or a sort that is not a column of the list
 * is refused naming the property (`query.filters`, `query.search`, `query.sort`), never the value.
 */
export function storeQueryOf(list: ExportList, query: ExportQuery | undefined): Checked<ListQuery> {
  const filters = query?.filters ?? {};
  if (typeof filters !== "object" || filters === null || Array.isArray(filters) || Object.keys(filters).length > MAX_FILTERS) return { ok: false, field: "filters" };
  for (const [field, value] of Object.entries(filters)) {
    if (!list.filterFields.includes(field) || typeof value !== "string" || value.length > MAX_FILTER_VALUE) return { ok: false, field: "filters" };
  }
  // The store searches text on interactions only (F-016), so a keyword on any other list is refused rather than ignored.
  if (query?.search !== undefined && (list.table !== "interaction" || typeof query.search !== "string" || query.search.length < 1 || query.search.length > MAX_SEARCH)) return { ok: false, field: "search" };
  const sort = sortOf(list, query?.sort);
  if (!sort.ok) return sort;
  const where: Record<string, string | boolean> = { ...filters, ...list.fixedWhere };
  return {
    ok: true,
    value: {
      where, pageSize: 100, orderBy: sort.value ?? defaultOrderOf(list), includeArchived: false,
      ...(query?.search === undefined ? {} : { textContains: query.search }),
    },
  };
}
