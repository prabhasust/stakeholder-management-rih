// F-026 T024 (FR-010, FR-016; contracts/accountability-bff.openapi.yaml; threat model T-16, T-17): the doors' query
// parameters, checked against the contract's limits before any store read. Only the declared parameters, each at most
// once; enums, uuids, a page size of 1 to 100 and a cursor of at most 2,048 characters; the pairs that need each other.
// A cursor is bound to the signed-in user and to the exact query, so another user's cursor, an edited one, or one sent
// with a changed filter is refused, naming `cursor`. Every refusal is a 400 naming the parameter.
import { issueCursor, readCursor, type CursorKey } from "./record-cursor";
import { checkedQuery, refused, UUID } from "./commitment-door-call";
import type { RegisterDoorOutcome } from "./register-door-call";
import type { AccountabilityColumn } from "../accountability/accountability-rules";

export type AccountabilityStatusFilter = "all-open" | "open" | "in-progress" | "overdue" | "due-soon" | "closed" | "all";
export type StakeholderKind = "person" | "organisation";

export const BOARD_PARAMETERS = ["owner", "stakeholder", "stakeholderKind", "role", "status"];
export const LIST_PARAMETERS = [...BOARD_PARAMETERS, "arrange", "column", "pageSize", "cursor"];

const STATUSES: readonly string[] = ["all-open", "open", "in-progress", "overdue", "due-soon", "closed", "all"];
const COLUMNS: readonly string[] = ["open", "in-progress", "overdue", "closed"];
const MAX_CURSOR_CHARACTERS = 2048;

/** The contract's limit on each parameter. `true` when the value is inside it. */
const WITHIN_LIMITS: Record<string, (value: string) => boolean> = {
  owner: (value) => UUID.test(value),
  stakeholder: (value) => UUID.test(value),
  stakeholderKind: (value) => value === "person" || value === "organisation",
  role: (value) => UUID.test(value),
  status: (value) => STATUSES.includes(value),
  arrange: (value) => value === "owner" || value === "column",
  column: (value) => COLUMNS.includes(value),
  pageSize: (value) => /^\d{1,3}$/.test(value) && Number(value) >= 1 && Number(value) <= 100,
  cursor: (value) => value.length >= 1 && value.length <= MAX_CURSOR_CHARACTERS,
};

/** What a request asks for, after its parameters were checked. */
export interface AccountabilityQuery {
  owner?: string;
  stakeholder?: { id: string; kind: StakeholderKind };
  role?: string;
  status: AccountabilityStatusFilter;
  arrange: "owner" | "column";
  column?: AccountabilityColumn;
  /** As sent; undefined means the user's default page size (a setting, read later). */
  pageSize?: number;
  cursor?: string;
}

export type QueryResult = { query: AccountabilityQuery } | { refusal: RegisterDoorOutcome };

/** The request's query for one door, or the refusal naming the first parameter outside the contract. */
export function accountabilityQueryOf(parameters: URLSearchParams, allowed: readonly string[]): QueryResult {
  const { values, refusal } = checkedQuery(parameters, allowed);
  if (refusal) return { refusal };
  const outside = Object.entries(values).find(([name, value]) => WITHIN_LIMITS[name]?.(value) === false);
  if (outside) return { refusal: refused(outside[0]) };
  // The pairs: a stakeholder needs its kind and the kind needs a stakeholder; a column only with arrange=column.
  if (values.stakeholder !== undefined && values.stakeholderKind === undefined) return { refusal: refused("stakeholderKind") };
  if (values.stakeholderKind !== undefined && values.stakeholder === undefined) return { refusal: refused("stakeholder") };
  if (values.column !== undefined && values.arrange !== "column") return { refusal: refused("column") };
  return {
    query: {
      owner: values.owner?.toLowerCase(),
      stakeholder: values.stakeholder === undefined ? undefined : { id: values.stakeholder.toLowerCase(), kind: values.stakeholderKind as StakeholderKind },
      role: values.role?.toLowerCase(),
      status: (values.status ?? "all-open") as AccountabilityStatusFilter,
      arrange: values.arrange === "column" ? "column" : "owner",
      column: values.column as AccountabilityColumn | undefined,
      pageSize: values.pageSize === undefined ? undefined : Number(values.pageSize),
      cursor: values.cursor,
    },
  };
}

/** Everything a cursor is bound to: the user, the door and every value that decides the rows and their order. */
function boundOf(userId: string, query: AccountabilityQuery) {
  const { cursor: _cursor, ...decidesTheRows } = query;
  return { door: "accountability-list", user: userId, ...decidesTheRows, pageSize: query.pageSize ?? "default" };
}

/** Where the page starts: 0 with no cursor; the cursor's place when it is this user's and this query's; else the refusal. */
export function pageStartOf(cursorKey: CursorKey, userId: string, query: AccountabilityQuery): number | { refusal: RegisterDoorOutcome } {
  if (query.cursor === undefined) return 0;
  const text = readCursor(cursorKey, query.cursor, boundOf(userId, query));
  return text === undefined || !/^\d{1,4}$/.test(text) ? { refusal: refused("cursor") } : Number(text);
}

/** The cursor of the next page, or undefined on the last page. */
export function nextCursorOf(cursorKey: CursorKey, userId: string, query: AccountabilityQuery, next: number, total: number): string | undefined {
  return next < total ? issueCursor(cursorKey, String(next), boundOf(userId, query)) : undefined;
}
