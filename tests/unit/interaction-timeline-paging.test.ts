// F-016 T046 (FR-004, FR-006, FR-012, SC-004): the role and person filters lose nothing, however far down a match is.
// The interaction kind is run over a fake store held here, so a test can hold hundreds of rows: the store reads rows in
// date order a page at a time, as the record store does. Following every cursor must give exactly the matching entries,
// in the block's order. Synthetic data only.
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createCursorKey } from "../../services/bff/src/api/record-cursor";
import { interactionEntryKind } from "../../services/bff/src/interactions/interaction-entry-kind";
import type { RegisterReader } from "../../services/bff/src/register/register-reads";
import { registerTimelineEntryKind, type TimelineKindCall } from "../../services/bff/src/timeline/entry-kinds";
import { compareSortKeys, mergeTimeline, sortKeyOf } from "../../services/bff/src/timeline/timeline-merge";

const NOW = new Date("2026-12-01T12:00:00Z");
const WANTED = "role-wanted";
const OTHER = "role-other";
const HOUR = 3_600_000;

interface Row { id: string; subject: string; occurredAt: string; person: string; role: string }

const store = vi.hoisted(() => ({ rows: [] as Array<{ id: string; subject: string; occurredAt: string; person: string; role: string }>, reads: 0 }));

vi.mock("../../services/bff/src/access/access-reads", () => ({
  rememberDraftOwners: () => undefined,
  listRecords: async (_request: unknown, _table: string, query: {
    linkedPersonIn: string[]; occurredBetween: { from: string; to: string }; orderBy: { direction: "asc" | "desc" }; pageSize: number; cursor?: string;
  }) => {
    store.reads += 1;
    const { from, to } = query.occurredBetween;
    const turn = query.orderBy.direction === "asc" ? 1 : -1;
    const matching = store.rows
      .filter((row) => query.linkedPersonIn.includes(row.person) && row.occurredAt >= from && row.occurredAt < to)
      // Rows on one instant come back by id turned round, which is not the block's order.
      .sort((a, b) => (a.occurredAt === b.occurredAt ? (a.id < b.id ? 1 : -1) : turn * (a.occurredAt < b.occurredAt ? -1 : 1)));
    const start = Number(query.cursor ?? 0);
    const end = start + query.pageSize;
    return { status: "ok", value: { records: matching.slice(start, end), ...(end < matching.length ? { nextCursor: String(end) } : {}) } };
  },
}));

vi.mock("../../services/bff/src/interactions/entry-people", () => ({
  entryPeopleOf: async (_reader: unknown, interactions: Array<{ id: string }>) => ({
    peopleOf: new Map(interactions.map(({ id }) => {
      const row = store.rows.find((candidate) => candidate.id === id)!;
      return [id, [{ id: row.person, displayName: row.person, organisationName: null, roles: [{ id: row.role, name: row.role, retired: false }] }]];
    })),
  }),
}));

vi.mock("../../services/bff/src/interactions/interaction-types", () => ({
  interactionTypesOf: async () => new Map(),
  typeRefOf: (_types: unknown, code: string) => ({ code, name: code, retired: false }),
}));

const remove = registerTimelineEntryKind(interactionEntryKind);
afterAll(remove);
beforeEach(() => { store.rows = []; store.reads = 0; });

/** `count` rows for one person, each `hoursApart` before the one before it, starting `hoursAgo` before now. */
function add(count: number, options: { person?: string; role?: string; hoursAgo: number; hoursApart?: number; name?: string }): Row[] {
  const { person = "person-0", role = OTHER, hoursAgo, hoursApart = 1, name = "row" } = options;
  const rows = Array.from({ length: count }, (_, index) => {
    const id = `${name}-${String(index).padStart(4, "0")}`;
    return { id, subject: `Subject ${id}`, occurredAt: new Date(NOW.getTime() - (hoursAgo + index * hoursApart) * HOUR).toISOString(), person, role };
  });
  store.rows.push(...rows);
  return rows;
}

/** The ids the timeline must give, in the block's order. */
const inBlockOrder = (rows: readonly Row[]) => rows
  .map((row) => ({ id: row.id, key: sortKeyOf({ id: row.id, subject: row.subject, date: row.occurredAt, group: row.occurredAt > NOW.toISOString() ? "upcoming" : "history" }) }))
  .sort((a, b) => compareSortKeys(a.key, b.key))
  .map((one) => one.id);

const call = (filters: TimelineKindCall["filters"], people = ["person-0"]): TimelineKindCall => ({
  reader: {} as unknown as RegisterReader, subject: { recordType: "organisation", recordId: "organisation-1" }, subjectPeople: people, filters, now: NOW,
});

