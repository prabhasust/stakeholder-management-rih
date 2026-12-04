// The framework answer key (F-013 T008; FR-040, FR-041, SYN-KEY-04, SYN-KEY-06, SYN-SEED-02; data-model section 9,
// research R-16): for each proving list and each seeded alias user with business view, the records the user may see in
// default order with their page at 25 a page, the order for each sortable field and direction, the archived records
// "Show archived" adds, the masked fields, the hits for each planned search term and the records the user may not open.
//
// Which user may see which record comes from F-006's access answer key (its recordVisibility), so the visibility rule
// is written once. The sort and search rules are the generator's OWN small copies of the records store's documented
// rules: the key is the oracle the hub and the mock are tested against, so it must not import mock or hub code
// (SYN-KEY-04). It is test material only and is never loaded by the hub or a mock (FR-042).
import { createHash } from "node:crypto";
import type { RecordVisibility } from "./access-answer-key";
import { accessSettingsOfRows } from "./access-settings-seed";
import { ARCHIVED_STATECODE } from "./framework-items";
import { PackCheckError } from "./local-interactions";
import type { MockSeed } from "./seed-access";

/** Where the build writes the seeds this key is checked against (named by path and SHA-256 in `generatedFrom`). */
export const RECORDS_SEED_PATH = "data/synthetic/seeds/sys-006.json";
export const IDENTITY_SEED_PATH = "data/synthetic/seeds/sys-001.json";

const PAGE_SIZE = 25;
// FR-041: at least one seeded user must see more than one page at the largest page size (100).
const LARGEST_PAGE_SIZE = 100;
// The schema's limit on the hits one term may list for one user.
const MOST_HITS_PER_TERM = 100;

type SortOrder = "asc" | "desc";
interface SortedIds { field: string; order: SortOrder; ids: string[] }
interface SeedRef { path: string; sha256: string }

export interface FrameworkListUser {
  user: string;
  visible: Array<{ id: string; page: number }>;
  sortedBy: SortedIds[];
  archivedVisibleWithOption: string[];
  maskedFields: string[];
  searchHits: Record<string, string[]>;
  mayNotOpen: string[];
}

export interface FrameworkListEntry {
  listId: string;
  table: string;
  defaultSort: { field: string; order: SortOrder };
  usedBy: string[];
  users: FrameworkListUser[];
}

export interface PlannedSearchTerm { termId: string; term: string; table: string; matchesOnlyHiddenFor: string[] }

/** data/synthetic/answer-key/framework-answer-key.json (contracts/framework-answer-key.schema.json). */
export interface FrameworkAnswerKey {
  marker: "SIMULATED DATA";
  packId: string;
  packVersion: string;
  generatedFrom: { recordsSeed: SeedRef; accessSettingsSeed: SeedRef; identitySeed: SeedRef };
  pageSize: number;
  lists: FrameworkListEntry[];
  searchTerms: PlannedSearchTerm[];
}

export interface FrameworkAnswerKeyInputs {
  packId: string;
  packVersion: string;
  /** The records seed exactly as the build writes it; its setting rows are also the access settings seed. */
  recordsSeedText: string;
  /** The identity seed exactly as the build writes it (hashed only). */
  identitySeedText: string;
  /** F-006's visibility for every records-seed row, archived rows included. */
  recordVisibility: readonly RecordVisibility[];
  /** The alias table (SEED-USER-001 to -006) of the seeded hub users. */
  aliases: ReadonlyArray<{ aliasId: string; hubUserId: string }>;
}

interface ProvingList {
  listId: string;
  table: string;
  entitySet: string;
  idColumn: string;
  defaultSort: { field: string; order: SortOrder };
  /** Field name to column, in the order `sortedBy` lists them. */
  sortableColumns: Record<string, string>;
  /** Field name to column: the columns the store searches on this table. None is of class `restricted` (F-005 contract). */
  searchedColumns: Record<string, string>;
  usedBy: string[];
}

// Research R-16: issues are the large list (more than 100 for one user, archived records), commitments the small one.
const PROVING_LISTS: readonly ProvingList[] = [
  {
    listId: "LIST-issues", table: "issue", entitySet: "srih_issues", idColumn: "srih_issueid",
    defaultSort: { field: "title", order: "asc" },
    sortableColumns: { title: "srih_title", status: "srih_status" },
    searchedColumns: { title: "srih_title", stateOfPlay: "srih_stateofplay", description: "srih_description" },
    usedBy: ["TS-10", "TS-11", "TS-13", "TS-14", "TS-19", "TS-20"],
  },
  {
    listId: "LIST-commitments", table: "commitment", entitySet: "srih_commitments", idColumn: "srih_commitmentid",
    defaultSort: { field: "dueDate", order: "asc" },
    sortableColumns: { title: "srih_title", dueDate: "srih_duedate" },
    searchedColumns: { title: "srih_title", description: "srih_description", closureNote: "srih_closurenote" },
    usedBy: ["TS-10", "TS-11", "TS-13", "TS-20"],
  },
];

