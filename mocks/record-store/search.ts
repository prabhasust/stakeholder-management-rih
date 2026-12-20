// Keyword search of the records mock (FR-002, FR-029, FR-030, NFR-DAT-10, CHK018 option A).
// It matches the name, title and subject columns and free text of class `general` or `sensitive`,
// and nothing else: never a field the seeded `access.hiddenFields` names (RS-10 as changed by F-006), never
// `restricted` free text, never an archived record.
// It returns only records the caller may see, and `Count` counts only those (RS-09, T-ACC-06).
import type { SeededHubUser } from "../shared/persona";
import { canSeeRow, isColumnHiddenFrom, isHiddenField } from "./access-rules";
import { columnClass, RESTRICTED_CLASS } from "./columns";
import { isAnotherUsersDraft } from "./draft-rule";
import { isHiddenByAudience } from "./position-audience";
import { accessOf, ARCHIVED_STATE, type RecordStore, type StoredRow } from "./store";

export const MAX_SEARCH_RESULTS = 100;

// The columns each table is searched on (the contract's description of `searchRecords`).
const SEARCHED_COLUMNS: Record<string, string[]> = {
  srih_interactions: ["srih_subject", "srih_summary", "srih_decisions", "srih_outcomes"],
  srih_commitments: ["srih_title", "srih_description", "srih_closurenote"],
  srih_issues: ["srih_title", "srih_stateofplay", "srih_description"],
  srih_risks: ["srih_title", "srih_description", "srih_actions"],
  // F-014 CR-F014-05 part B (FR-001): a person is also found by position title, branch, work email and work phone.
  contacts: ["firstname", "lastname", "fullname", "jobtitle", "srih_branch", "emailaddress1", "telephone1"],
  accounts: ["name"],
  srih_positions: ["srih_title"],
  // F-022: a version's wording and its proposed title, so a user in an open version's audience finds the position by either (RS-38).
  srih_positionversions: ["srih_body", "srih_proposedtitle"],
};

// The one column a hit carries; the caller reads the record by id for anything more.
const DISPLAY_COLUMN: Record<string, string> = {
  srih_interactions: "srih_subject",
  srih_commitments: "srih_title",
  srih_issues: "srih_title",
  srih_risks: "srih_title",
  contacts: "fullname",
  accounts: "name",
  srih_positions: "srih_title",
};

const POSITION_VERSIONS = "srih_positionversions";
const POSITIONS = "srih_positions";

export interface SearchQuery {
  text: string;
  /** Logical table names, for example `srih_interaction`. */
  entityNames: string[];
  /**
   * F-013 CR-F013-01: per logical table, the columns a hit carries. Absent for a table, the hit carries its one
   * display column as before. A column hidden from the caller reads null, as in a record read (RS-10).
   */
  selectColumns?: Record<string, string[]>;
  top: number;
  skip: number;
}

export interface SearchHit {
  Id: string;
  EntityName: string;
  Attributes: Record<string, unknown>;
}

export interface SearchResult {
  hits: SearchHit[];
  count: number;
}

// A logical table name is the entity set without its final "s" (`srih_interactions` is `srih_interaction`).
export const entitySetOf = (entityName: string): string => `${entityName}s`;
export const entityNameOf = (entitySet: string): string => entitySet.slice(0, -1);

/** Whether the service searches this logical table. */
export function isSearchableEntityName(entityName: string): boolean {
  return entitySetOf(entityName) in SEARCHED_COLUMNS;
}

function isSearchableColumn(entitySet: string, column: string): boolean {
  const dataClass = columnClass(entitySet, column);
  return dataClass !== undefined && dataClass !== RESTRICTED_CLASS && !isHiddenField(entitySet, column);
}

function matchesText(row: StoredRow, lowerCaseText: string): boolean {
  return SEARCHED_COLUMNS[row.entitySet]
    .filter((column) => isSearchableColumn(row.entitySet, column))
    .some((column) => {
      const value = row.columns[column];
      return typeof value === "string" && value.toLowerCase().includes(lowerCaseText);
    });
}

function isFindableBy(store: RecordStore, user: SeededHubUser, row: StoredRow): boolean {
  // RS-20 (F-016): another user's draft interaction is never found.
  // RS-38 (F-022): nor is an open position version outside its audience, or a never-approved position outside its own.
  return row.columns.statecode !== ARCHIVED_STATE && canSeeRow(user, accessOf(row)) && !isAnotherUsersDraft(store, user, row) && !isHiddenByAudience(store, user, row);
}

function hitFor(row: StoredRow, user: SeededHubUser, selectColumns: string[] | undefined): SearchHit {
  const entityName = entityNameOf(row.entitySet);
  if (selectColumns) {
    const attributes: Record<string, unknown> = {};
    for (const column of selectColumns) {
      // A hidden column is null (RS-10). A column with no value is left out, as in a record read: the row schemas do
      // not allow null, so an interaction logged by hand (no source) would make the whole search unavailable.
      if (isColumnHiddenFrom(user, row.entitySet, column, row.columns)) attributes[column] = null;
      else if (column in row.columns) attributes[column] = row.columns[column];
    }
    return { Id: row.id, EntityName: entityName, Attributes: attributes };
  }
  const displayColumn = DISPLAY_COLUMN[row.entitySet];
  const value = row.columns[displayColumn];
  return {
    Id: row.id,
    EntityName: entityName,
    Attributes: value === undefined ? {} : { [displayColumn]: value },
  };
}

// A match in a position's version body returns the position, and only when the caller may see both:
// a child is never more visible than its parent.
function resultRow(store: RecordStore, user: SeededHubUser, row: StoredRow): StoredRow | undefined {
  if (row.entitySet !== POSITION_VERSIONS) return row;
  const position = store.find(POSITIONS, row.columns._srih_position_value as string);
  return position && isFindableBy(store, user, position) ? position : undefined;
}

/** Searches the named tables for the text, as one seeded user. Ranking is the order rows were saved. */
export function searchRecords(store: RecordStore, user: SeededHubUser, query: SearchQuery): SearchResult {
  const lowerCaseText = query.text.toLowerCase();
  const hits = new Map<string, SearchHit>();
  for (const entityName of query.entityNames) {
    const matching = store.rowsOf(entitySetOf(entityName)).filter((row) => isFindableBy(store, user, row) && matchesText(row, lowerCaseText));
    for (const row of matching) {
      const shown = resultRow(store, user, row);
      if (shown) hits.set(`${shown.entitySet}:${shown.id}`, hitFor(shown, user, query.selectColumns?.[entityNameOf(shown.entitySet)]));
    }
  }
  const all = [...hits.values()];
  return { hits: all.slice(query.skip, query.skip + Math.min(query.top, MAX_SEARCH_RESULTS)), count: all.length };
}
