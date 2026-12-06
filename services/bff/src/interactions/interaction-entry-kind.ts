// The `interaction` kind of the timeline building block (F-016 contracts/timeline-building-block.md TB-01; FR-001,
// FR-004, FR-007, FR-009, FR-010). It reads interactions linked to the timeline's people, only through F-006 as the
// signed-in user: the store decides scope and level, F-006's second check drops another user's draft, and `draftOwner`
// is added by F-006 itself, so nothing here can show a record the user may not open.
//
// An interaction is "upcoming" when it is later than the current time and "history" otherwise. It is never overdue and
// never a system entry. The store gives each group in date order; entries on the same instant are put in the block's
// order (subject, then id) here, so a page that ends inside such a group still continues exactly where it stopped.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { listRecords, rememberDraftOwners } from "../access/access-reads";
import {
  TimelineReadFailure, type KindPage, type SortKey, type TimelineEntry, type TimelineEntryKind, type TimelineGroup, type TimelineKindCall,
} from "../timeline/entry-kinds";
import { compareSortKeys, sortKeyOf } from "../timeline/timeline-merge";
import { entryPeopleOf } from "./entry-people";
import { interactionTypesOf, typeRefOf, type InteractionTypeRef } from "./interaction-types";

const INTERACTION_FIELDS = ["subject", "interactionType", "occurredAt", "status", "summary", "sourceType", "responsiblePerson"];
const STORE_PAGE_SIZE = 100;
/** Pages read for one group of one page: enough to finish an instant shared by several interactions. */
const MAX_STORE_PAGES = 5;
/** The most people the store's `linkedPersonIn` takes. */
const PEOPLE_PER_QUERY = 100;
const MILLISECOND = 1;
/** The ends of the date range a group is read over, as UTC date-times. */
const EARLIEST = "1970-01-01T00:00:00.000Z";
const LATEST = "2999-12-31T23:59:59.999Z";
/** The source types a timeline shows an icon for; an interaction with no source holds another text (the pack's "synthetic"). */
const SOURCE_TYPES: readonly string[] = ["email", "calendar-event", "document"];

const textOf = (value: unknown): string | null => (typeof value === "string" ? value : null);

interface Candidate {
  row: StoredRecord;
  entry: Pick<TimelineEntry, "group" | "date" | "subject" | "id">;
  key: SortKey;
}

function candidateOf(row: StoredRecord, group: TimelineGroup): Candidate {
  const entry = { group, date: String(row.occurredAt), subject: String(row.subject ?? ""), id: row.id };
  return { row, entry, key: sortKeyOf(entry) };
}

/** The date range a group is read over: later than `now` for upcoming, up to `now` for history, narrowed by the key to continue from. */
function rangeOf(group: "upcoming" | "history", now: Date, after: SortKey | null): { from: string; to: string } | undefined {
  const afterThisGroup = after !== null && after.groupRank === (group === "upcoming" ? 1 : 2) ? after : null;
  let from: number;
  let to: number;
  if (group === "upcoming") {
    from = Math.max(now.getTime() + MILLISECOND, afterThisGroup?.dateKey ?? Number.NEGATIVE_INFINITY);
    to = Date.parse(LATEST);
  } else {
    from = Date.parse(EARLIEST);
    // A history key holds its date turned round, so the date it continues from is the opposite of the key's.
    to = Math.min(now.getTime() + MILLISECOND, afterThisGroup === null ? Number.POSITIVE_INFINITY : -afterThisGroup.dateKey + MILLISECOND);
  }
  return from < to ? { from: new Date(from).toISOString(), to: new Date(to).toISOString() } : undefined;
}

/**
 * Up to `need` interactions of one group, in the block's order and strictly after `after`. The store is read a page at
 * a time in date order, and reading goes on until the last interaction wanted is followed by one with a later date, so
 * no interaction that shares its date can be on the next page.
 */
async function readChunk(
  call: TimelineKindCall, people: readonly string[], group: "upcoming" | "history", after: SortKey | null, need: number,
): Promise<{ rows: Candidate[]; hasMore: boolean }> {
  const range = rangeOf(group, call.now, after);
  if (range === undefined) return { rows: [], hasMore: false };
  const found: Candidate[] = [];
  let cursor: string | undefined;
  let storeHasMore = true;
  for (let page = 0; page < MAX_STORE_PAGES && storeHasMore; page += 1) {
    const listed = await listRecords(call.reader.request, "interaction", {
      fields: INTERACTION_FIELDS,
      linkedPersonIn: [...people],
      occurredBetween: range,
      orderBy: { field: "occurredAt", direction: group === "upcoming" ? "asc" : "desc" },
      pageSize: Math.min(STORE_PAGE_SIZE, need + 1),
      cursor,
    });
    if (listed.status === "failure") throw new TimelineReadFailure(listed);
    found.push(...listed.value.records.map((row) => candidateOf(row, group)));
    cursor = listed.value.nextCursor;
    storeHasMore = cursor !== undefined;
    const wanted = distinct(found).filter((candidate) => after === null || compareSortKeys(candidate.key, after) > 0).sort((a, b) => compareSortKeys(a.key, b.key));
    // The instant of the last one wanted is complete when a later one has been read.
    if (wanted.length > need && wanted[need].key.dateKey !== wanted[need - 1].key.dateKey) return { rows: wanted.slice(0, need), hasMore: true };
    if (!storeHasMore) return { rows: wanted.slice(0, need), hasMore: wanted.length > need };
  }
  // The page limit is reached with an instant still open: the entries before it are sure, so none after them is shown.
  const wanted = distinct(found).filter((candidate) => after === null || compareSortKeys(candidate.key, after) > 0).sort((a, b) => compareSortKeys(a.key, b.key));
  const lastInstant = found.length === 0 ? undefined : sortKeyOf(found[found.length - 1].entry).dateKey;
  const sure = wanted.filter((candidate) => candidate.key.dateKey !== lastInstant);
  return { rows: sure.slice(0, need), hasMore: true };
}

