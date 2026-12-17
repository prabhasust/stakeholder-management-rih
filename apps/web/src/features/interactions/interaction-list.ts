// The Interactions list (owner, 16 Dec 2026; DEC-F016-12, which F-016's UI-05 left open): which question the page asks the
// shared records door for each view, and how one interaction becomes a row. The door is the one Home's interaction cards
// use, read as the signed-in user, so the access rules, the masking and the removed rule (a removed interaction leaves
// every list, F-016 FR-035) apply here as there. Plain TypeScript, so a unit test can run it.
import type { ListQuery, RecordView, SearchQuery } from "../../shared/records/records-client";

/** The fields a row shows, and so exactly the fields asked for (F-013 FR-008). */
const ROW_FIELDS = ["subject", "occurredAt", "status", "interactionType"];
const PAGE_SIZE = 25;

/** The orders the list door allows for interactions (record-door-fields.ts): newest first is its own default. */
export type ListOrder = "newest" | "oldest" | "subject";
const ORDER_QUERY: Record<ListOrder, Pick<ListQuery, "sort" | "order">> = {
  newest: { sort: "occurredAt", order: "desc" },
  oldest: { sort: "occurredAt", order: "asc" },
  subject: { sort: "subject", order: "asc" },
};

/** What the user has chosen. Kept in the page only: nothing goes in the address or the logs. */
export interface InteractionListView {
  keyword?: string;
  /** An interaction type's code, from the `interaction.types` setting. */
  type?: string;
  status?: "draft" | "confirmed";
  order: ListOrder;
  page: number;
  /** The cursor of each page after the first, in order. */
  cursorStack: string[];
}

export const FIRST_VIEW: InteractionListView = { order: "newest", page: 1, cursorStack: [] };

/** The cursor of the page the view is on: none for page 1. */
function cursorOf(view: InteractionListView): string | undefined {
  return view.page === 1 ? undefined : view.cursorStack[view.page - 2];
}

/** The list door's question for a view with no keyword: its filters and order. */
export function listQueryOf(view: InteractionListView): ListQuery {
  const filter: Record<string, string> = {};
  if (view.type !== undefined) filter.interactionType = view.type;
  if (view.status !== undefined) filter.status = view.status;
  const cursor = cursorOf(view);
  return {
    fields: ROW_FIELDS,
    ...ORDER_QUERY[view.order],
    pageSize: PAGE_SIZE,
    ...(Object.keys(filter).length > 0 ? { filter } : {}),
    ...(cursor !== undefined ? { cursor } : {}),
  };
}

/** The search door's question for a view with a keyword. That door takes no filter or order (F-013), so none is sent. */
export function searchQueryOf(view: InteractionListView & { keyword: string }): SearchQuery {
  const cursor = cursorOf(view);
  return { keyword: view.keyword, fields: ROW_FIELDS, pageSize: PAGE_SIZE, ...(cursor !== undefined ? { cursor } : {}) };
}

/** One interaction as the table shows it. */
export interface InteractionRow {
  id: string;
  record: RecordView;
  /** The type's code, for its icon; empty when the user may not see it. */
  typeCode: string;
  /** Still ahead of now: shown as "Upcoming". */
  upcoming: boolean;
  draft: boolean;
}

export function rowOf(record: RecordView, now: Date = new Date()): InteractionRow {
  const occurredAt = typeof record.fields.occurredAt === "string" ? record.fields.occurredAt : "";
  const at = occurredAt === "" ? Number.NaN : new Date(occurredAt).getTime();
  return {
    id: record.id,
    record,
    typeCode: typeof record.fields.interactionType === "string" ? record.fields.interactionType : "",
    upcoming: !Number.isNaN(at) && at > now.getTime(),
    draft: record.fields.status === "draft",
  };
}

/** Whether the view narrows the list, so an empty page means "nothing matches" rather than "nothing yet". */
export function isNarrowed(view: InteractionListView): boolean {
  return view.keyword !== undefined || view.type !== undefined || view.status !== undefined;
}
