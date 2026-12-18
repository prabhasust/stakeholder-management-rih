// The fields each record table offers through F-013's read doors (FR-010 to FR-012; record-door-conventions.md RDC-06,
// the first definition). For each table: the name field shown as `displayName`, the status field, the fields a list
// may filter and sort on, the default order, and the fields search looks in. A table not listed here is not offered
// by the read doors (400 naming `table`). Search looks only in the columns the record store searches (F-005's contract);
// the list here names them so a screen knows what a keyword reaches.
import type { TableName } from "../../../../packages/canonical-model/types";

export type SortOrder = "asc" | "desc";

export interface RecordDoorFields {
  /** The record's name: `displayName` in every RecordView. */
  nameField: string;
  /** The field a status pill shows, when the table has one. */
  statusField?: string;
  filterable: readonly string[];
  sortable: readonly string[];
  /** The list's order when the request names no sort. The record id is always the tie-breaker. */
  defaultSort: { field: string; order: SortOrder };
  searchable: readonly string[];
}

/**
 * The business tables the read doors offer. Issue and commitment are the proving lists (research R-16); their default
 * orders are the ones the framework answer key is built with. Interaction offers `sentiment` for filter and sort so
 * that a user who may see it can use it; for a user who may not, the request is refused naming the field (FR-010).
 */
export const RECORD_DOOR_FIELDS: Partial<Record<TableName, RecordDoorFields>> = {
  issue: {
    nameField: "title", statusField: "status",
    filterable: ["status", "issueType", "category"], sortable: ["title", "status"],
    defaultSort: { field: "title", order: "asc" }, searchable: ["title", "stateOfPlay", "description"],
  },
  commitment: {
    nameField: "title", statusField: "status",
    filterable: ["status"], sortable: ["title", "dueDate"],
    defaultSort: { field: "dueDate", order: "asc" }, searchable: ["title", "description", "closureNote"],
  },
  organisation: {
    nameField: "name", statusField: "status",
    filterable: ["status", "organisationType"], sortable: ["name", "status", "nextReviewDate"],
    defaultSort: { field: "name", order: "asc" }, searchable: ["name"],
  },
  person: {
    nameField: "fullName", statusField: "personStatus",
    filterable: ["personStatus", "personType"], sortable: ["fullName", "familyName", "nextReviewDate"],
    defaultSort: { field: "fullName", order: "asc" },
    // F-014 CR-F014-05 part B: the four work fields the store now searches as well (mocks/record-store/search.ts).
    searchable: ["givenName", "familyName", "fullName", "positionTitle", "branch", "workEmail", "workPhone"],
  },
  // `interactionType` is filtered by its code, and the code comes from the `interaction.types` setting, so no list of
  // codes is assumed here (F-016 CR-F016-04 B). `removal` is in neither list: a removed interaction leaves a list by
  // its state, and F-016's own door lists the removed ones (CR-F016-04 C).
  interaction: {
    nameField: "subject", statusField: "status",
    filterable: ["status", "interactionType", "sentiment"], sortable: ["subject", "occurredAt", "sentiment"],
    defaultSort: { field: "occurredAt", order: "desc" }, searchable: ["subject", "summary", "decisions", "outcomes"],
  },
  risk: {
    nameField: "title", statusField: "status",
    filterable: ["status", "category", "rating"], sortable: ["title", "rating", "status"],
    defaultSort: { field: "title", order: "asc" }, searchable: ["title", "description", "actions"],
  },
  position: {
    nameField: "title", statusField: "status",
    filterable: ["status", "positionType"], sortable: ["title", "status", "nextReviewDate"],
    defaultSort: { field: "title", order: "asc" }, searchable: ["title"],
  },
};

/** The read-door fields of a table, or undefined when the doors do not offer it. */
export function recordDoorFieldsOf(table: string): RecordDoorFields | undefined {
  return Object.hasOwn(RECORD_DOOR_FIELDS, table) ? RECORD_DOOR_FIELDS[table as TableName] : undefined;
}
