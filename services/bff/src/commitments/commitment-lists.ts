// F-021 T061 (FR-017, FR-018, FR-019, FR-020, FR-021, FR-027; research R-10; contracts/commitment-bff.openapi.yaml
// listCommitments, getCommitmentBoard, listRemovedCommitments): which commitments a list, the board or the removed list
// holds, and in what order. Every commitment is read as the signed-in user, and each row is judged again by F-006's view
// right before it is kept, so a hidden commitment is never listed or counted. At most 1,000 are read; `complete` is
// false when that cut something off, and the screen says so.
import type { ListQuery, StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, type UserAccess } from "../../../../packages/access-model";
import { boardColumn, dueState, type BoardColumn } from "../../../../packages/commitment-rules";
import { factsOf } from "../access/record-facts";
import { type RegisterReader, type RowsRead } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { titleHasWords, withRole } from "../risks/risk-lists";
import { actionsOf, dueFactsOf, removalOf, statusOf, type CommitmentStatus } from "./commitment-page";

export type StatusFilter = "open" | "closed" | "all" | CommitmentStatus;

export interface CommitmentFilters {
  owner?: string;
  /** `open` is Open and In progress (FR-010). With `column` the status is ignored. */
  status: StatusFilter;
  dueState?: "overdue" | "due-soon";
  madeBy?: "client" | "stakeholder";
  /** Canberra dates, both ends included. */
  dueFrom?: string;
  dueTo?: string;
  role?: string;
  column?: BoardColumn;
  q?: string;
}

/** What a row of a list or of the board shows, and what the rules need to place it. */
export const COMMITMENT_LIST_FIELDS = [
  "title", "madeBy", "dueDate", "status", "responsiblePerson", "closedOn", "removal", "scope", "sensitivity", "state",
];

/** The filters the store can apply itself. */
function storeFilterOf(filters: CommitmentFilters): ListQuery["where"] {
  const where: Record<string, string | number | boolean> = {};
  if (filters.owner !== undefined) where.responsiblePerson = filters.owner;
  if (filters.madeBy !== undefined) where.madeBy = filters.madeBy;
  if (filters.status !== "open" && filters.status !== "closed" && filters.status !== "all" && filters.column === undefined) where.status = filters.status;
  return where;
}

const OPEN_STATUSES: readonly CommitmentStatus[] = ["open", "in-progress"];
const CLOSED_STATUSES: readonly CommitmentStatus[] = ["done", "cancelled"];

function statusMatches(filters: CommitmentFilters, row: StoredRecord, today: string): boolean {
  if (filters.column !== undefined) return boardColumn(dueFactsOf(row), today) === filters.column;
  const status = statusOf(row);
  if (filters.status === "all") return true;
  if (filters.status === "open") return OPEN_STATUSES.includes(status);
  if (filters.status === "closed") return CLOSED_STATUSES.includes(status);
  return status === filters.status;
}

/** Whether a row passes every filter the backend applies itself, after the store's. */
function matches(filters: CommitmentFilters, row: StoredRecord, today: string): boolean {
  const dueDate = String(row.dueDate);
  return statusMatches(filters, row, today)
    && (filters.dueState === undefined || dueState(dueFactsOf(row), today) === filters.dueState)
    && (filters.dueFrom === undefined || dueDate >= filters.dueFrom)
    && (filters.dueTo === undefined || dueDate <= filters.dueTo)
    && (filters.q === undefined || titleHasWords(String(row.title ?? ""), filters.q));
}

const groupRank = (row: StoredRecord, today: string) => {
  const state = dueState(dueFactsOf(row), today);
  return state === "overdue" ? 0 : state === "due-soon" ? 1 : 2;
};

/** Overdue, then due soon (each by due date), then the rest in the chosen order; the record id breaks every tie (R-10). */
export function inListOrder(rows: readonly StoredRecord[], today: string, sort: "due-date" | "title"): StoredRecord[] {
  const byDate = (first: StoredRecord, second: StoredRecord) => String(first.dueDate).localeCompare(String(second.dueDate));
  return [...rows].sort((first, second) => {
    const ranks = groupRank(first, today) - groupRank(second, today);
    if (ranks !== 0) return ranks;
    if (groupRank(first, today) < 2) return byDate(first, second) || first.id.localeCompare(second.id);
    const chosen = sort === "title" ? String(first.title).localeCompare(String(second.title)) : byDate(first, second);
    return chosen || byDate(first, second) || first.id.localeCompare(second.id);
  });
}

/** The commitments the user may open that match every filter, with whether the read was whole. Not yet in any order. */
export async function matchingCommitments(reader: RegisterReader, filters: CommitmentFilters, today: string): Promise<ReadResult<RowsRead>> {
  const user = await reader.user();
  const read = await reader.listAll("commitment", { where: storeFilterOf(filters), fields: COMMITMENT_LIST_FIELDS });
  if (!read.ok) return read;
  // The second check: whatever the store returned, a row F-006 would not let this user view is never kept.
  const opened = read.value.rows.filter((row) => removalOf(row) === null && mayOpen(user, row) && matches(filters, row, today));
  if (filters.role === undefined) return { ok: true, value: { rows: opened, complete: read.value.complete } };
  const linked = await withRole(reader, opened, filters.role);
  return linked.ok ? { ok: true, value: { rows: linked.value.rows, complete: read.value.complete && linked.value.complete } } : linked;
}

const mayOpen = (user: UserAccess, row: StoredRecord) => decideAction(user, "view", factsOf("commitment", row)).allowed;

/** How many of these rows are in each pinned group. */
export function groupTotalsOf(rows: readonly StoredRecord[], today: string): { overdue: number; dueSoon: number } {
  return {
    overdue: rows.filter((row) => dueState(dueFactsOf(row), today) === "overdue").length,
    dueSoon: rows.filter((row) => dueState(dueFactsOf(row), today) === "due-soon").length,
  };
}

/** The board's columns in the order it shows them (the contract's, not the rules package's). */
export const BOARD_COLUMN_ORDER: readonly BoardColumn[] = ["open", "in-progress", "overdue", "done"];
/** A column holds this many cards (F-013 page size); the screen offers "Show all <total> in the table" for the rest. */
export const COLUMN_ROWS = 25;

/** One column's rows: by due date then id; Done by the day it was closed, newest first. */
export function columnRowsOf(column: BoardColumn, rows: readonly StoredRecord[]): StoredRecord[] {
  const byDueDate = (first: StoredRecord, second: StoredRecord) => String(first.dueDate).localeCompare(String(second.dueDate)) || first.id.localeCompare(second.id);
  const newestClosedFirst = (first: StoredRecord, second: StoredRecord) =>
    String(second.closedOn ?? "").localeCompare(String(first.closedOn ?? "")) || first.id.localeCompare(second.id);
  return [...rows].sort(column === "done" ? newestClosedFirst : byDueDate);
}

/** The commitments the user may restore: removed by a kind this user's role may restore, newest removal first. */
export async function removedCommitments(reader: RegisterReader): Promise<ReadResult<RowsRead>> {
  const user = await reader.user();
  const read = await reader.listAll("commitment", { includeArchived: true, where: { state: "archived" }, fields: [...COMMITMENT_LIST_FIELDS, "modifiedOn"] });
  if (!read.ok) return read;
  const restorable = read.value.rows.filter((row) => removalOf(row) !== null && actionsOf(user, row).mayRestore);
  const newestFirst = [...restorable].sort((first, second) => String(second.modifiedOn).localeCompare(String(first.modifiedOn)) || first.id.localeCompare(second.id));
  return { ok: true, value: { rows: newestFirst, complete: read.value.complete } };
}