/**
 * The store takes at most 100 people in one `linkedPersonIn`, so an organisation's up to 300 people are read in chunks of
 * 100 (at most 3, CR-F016-03 part D). Each chunk gives its own first `need` in order; the first `need` of all of them
 * are in those, so the chunks are put together, each interaction once, and cut again. An interaction that links people
 * of two chunks is found by both and is kept once.
 */
async function readGroup(call: TimelineKindCall, group: "upcoming" | "history", after: SortKey | null, need: number): Promise<{ rows: Candidate[]; hasMore: boolean }> {
  const chunks: string[][] = [];
  for (let start = 0; start < call.subjectPeople.length; start += PEOPLE_PER_QUERY) chunks.push(call.subjectPeople.slice(start, start + PEOPLE_PER_QUERY));
  const read = await Promise.all(chunks.map((people) => readChunk(call, people, group, after, need)));
  const merged = distinct(read.flatMap((chunk) => chunk.rows)).sort((a, b) => compareSortKeys(a.key, b.key));
  return { rows: merged.slice(0, need), hasMore: merged.length > need || read.some((chunk) => chunk.hasMore) };
}

/** Each interaction once, in the order first read: a store that repeats a row is not believed twice. */
function distinct(candidates: readonly Candidate[]): Candidate[] {
  const seen = new Set<string>();
  return candidates.filter((candidate) => !seen.has(candidate.row.id) && seen.add(candidate.row.id) !== undefined);
}

async function entriesOf(call: TimelineKindCall, candidates: readonly Candidate[], types: ReadonlyMap<string, InteractionTypeRef>): Promise<TimelineEntry[]> {
  // The links of these interactions are read next; F-006 checks each link against its interaction's draft owner, which is
  // already known from these rows.
  rememberDraftOwners(call.reader.request, candidates.map(({ row }) => ({ id: row.id, status: row.status, responsiblePerson: row.responsiblePerson })));
  const people = await entryPeopleOf(call.reader, candidates.map((candidate) => ({ id: candidate.row.id, occurredAt: Date.parse(candidate.entry.date) })));
  return candidates.map(({ row, entry }) => {
    const sourceType = textOf(row.sourceType);
    return {
      kind: "interaction",
      id: row.id,
      group: entry.group,
      systemEntry: false,
      date: entry.date,
      hasTime: true,
      type: typeRefOf(types, textOf(row.interactionType) ?? ""),
      subject: entry.subject,
      status: row.status === "draft" ? { word: "Draft", tone: "steady" } : { word: "Confirmed", tone: "steady" },
      people: people.get(row.id) ?? [],
      summary: textOf(row.summary),
      source: sourceType !== null && SOURCE_TYPES.includes(sourceType) ? { sourceType } : null,
      path: `/interactions/${row.id}`,
    };
  });
}

export const interactionEntryKind: TimelineEntryKind = {
  id: "interaction",
  recordTypes: ["person", "organisation"],
  // The filters are added with the filter task (T027): until then a chosen filter gives no interaction entry (FR-003).
  supportedFilters: [],
  async page(call, after, limit): Promise<KindPage> {
    const types = await interactionTypesOf(call.reader);
    const chosen: Candidate[] = [];
    let hasMore = false;

    if (after === null || after.groupRank <= 1) {
      const upcoming = await readGroup(call, "upcoming", after, limit);
      chosen.push(...upcoming.rows);
      hasMore = upcoming.hasMore;
    }
    if (!hasMore) {
      // History comes after upcoming. One more than there is room for is read, to know whether anything follows.
      const room = limit - chosen.length;
      const history = await readGroup(call, "history", after !== null && after.groupRank === 2 ? after : null, Math.max(room, 1));
      chosen.push(...history.rows.slice(0, Math.max(room, 0)));
      hasMore = history.rows.length > Math.max(room, 0) || history.hasMore;
    }
    return { entries: await entriesOf(call, chosen, types), hasMore };
  },
};
