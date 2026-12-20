// F-021 T061 (FR-017, FR-018, FR-019; contracts/commitment-bff.openapi.yaml): the query parameters of the commitments
// list and board, checked against the contract's limits, and one page of rows with its cursor. A cursor is bound to its
// query (F-013), so it holds no keyword or filter value and cannot be used with another.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { BoardColumn } from "../../../../packages/commitment-rules";
import { commitmentRowsOf } from "../commitments/commitment-page";
import { isRealDate } from "../commitments/commitment-write-input";
import type { CommitmentFilters, StatusFilter } from "../commitments/commitment-lists";
import type { RegisterReader } from "../register/register-reads";
import { ok, problemOfRead, refused, UUID, type CommitmentDoorOutcome } from "./commitment-door-call";
import { issueCursor, readCursor, type BoundQuery, type CursorKey } from "./record-cursor";

export const BOARD_FILTER_PARAMETERS = ["owner", "dueState", "madeBy", "dueFrom", "dueTo", "role", "q"];
export const LIST_PARAMETERS = [...BOARD_FILTER_PARAMETERS, "status", "column", "sort", "pageSize", "cursor"];

const STATUSES: readonly string[] = ["open", "closed", "all", "in-progress", "done", "cancelled"];
const COLUMNS: readonly string[] = ["open", "in-progress", "overdue", "done"];

/** The contract's limit on each parameter. `true` when the value is inside it. */
const WITHIN_LIMITS: Record<string, (value: string) => boolean> = {
  owner: (value) => UUID.test(value),
  role: (value) => UUID.test(value),
  status: (value) => STATUSES.includes(value),
  dueState: (value) => value === "overdue" || value === "due-soon",
  madeBy: (value) => value === "client" || value === "stakeholder",
  dueFrom: isRealDate,
  dueTo: isRealDate,
  column: (value) => COLUMNS.includes(value),
  sort: (value) => value === "due-date" || value === "title",
  q: (value) => value.trim().length >= 2 && value.length <= 100,
  pageSize: (value) => /^\d{1,3}$/.test(value) && Number(value) >= 1 && Number(value) <= 100,
  cursor: (value) => value.length >= 1 && value.length <= 2048,
};

export interface ListRequest { filters: CommitmentFilters; sort: "due-date" | "title" }

/** The filters a request asks for, or the refusal naming the first parameter outside its limits. */
export function filtersOf(values: Record<string, string>): ListRequest | { refusal: CommitmentDoorOutcome } {
  const bad = Object.entries(values).find(([name, value]) => WITHIN_LIMITS[name]?.(value) === false);
  if (bad) return { refusal: refused(bad[0]) };
  if (values.dueFrom !== undefined && values.dueTo !== undefined && values.dueTo < values.dueFrom) return { refusal: refused("dueTo") };
  return {
    sort: (values.sort ?? "due-date") as ListRequest["sort"],
    filters: {
      owner: values.owner?.toLowerCase(), status: (values.status ?? "open") as StatusFilter, dueState: values.dueState as CommitmentFilters["dueState"],
      madeBy: values.madeBy as CommitmentFilters["madeBy"], dueFrom: values.dueFrom, dueTo: values.dueTo, role: values.role?.toLowerCase(),
      column: values.column as BoardColumn | undefined, q: values.q?.trim(),
    },
  };
}

export interface PageRequest {
  cursorKey: CursorKey;
  values: Record<string, string>;
  /** Everything that decides which rows match and in what order: a cursor works only with the same. */
  bound: BoundQuery;
}

/** The place a page starts, from the request's cursor; a cursor of another query, or none we issued, is the refusal. */
export function startOf(request: PageRequest, pageSize: number): number | { refusal: CommitmentDoorOutcome } {
  if (request.values.cursor === undefined) return 0;
  const text = readCursor(request.cursorKey, request.values.cursor, { ...request.bound, pageSize });
  return text === undefined || !/^\d{1,4}$/.test(text) ? { refusal: refused("cursor") } : Number(text);
}

const nextCursorOf = (request: PageRequest, pageSize: number, next: number, total: number) =>
  next < total ? issueCursor(request.cursorKey, String(next), { ...request.bound, pageSize }) : undefined;

/** One page of the matching commitments, in order, with the numbers that describe all of them. */
export async function commitmentPageReply(
  reader: RegisterReader, request: PageRequest, ordered: readonly StoredRecord[], totals: { complete: boolean; groupTotals: { overdue: number; dueSoon: number } }, today: string,
): Promise<CommitmentDoorOutcome> {
  const pageSize = request.values.pageSize === undefined ? await reader.defaultPageSize() : Number(request.values.pageSize);
  const start = startOf(request, pageSize);
  if (typeof start !== "number") return start.refusal;
  const rows = await commitmentRowsOf(reader, ordered.slice(start, start + pageSize), today);
  if (!rows.ok) return problemOfRead(reader, rows.failure, "many");
  const nextCursor = nextCursorOf(request, pageSize, start + pageSize, ordered.length);
  return ok({
    rows: rows.value, pageSize, total: ordered.length, groupTotals: totals.groupTotals, complete: totals.complete,
    ...(nextCursor === undefined ? {} : { nextCursor }),
  });
}

/** One page of the removed list: each row's id, title, due date, kind of removal and day. */
export function removedPageReply(request: PageRequest, pageSize: number, ordered: readonly StoredRecord[]): CommitmentDoorOutcome {
  const start = startOf(request, pageSize);
  if (typeof start !== "number") return start.refusal;
  const items = ordered.slice(start, start + pageSize).map((row) => ({
    id: row.id, title: String(row.title ?? ""), dueDate: String(row.dueDate), removal: row.removal, removedOn: String(row.modifiedOn),
  }));
  const nextCursor = nextCursorOf(request, pageSize, start + pageSize, ordered.length);
  return ok({ items, ...(nextCursor === undefined ? {} : { nextCursor }) });
}