/** Follows every cursor; gives all the ids shown and, for each page, how many entries and store reads it took. */
async function walk(timeline: TimelineKindCall, pageSize = 25) {
  const cursorKey = createCursorKey();
  const ids: string[] = [];
  const pages: Array<{ entries: number; reads: number; more: boolean }> = [];
  let cursor: string | undefined;
  do {
    const before = store.reads;
    const page = await mergeTimeline({ call: timeline, pageSize, cursor, cursorKey });
    if (page.kind !== "page") throw new Error(page.kind);
    ids.push(...page.entries.map((entry) => entry.id));
    cursor = page.nextCursor;
    pages.push({ entries: page.entries.length, reads: store.reads - before, more: cursor !== undefined });
  } while (cursor !== undefined && pages.length < 60);
  expect(cursor, "the walk must end").toBeUndefined();
  return { ids, pages };
}

describe("FR-012 the 3-page limit is reached before the matches", () => {
  it("sc_004 no match in the first 3 store pages: the empty page carries on and the matches are found", async () => {
    add(700, { hoursAgo: 1 });
    const matches = add(2, { role: WANTED, hoursAgo: 800, name: "match" });
    const { ids, pages } = await walk(call({ role: WANTED }));
    expect(ids).toEqual(inBlockOrder(matches));
    expect(pages[0]).toMatchObject({ entries: 0, more: true });
    // One read of the empty upcoming group, and at most 3 of history.
    expect(Math.max(...pages.map((page) => page.reads))).toBeLessThanOrEqual(4);
  });

  it("sc_004 a few matches, then many others, then more matches", async () => {
    const near = add(3, { role: WANTED, hoursAgo: 1, name: "near" });
    add(650, { hoursAgo: 10 });
    const far = add(30, { role: WANTED, hoursAgo: 900, name: "far" });
    const { ids } = await walk(call({ person: "person-0", role: WANTED }));
    expect(ids).toEqual(inBlockOrder([...near, ...far]));
  });

  it("fr_004 no match at all ends, with nothing shown", async () => {
    add(700, { hoursAgo: 1 });
    expect((await walk(call({ role: WANTED }))).ids).toEqual([]);
  });

  it("fr_004 upcoming matches beyond the limit come before history ones", async () => {
    const later = add(1, { role: WANTED, hoursAgo: -900, name: "later" });
    add(350, { hoursAgo: -400, hoursApart: 1 });
    add(350, { hoursAgo: -750, name: "soon" });
    const past = add(2, { role: WANTED, hoursAgo: 5, name: "past" });
    expect((await walk(call({ role: WANTED }))).ids).toEqual(inBlockOrder([...later, ...past]));
  });
});

describe("FR-012 more than one chunk of people", () => {
  const people = Array.from({ length: 150 }, (_, index) => `person-${index}`);

  it("sc_004 one chunk's older match does not skip another chunk's unread newer matches", async () => {
    add(400, { hoursAgo: 1 });
    const firstChunk = add(2, { role: WANTED, hoursAgo: 500, name: "first-chunk" });
    const secondChunk = add(2, { person: "person-120", role: WANTED, hoursAgo: 900, name: "second-chunk" });
    const { ids } = await walk(call({ role: WANTED }, people));
    expect(ids).toEqual(inBlockOrder([...firstChunk, ...secondChunk]));
  });

  it("sc_004 a full page from one chunk does not skip another chunk's matches", async () => {
    add(400, { hoursAgo: 1 });
    const firstChunk = add(10, { role: WANTED, hoursAgo: 450, name: "first-chunk" });
    const secondChunk = add(60, { person: "person-120", role: WANTED, hoursAgo: 500, name: "second-chunk" });
    expect((await walk(call({ role: WANTED }, people))).ids).toEqual(inBlockOrder([...firstChunk, ...secondChunk]));
  });
});

describe("FR-004 many entries at the same instant", () => {
  it("sc_004 more than 3 store pages on one instant, with a role filter", async () => {
    const matches = add(40, { role: WANTED, hoursAgo: 5, hoursApart: 0, name: "same-match" });
    add(350, { hoursAgo: 5, hoursApart: 0, name: "same-other" });
    const older = add(1, { role: WANTED, hoursAgo: 8, name: "older" });
    expect((await walk(call({ role: WANTED }))).ids).toEqual(inBlockOrder([...matches, ...older]));
  });

  it("sc_004 more than the store pages of one request on one instant, with no filter", async () => {
    const same = add(200, { hoursAgo: 5, hoursApart: 0, name: "same" });
    const older = add(3, { hoursAgo: 8, name: "older" });
    expect((await walk(call({}))).ids).toEqual(inBlockOrder([...same, ...older]));
  });
});
