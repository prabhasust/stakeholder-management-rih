// F-014 (FR-001, FR-004, FR-022; NFR-001): one page of a register list made from several store reads, each in the
// store's own order (display name, then record id). The stakeholder list reads people and organisations; a filter
// that names more than 100 ids reads them in batches of 100 (`whereIn`). Each read is a "source"; a page takes the
// first rows of all sources together, in display-name order, and the cursor records, for each source, the store page
// it had reached and how many rows of that page were already shown.
//
// Every store page of a source is asked for with the list's page size, so "rows already shown" means the same thing
// on every call. A source is read at most two store pages per list page: the rows left on its current page, and,
// when those are fewer than a page, the next one.
import type { ListQuery, StoredRecord } from "../../../../connectors/record-store/port";
import type { TableName } from "../../../../packages/canonical-model/types";
import { listRecords } from "../access/access-reads";
import type { RegisterReader } from "./register-reads";
import { onceEach } from "./register-reads";
import type { ReadResult } from "./visible-organisation";

/** One ordered store read. */
export interface PageSource {
  table: TableName;
  query: ListQuery;
}

/** Where a source has got to: the store page it is on, how many rows of it were shown, and whether it is finished. */
export interface SourceState {
  cursor?: string;
  skip: number;
  done: boolean;
}

export interface MergedPage {
  rows: Array<{ table: TableName; row: StoredRecord }>;
  /** Undefined when every source is finished. */
  next: SourceState[] | undefined;
}

/** The text a row is ordered by: a person's full name or an organisation's name. */
export function sortNameOf(row: StoredRecord): string {
  const name = typeof row.fullName === "string" ? row.fullName : typeof row.name === "string" ? row.name : "";
  return name.toLowerCase();
}

function byDisplayName(first: StoredRecord, second: StoredRecord): number {
  const firstName = sortNameOf(first);
  const secondName = sortNameOf(second);
  if (firstName !== secondName) return firstName < secondName ? -1 : 1;
  return first.id < second.id ? -1 : first.id > second.id ? 1 : 0;
}

interface Buffered {
  /** The rows not yet shown, from the current store page and, if read, the next one. */
  rows: StoredRecord[];
  /** How many of `rows` are on the current store page. */
  onCurrentPage: number;
  current: SourceState;
  nextCursor?: string;
  /** The store cursor after the second page, when one was read. */
  afterSecond?: string;
  secondRead: boolean;
}

/** The rows a source still has for this page: at least `pageSize` of them, unless it has fewer. */
async function bufferOf(reader: RegisterReader, source: PageSource, state: SourceState, pageSize: number): Promise<ReadResult<Buffered>> {
  if (state.done) return { ok: true, value: { rows: [], onCurrentPage: 0, current: state, secondRead: false } };
  const first = await listRecords(reader.request, source.table, { ...source.query, pageSize, cursor: state.cursor });
  if (first.status === "failure") return { ok: false, failure: first };
  const rest = onceEach(first.value.records).slice(state.skip);
  const buffered: Buffered = { rows: rest, onCurrentPage: rest.length, current: state, nextCursor: first.value.nextCursor, secondRead: false };
  if (rest.length >= pageSize || first.value.nextCursor === undefined) return { ok: true, value: buffered };
  const second = await listRecords(reader.request, source.table, { ...source.query, pageSize, cursor: first.value.nextCursor });
  if (second.status === "failure") return { ok: false, failure: second };
  const shown = new Set(rest.map((row) => row.id));
  return {
    ok: true,
    value: { ...buffered, rows: [...rest, ...onceEach(second.value.records).filter((row) => !shown.has(row.id))], secondRead: true, afterSecond: second.value.nextCursor },
  };
}

/** Where a source is after `taken` of its buffered rows were shown. */
function stateAfter(buffered: Buffered, taken: number): SourceState {
  const { current, onCurrentPage, nextCursor, secondRead, afterSecond } = buffered;
  if (taken < onCurrentPage) return { cursor: current.cursor, skip: current.skip + taken, done: false };
  if (nextCursor === undefined) return { skip: 0, done: true };
  const takenFromSecond = taken - onCurrentPage;
  if (!secondRead) return { cursor: nextCursor, skip: 0, done: false };
  const onSecond = buffered.rows.length - onCurrentPage;
  if (takenFromSecond < onSecond) return { cursor: nextCursor, skip: takenFromSecond, done: false };
  return afterSecond === undefined ? { skip: 0, done: true } : { cursor: afterSecond, skip: 0, done: false };
}

/** The first `pageSize` rows of all sources together, from where each had got to, and where each gets to next. */
export async function mergedPage(reader: RegisterReader, sources: readonly PageSource[], states: readonly SourceState[], pageSize: number): Promise<ReadResult<MergedPage>> {
  const buffers: Buffered[] = [];
  for (const [index, source] of sources.entries()) {
    const buffered = await bufferOf(reader, source, states[index], pageSize);
    if (!buffered.ok) return buffered;
    buffers.push(buffered.value);
  }
  const taken = buffers.map(() => 0);
  const rows: MergedPage["rows"] = [];
  const shownIds = new Set<string>();
  while (rows.length < pageSize) {
    let best = -1;
    for (const [index, buffered] of buffers.entries()) {
      const head = buffered.rows[taken[index]];
      if (head !== undefined && (best === -1 || byDisplayName(head, buffers[best].rows[taken[best]]) < 0)) best = index;
    }
    if (best === -1) break;
    const row = buffers[best].rows[taken[best]];
    taken[best] += 1;
    // A record two sources both hold (two batches never do; a store that repeats a row might) is shown once.
    if (!shownIds.has(row.id)) {
      shownIds.add(row.id);
      rows.push({ table: sources[best].table, row });
    }
  }
  const next = buffers.map((buffered, index) => stateAfter(buffered, taken[index]));
  return { ok: true, value: { rows, next: next.every((state) => state.done) ? undefined : next } };
}

/** The starting state of each source. */
export function freshStates(count: number): SourceState[] {
  return Array.from({ length: count }, () => ({ skip: 0, done: false }));
}

/** The source states as the text a cursor carries, and back; undefined when the text is not a state of `count` sources. */
export function statesText(states: readonly SourceState[]): string {
  return JSON.stringify(states.map((state) => [state.cursor ?? null, state.skip, state.done ? 1 : 0]));
}

export function statesOfText(text: string, count: number): SourceState[] | undefined {
  try {
    const parsed = JSON.parse(text) as unknown;
    if (!Array.isArray(parsed) || parsed.length !== count) return undefined;
    const states: SourceState[] = [];
    for (const entry of parsed) {
      if (!Array.isArray(entry) || entry.length !== 3) return undefined;
      const [cursor, skip, done] = entry as unknown[];
      if ((cursor !== null && typeof cursor !== "string") || typeof skip !== "number" || !Number.isInteger(skip) || skip < 0 || (done !== 0 && done !== 1)) return undefined;
      states.push({ ...(cursor === null ? {} : { cursor }), skip, done: done === 1 });
    }
    return states;
  } catch {
    return undefined;
  }
}
