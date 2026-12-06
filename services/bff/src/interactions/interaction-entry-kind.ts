// The `interaction` kind of the timeline building block (F-016 contracts/timeline-building-block.md TB-01; FR-001,
// FR-004, FR-007, FR-009, FR-010). It reads interactions linked to the timeline's people, only through F-006 as the
// signed-in user: the store decides scope and level, F-006's second check drops another user's draft, and `draftOwner`
// is added by F-006 itself, so nothing here can show a record the user may not open.
//
// An interaction is "upcoming" when it is later than the current time and "history" otherwise. It is never overdue and
// never a system entry. The store gives each group in date order; entries on the same instant are put in the block's
// order (subject, then id) here, so a page that ends inside such a group still continues exactly where it stopped.
import type { ListQuery, StoredRecord } from "../../../../connectors/record-store/port";
import { listRecords, rememberDraftOwners } from "../access/access-reads";
import {
  TimelineReadFailure, type KindPage, type SortKey, type TimelineEntry, type TimelineEntryKind, type TimelineFilterValues, type TimelineGroup,
  type TimelineKindCall,
} from "../timeline/entry-kinds";
import { compareSortKeys, sortKeyOf } from "../timeline/timeline-merge";
import { startOfCanberraDay, startOfNextCanberraDay } from "./canberra-day";
import { entryPeopleOf } from "./entry-people";
import { interactionChoicesOf } from "./filter-choices";
import { interactionTypesOf, typeRefOf, type InteractionTypeRef } from "./interaction-types";

const INTERACTION_FIELDS = ["subject", "interactionType", "occurredAt", "status", "summary", "sourceType", "responsiblePerson"];
const STORE_PAGE_SIZE = 100;
/** Pages read for one group of one page: enough to finish an instant shared by several interactions. */
const MAX_STORE_PAGES = 5;
/** Pages read for one group when a filter on the links is applied after the read (T026: at most 3). */
const MAX_POST_FILTERED_PAGES = 3;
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

/** The days the "from" and "to" filters choose, as instants: `from` included, `to` not (the start of the day after). */
function dayWindowOf(filters: TimelineFilterValues): { from: number; to: number } {
  return {
    from: filters.from === undefined ? Number.NEGATIVE_INFINITY : startOfCanberraDay(filters.from),
    to: filters.to === undefined ? Number.POSITIVE_INFINITY : startOfNextCanberraDay(filters.to),
  };
}

/**
 * The date range a group is read over: later than `now` for upcoming, up to `now` for history, narrowed by the key to
 * continue from and by the days the user chose.
 */
function rangeOf(group: "upcoming" | "history", now: Date, after: SortKey | null, days: { from: number; to: number }): { from: string; to: string } | undefined {
  const afterThisGroup = after !== null && after.groupRank === (group === "upcoming" ? 1 : 2) ? after : null;
  let from: number;
  let to: number;
  if (group === "upcoming") {
    from = Math.max(now.getTime() + MILLISECOND, afterThisGroup?.dateKey ?? Number.NEGATIVE_INFINITY, days.from);
    to = Math.min(Date.parse(LATEST), days.to);
  } else {
    from = Math.max(Date.parse(EARLIEST), days.from);
    // A history key holds its date turned round, so the date it continues from is the opposite of the key's.
    to = Math.min(now.getTime() + MILLISECOND, afterThisGroup === null ? Number.POSITIVE_INFINITY : -afterThisGroup.dateKey + MILLISECOND, days.to);
  }
  return from < to ? { from: new Date(from).toISOString(), to: new Date(to).toISOString() } : undefined;
}

/** What the store can match itself: the type, the owner, the keyword and the topic. Roles and people are checked after. */
function storeFiltersOf(filters: TimelineFilterValues): Pick<ListQuery, "where" | "textContains" | "relatedTo"> {
  const where: Record<string, string> = {};
  if (filters.type !== undefined) where.interactionType = filters.type;
  if (filters.owner !== undefined) where.responsiblePerson = filters.owner;
  return {
    ...(Object.keys(where).length === 0 ? {} : { where }),
    ...(filters.q === undefined ? {} : { textContains: filters.q }),
    ...(filters.topic === undefined ? {} : { relatedTo: { topics: filters.topic } }),
  };
}

type EntryPeople = TimelineEntry["people"];
const peopleKnown = new WeakMap<object, Map<string, EntryPeople>>();

/**
 * The people of these interactions as the user may see them, read once for each interaction in one door call: a filter
 * on a role or a person and the entry itself both need them.
 */
async function peopleOfRows(call: TimelineKindCall, rows: readonly StoredRecord[]): Promise<Map<string, EntryPeople>> {
  const known = peopleKnown.get(call.reader) ?? new Map<string, EntryPeople>();
  peopleKnown.set(call.reader, known);
  const missing = rows.filter((row) => !known.has(row.id));
  if (missing.length > 0) {
    // F-006 checks each link against its interaction's draft owner, which these rows already tell.
    rememberDraftOwners(call.reader.request, missing.map((row) => ({ id: row.id, status: row.status, responsiblePerson: row.responsiblePerson })));
    const read = await entryPeopleOf(call.reader, missing.map((row) => ({ id: row.id, occurredAt: Date.parse(String(row.occurredAt)) })));
    for (const [id, people] of read.peopleOf) known.set(id, people);
  }
  return known;
}

/**
 * Keeps the interactions that meet the role and person filters over the links the user may open. A role the user cannot
 * see on any link, and a person the user may not open, never count, so a filter cannot tell that they exist (FS-ACC-03).
 */
