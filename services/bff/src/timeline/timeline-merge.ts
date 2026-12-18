// Puts the entries of every registered kind into one order and cuts one page (F-016 data-model section 3,
// research R-02; FR-001, FR-004, FR-009, NFR-PERF-10).
//
// The order is `(groupRank, dateKey, subjectKey, id)`: overdue first (oldest due first), then upcoming (soonest
// first), then history (newest first). Two entries on the same date and time are ordered by subject and then by id,
// so the order is the same on every run and a page break never repeats or loses an entry.
//
// Paging is by key, not by count: the cursor holds the sort key of the last entry shown, and each kind is asked for
// the entries strictly after it. The cursor is F-013's signed cursor, so it only fits the query it was made for.
// A kind may stop reading before the page is full (`readUpTo`): the page then ends at that place, so no entry of
// another kind or another read can be skipped, and the cursor carries on from there.
import { issueCursor, readCursor, type CursorKey } from "../api/record-cursor";
import {
  kindsFor,
  type SortKey,
  type TimelineEntry,
  type TimelineGroup,
  type TimelineKindCall,
} from "./entry-kinds";

/** The page size when none is asked for (F-013's `PageSize` default). */
export const DEFAULT_PAGE_SIZE = 25;
/** The largest page size (F-013's `PageSize` maximum). */
export const MAX_PAGE_SIZE = 100;

const GROUP_RANK: Record<TimelineGroup, number> = { overdue: 0, upcoming: 1, history: 2 };

/** The place of an entry in the order. */
export function sortKeyOf(entry: Pick<TimelineEntry, "group" | "date" | "subject" | "id">): SortKey {
  const time = Date.parse(entry.date);
  return {
    groupRank: GROUP_RANK[entry.group],
    // History runs newest first, so its dates are turned round: smaller still means earlier in the list.
    dateKey: entry.group === "history" ? -time : time,
    subjectKey: entry.subject.toLowerCase(),
    id: entry.id,
  };
}

/** Negative when `first` comes before `second`, positive when after, 0 when the keys are equal. */
export function compareSortKeys(first: SortKey, second: SortKey): number {
  if (first.groupRank !== second.groupRank) return first.groupRank - second.groupRank;
  if (first.dateKey !== second.dateKey) return first.dateKey - second.dateKey;
  // Compared by character code, not by locale, so every machine gives the same order.
  if (first.subjectKey !== second.subjectKey) return first.subjectKey < second.subjectKey ? -1 : 1;
  if (first.id !== second.id) return first.id < second.id ? -1 : 1;
  return 0;
}

/** The key that comes first of those given, or undefined when none is given. */
export function earliestKey(keys: ReadonlyArray<SortKey | undefined>): SortKey | undefined {
  return keys.filter((key): key is SortKey => key !== undefined).sort(compareSortKeys)[0];
}

export interface MergeRequest {
  call: TimelineKindCall;
  /** 1 to 100; 25 when absent. */
  pageSize?: number;
  /** The `nextCursor` of the page before, when the user asks for the next one. */
  cursor?: string;
  cursorKey: CursorKey;
}

export type MergeOutcome =
  | { kind: "page"; entries: TimelineEntry[]; nextCursor?: string }
  /** The cursor is damaged, or was made for another timeline, filters or page size. */
  | { kind: "bad_cursor" };

/** The cursor is bound to everything that decides which entries come next. */
function boundQueryOf(call: TimelineKindCall, pageSize: number) {
  // The lens is part of what a cursor is for: one made with one lens is refused with another (F-015 FR-004).
  const lens = { internalRole: call.lens?.internalRole ?? null, externalRole: call.lens?.externalRole ?? null };
  return { recordType: call.subject.recordType, recordId: call.subject.recordId, filters: call.filters, lens, pageSize };
}

/**
 * What a cursor holds: where to carry on, and the "now" of the first page. Every page splits upcoming from history at
 * that one time, so an entry whose time passes between two pages is not shown twice (FR-004).
 */
interface Place {
  key: SortKey;
  asAt: number;
}

/** A place read back from a cursor, or undefined when what the cursor holds is not one. */
function placeFrom(text: string): Place | undefined {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  const { groupRank, dateKey, subjectKey, id, asAt } = (value ?? {}) as Partial<SortKey & { asAt: number }>;
  const wellFormed =
    typeof groupRank === "number" && typeof dateKey === "number" && typeof subjectKey === "string" && typeof id === "string" && typeof asAt === "number";
  return wellFormed ? { key: { groupRank, dateKey, subjectKey, id }, asAt } : undefined;
}

/**
 * One page of a timeline, from every kind that adds to it.
 * @throws RangeError when `pageSize` is not a whole number from 1 to 100
 * @throws whatever a kind throws: one failing kind fails the page, so a partial page is never shown as complete (FR-006)
 */
export async function mergeTimeline(request: MergeRequest): Promise<MergeOutcome> {
  const { cursor, cursorKey } = request;
  let { call } = request;
  const pageSize = request.pageSize ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new RangeError(`The page size must be a whole number from 1 to ${MAX_PAGE_SIZE}.`);
  }

  const boundQuery = boundQueryOf(call, pageSize);
  let after: SortKey | null = null;
  if (cursor !== undefined) {
    const storeCursor = readCursor(cursorKey, cursor, boundQuery);
    const place = storeCursor === undefined ? undefined : placeFrom(storeCursor);
    if (place === undefined) return { kind: "bad_cursor" };
    after = place.key;
    call = { ...call, now: new Date(place.asAt) };
  }

  // Each kind may be asked for a whole page: the first `pageSize` entries overall cannot come from further down
  // any one kind's own list than that.
  const kinds = kindsFor(call.subject.recordType, call.filters, call.lens);
  const pages = await Promise.all(kinds.map((kind) => kind.page(call, after, pageSize)));

  // Beyond the first place a kind stopped at, that kind may still hold earlier entries than another kind's.
  const readUpTo = earliestKey(pages.map((page) => page.readUpTo));
  const seen = new Set<string>();
  const merged = pages
    .flatMap((page) => page.entries)
    .filter((entry) => readUpTo === undefined || compareSortKeys(sortKeyOf(entry), readUpTo) < 0)
    .filter((entry) => {
      const identity = `${entry.kind}:${entry.id}`;
      if (seen.has(identity)) return false;
      seen.add(identity);
      return true;
    })
    .sort((first, second) => compareSortKeys(sortKeyOf(first), sortKeyOf(second)));

  const entries = merged.slice(0, pageSize);
  const moreEntries = merged.length > pageSize || pages.some((page) => page.hasMore);
  if (!moreEntries) return { kind: "page", entries };

  const lastKey = entries.length === 0 ? undefined : sortKeyOf(entries[entries.length - 1]);
  // Carry on after the last entry shown; or, when everything read has been shown, from the place reached.
  const continueFrom = merged.length > pageSize ? lastKey : (readUpTo ?? lastKey);
  if (continueFrom === undefined) return { kind: "page", entries };
  return { kind: "page", entries, nextCursor: issueCursor(cursorKey, JSON.stringify({ ...continueFrom, asAt: call.now.getTime() }), boundQuery) };
}