// Planned terms, from words already in the records seed (FR-041). "issue NET-R" is in the title of the network
// restricted issue only, so it is hidden-only for a user not cleared to it; the quote and asterisk terms are matched
// as plain text.
const PLANNED_TERMS: ReadonlyArray<{ table: string; term: string }> = [
  { table: "issue", term: "issue NET-R" },
  { table: "issue", term: "bulk issue 10" },
  { table: "issue", term: "\"quotes\"" },
  { table: "commitment", term: "briefing note" },
  { table: "commitment", term: "timing*" },
];

type Term = { termId: string; table: string; term: string };
const TERMS: readonly Term[] = PLANNED_TERMS.map((planned, index) => ({ termId: `TERM-${String(index + 1).padStart(3, "0")}`, ...planned }));

interface TableRow { id: string; form: Record<string, unknown>; isArchived: boolean }

const sha256Of = (text: string): string => createHash("sha256").update(text, "utf8").digest("hex");

function rowsOfList(records: MockSeed["records"], list: ProvingList): TableRow[] {
  return records
    .filter((record) => !record.itemId.startsWith("FAULT-") && record.mockSeedForm["@srih.entitySet"] === list.entitySet)
    .map((record) => ({ id: String(record.mockSeedForm[list.idColumn]), form: record.mockSeedForm, isArchived: record.mockSeedForm.statecode === ARCHIVED_STATECODE }));
}

/** The store's order of two values: null lowest, numbers by size, text lower-cased and compared by character code. */
function compareSortValues(left: unknown, right: unknown): number {
  const a = typeof left === "string" ? left.toLowerCase() : left ?? null;
  const b = typeof right === "string" ? right.toLowerCase() : right ?? null;
  if (a === b) return 0;
  if (a === null) return -1;
  if (b === null) return 1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a) < String(b) ? -1 : 1;
}

/** Sorts by one column in the given direction, then by id ascending whatever the direction, as the store does. */
function sortRows(rows: readonly TableRow[], column: string, order: SortOrder): TableRow[] {
  const sign = order === "asc" ? 1 : -1;
  return [...rows].sort((first, second) => sign * compareSortValues(first.form[column], second.form[column]) || compareSortValues(first.id, second.id));
}

/** Whether an active row holds the term, case-insensitively, in a searched column that `access.hiddenFields` does not name. */
function holdsTerm(row: TableRow, list: ProvingList, term: string, hiddenFields: readonly string[]): boolean {
  if (row.isArchived) return false;
  return Object.entries(list.searchedColumns)
    .filter(([field]) => !hiddenFields.includes(`${list.table}.${field}`))
    .some(([, column]) => typeof row.form[column] === "string" && (row.form[column] as string).toLowerCase().includes(term.toLowerCase()));
}

interface ListContext {
  list: ProvingList;
  rows: TableRow[];
  hiddenFields: readonly string[];
  /** The planned terms of this list's table. */
  terms: readonly Term[];
  visibilityOf: (hubUserId: string, recordId: string) => RecordVisibility | undefined;
}

/** One alias user's entry for one proving list. */
function userEntry(context: ListContext, alias: { aliasId: string; hubUserId: string }): FrameworkListUser {
  const { list, rows } = context;
  const maySee = (row: TableRow) => context.visibilityOf(alias.hubUserId, row.id)?.visible === true;
  const activeSeen = rows.filter((row) => !row.isArchived && maySee(row));
  const idsSortedBy = (field: string, order: SortOrder) => sortRows(activeSeen, list.sortableColumns[field], order).map((row) => row.id);
  const masked = activeSeen.flatMap((row) => context.visibilityOf(alias.hubUserId, row.id)?.emptyFields ?? []).map((field) => field.split(".")[1]);
  return {
    user: alias.aliasId,
    visible: idsSortedBy(list.defaultSort.field, list.defaultSort.order).map((id, index) => ({ id, page: Math.floor(index / PAGE_SIZE) + 1 })),
    sortedBy: Object.keys(list.sortableColumns).flatMap((field) => (["asc", "desc"] as const).map((order) => ({ field, order, ids: idsSortedBy(field, order) }))),
    archivedVisibleWithOption: sortRows(rows.filter((row) => row.isArchived && maySee(row)), list.sortableColumns[list.defaultSort.field], list.defaultSort.order).map((row) => row.id),
    maskedFields: [...new Set(masked)].sort(),
    // Hits are in seed order: the store ranks search results in the order rows were saved.
    searchHits: Object.fromEntries(context.terms.map((term) => [term.termId, activeSeen.filter((row) => holdsTerm(row, list, term.term, context.hiddenFields)).map((row) => row.id)])),
    mayNotOpen: rows.filter((row) => !maySee(row)).map((row) => row.id).sort(),
  };
}