async function meetingVisiblePeopleFilters(call: TimelineKindCall, rows: readonly StoredRecord[]): Promise<StoredRecord[]> {
  const { role, person } = call.filters;
  if (role === undefined && person === undefined) return [...rows];
  const people = await peopleOfRows(call, rows);
  return rows.filter((row) => {
    const shown = people.get(row.id) ?? [];
    return (role === undefined || shown.some((one) => one.roles.some((held) => held.id === role)))
      && (person === undefined || shown.some((one) => one.id === person));
  });
}

/**
 * Up to `need` interactions of one group, in the block's order and strictly after `after`. The store is read a page at
 * a time in date order, and reading goes on until the last interaction wanted is followed by one with a later date, so
 * no interaction that shares its date can be on the next page.
 */
async function readChunk(
  call: TimelineKindCall, people: readonly string[], group: "upcoming" | "history", after: SortKey | null, need: number,
): Promise<{ rows: Candidate[]; hasMore: boolean }> {
  const range = rangeOf(group, call.now, after, dayWindowOf(call.filters));
  if (range === undefined) return { rows: [], hasMore: false };
  const found: Candidate[] = [];
  let cursor: string | undefined;
  let storeHasMore = true;
  // A role or person filter drops rows after they are read, so it reads full pages and at most 3 of them (T026).
  const postFiltered = call.filters.role !== undefined || call.filters.person !== undefined;
  const mostPages = postFiltered ? MAX_POST_FILTERED_PAGES : MAX_STORE_PAGES;
  for (let page = 0; page < mostPages && storeHasMore; page += 1) {
    const listed = await listRecords(call.reader.request, "interaction", {
      fields: INTERACTION_FIELDS,
      linkedPersonIn: [...people],
      occurredBetween: range,
      ...storeFiltersOf(call.filters),
      orderBy: { field: "occurredAt", direction: group === "upcoming" ? "asc" : "desc" },
      pageSize: postFiltered ? STORE_PAGE_SIZE : Math.min(STORE_PAGE_SIZE, need + 1),
      cursor,
    });
    if (listed.status === "failure") throw new TimelineReadFailure(listed);
    found.push(...(await meetingVisiblePeopleFilters(call, listed.value.records)).map((row) => candidateOf(row, group)));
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

/**
 * The first page from one read of both groups, newest first, in place of one read a group (NFR-PERF-10). Upcoming
 * interactions come first in that order, so once a history one has been read every upcoming one has. It asks for the
 * same number of rows as the two reads show, so no more is read or logged. Undefined when the one read does not settle
 * the page (more upcoming than a page, or an instant still open at its end): the two groups are then read.
 */
async function firstPageInOneRead(call: TimelineKindCall, limit: number): Promise<{ rows: Candidate[]; hasMore: boolean } | undefined> {
  const postFiltered = call.filters.role !== undefined || call.filters.person !== undefined;
  if (postFiltered || call.subjectPeople.length > PEOPLE_PER_QUERY) return undefined;
  const days = dayWindowOf(call.filters);
  const from = Math.max(Date.parse(EARLIEST), days.from);
  const to = Math.min(Date.parse(LATEST), days.to);
  if (call.subjectPeople.length === 0 || from >= to) return { rows: [], hasMore: false };
  const listed = await listRecords(call.reader.request, "interaction", {
    fields: INTERACTION_FIELDS,
    linkedPersonIn: [...call.subjectPeople],
    occurredBetween: { from: new Date(from).toISOString(), to: new Date(to).toISOString() },
    ...storeFiltersOf(call.filters),
    orderBy: { field: "occurredAt", direction: "desc" },
    pageSize: Math.min(STORE_PAGE_SIZE, limit + 1),
  });
  if (listed.status === "failure") throw new TimelineReadFailure(listed);
  const inPageOrder = distinct(listed.value.records.map((row) => candidateOf(row, Date.parse(String(row.occurredAt)) > call.now.getTime() ? "upcoming" : "history")))
    .sort((a, b) => compareSortKeys(a.key, b.key));
  if (listed.value.nextCursor === undefined) return { rows: inPageOrder.slice(0, limit), hasMore: inPageOrder.length > limit };
  const next = inPageOrder[limit];
  const settled = next?.entry.group === "history" && next.key.dateKey !== inPageOrder[limit - 1].key.dateKey;
  return settled ? { rows: inPageOrder.slice(0, limit), hasMore: true } : undefined;
}

/** One page read a group at a time: what is left of upcoming, then history. */
async function pageByGroup(call: TimelineKindCall, after: SortKey | null, limit: number): Promise<{ rows: Candidate[]; hasMore: boolean }> {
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
  return { rows: chosen, hasMore };
}

/** Each interaction once, in the order first read: a store that repeats a row is not believed twice. */
function distinct(candidates: readonly Candidate[]): Candidate[] {
  const seen = new Set<string>();
  return candidates.filter((candidate) => !seen.has(candidate.row.id) && seen.add(candidate.row.id) !== undefined);
}

async function entriesOf(call: TimelineKindCall, candidates: readonly Candidate[], types: ReadonlyMap<string, InteractionTypeRef>): Promise<TimelineEntry[]> {
  const people = await peopleOfRows(call, candidates.map((candidate) => candidate.row));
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
  supportedFilters: ["from", "to", "type", "role", "topic", "person", "owner", "q"],
  choices: (call, scanLimit) => interactionChoicesOf(call, scanLimit),
  async page(call, after, limit): Promise<KindPage> {
    const types = await interactionTypesOf(call.reader);
    const page = (after === null ? await firstPageInOneRead(call, limit) : undefined) ?? await pageByGroup(call, after, limit);
    return { entries: await entriesOf(call, page.rows, types), hasMore: page.hasMore };
  },
};