/** The alias users whose roles give view on business records: those F-006's key lets see at least one proving-list row. */
function aliasesWithBusinessView(inputs: FrameworkAnswerKeyInputs, contexts: readonly ListContext[]) {
  return inputs.aliases.filter((alias) => contexts.some((context) => context.rows.some((row) => context.visibilityOf(alias.hubUserId, row.id)?.visible === true)));
}

/**
 * Each planned term with the alias users for whom every match is a record they may not see: the term matches some
 * active record, yet the user's hits are empty.
 */
function plannedTerms(contexts: readonly ListContext[], lists: readonly FrameworkListEntry[]): PlannedSearchTerm[] {
  return TERMS.map((term) => {
    const context = contexts.find((candidate) => candidate.list.table === term.table) as ListContext;
    const hasMatch = context.rows.some((row) => holdsTerm(row, context.list, term.term, context.hiddenFields));
    const entries = lists.find((list) => list.table === term.table)?.users ?? [];
    const hiddenFor = hasMatch ? entries.filter((entry) => entry.searchHits[term.termId].length === 0).map((entry) => entry.user) : [];
    return { ...term, matchesOnlyHiddenFor: hiddenFor };
  });
}

/** The checks FR-041 sets on the key; each failure stops the build with a PackCheckError naming the check. */
function checkKey(key: FrameworkAnswerKey): void {
  const issues = key.lists.find((list) => list.listId === "LIST-issues");
  if (!issues?.users.some((entry) => entry.visible.length > LARGEST_PAGE_SIZE)) throw new PackCheckError("framework-no-user-sees-more-than-100-issues");
  if (!key.searchTerms.some((term) => term.matchesOnlyHiddenFor.length > 0)) throw new PackCheckError("framework-no-hidden-only-search-term");
  const tooMany = key.lists.some((list) => list.users.some((entry) => Object.values(entry.searchHits).some((hits) => hits.length > MOST_HITS_PER_TERM)));
  if (tooMany) throw new PackCheckError("framework-search-term-has-more-than-100-hits");
  // FR-041: one user without the column profile for a masked field, so the masking tests compare with the key (B7).
  if (!key.lists.some((list) => list.users.some((entry) => entry.maskedFields.length > 0))) throw new PackCheckError("framework-no-masked-field");
}

/**
 * Builds the framework answer key from the records seed text, F-006's visibility and the alias table.
 * Reads no clock and no random value, so the same inputs always give the same key (SYN-PRN-07).
 * Throws PackCheckError when an FR-041 check fails, and the access-settings error when a setting row is missing.
 */
export function createFrameworkAnswerKey(inputs: FrameworkAnswerKeyInputs): FrameworkAnswerKey {
  const records = (JSON.parse(inputs.recordsSeedText) as MockSeed).records;
  const hiddenFields = accessSettingsOfRows(records)["access.hiddenFields"];
  const visibility = new Map(inputs.recordVisibility.map((row) => [`${row.hubUserId}|${row.recordId}`, row]));
  const contexts: ListContext[] = PROVING_LISTS.map((list) => ({
    list, rows: rowsOfList(records, list), hiddenFields, terms: TERMS.filter((term) => term.table === list.table),
    visibilityOf: (hubUserId, recordId) => visibility.get(`${hubUserId}|${recordId}`),
  }));
  const aliases = aliasesWithBusinessView(inputs, contexts);
  const lists = contexts.map((context) => ({
    listId: context.list.listId, table: context.list.table, defaultSort: context.list.defaultSort, usedBy: context.list.usedBy,
    users: aliases.map((alias) => userEntry(context, alias)),
  }));
  const recordsSeed = { path: RECORDS_SEED_PATH, sha256: sha256Of(inputs.recordsSeedText) };
  const key: FrameworkAnswerKey = {
    marker: "SIMULATED DATA", packId: inputs.packId, packVersion: inputs.packVersion,
    // The access settings are the seven setting rows of the records seed, so both refs name that file.
    generatedFrom: { recordsSeed, accessSettingsSeed: recordsSeed, identitySeed: { path: IDENTITY_SEED_PATH, sha256: sha256Of(inputs.identitySeedText) } },
    pageSize: PAGE_SIZE,
    lists,
    searchTerms: plannedTerms(contexts, lists),
  };
  checkKey(key);
  return key;
}
