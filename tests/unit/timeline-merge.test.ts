// T013 (TS-19, TS-20 unit part; FR-001, FR-003, FR-004, FR-009, NFR-PERF-10, SYN-TIM-01): the backend side of the
// timeline building block, checked with two test-only entry kinds registered through the public
// `registerTimelineEntryKind`. The `commitment` kind reads the pack's commitments; the `note` kind holds a few
// history entries, including entries on the same date and time. Neither kind is part of the block (SC-008).
// Synthetic data only.
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { F042_OWN_G_ROW_ID } from "../support/f042-added-rows";
import { createCursorKey } from "../../services/bff/src/api/record-cursor";
import type { RegisterReader } from "../../services/bff/src/register/register-reads";
import {
  registerTimelineEntryKind,
  type SortKey,
  type TimelineEntry,
  type TimelineEntryKind,
  type TimelineFilterName,
  type TimelineGroup,
  type TimelineKindCall,
} from "../../services/bff/src/timeline/entry-kinds";
import {
  compareSortKeys,
  DEFAULT_PAGE_SIZE,
  mergeTimeline,
  sortKeyOf,
  type MergeOutcome,
} from "../../services/bff/src/timeline/timeline-merge";
import { isBriefingItem } from "../support/briefing-pack";

const NOW = new Date("2026-12-01T12:00:00Z"); // the interaction answer key's "now"
const PERSON_ID = "00000000-0000-4000-8000-0000000000a1";
const cursorKey = createCursorKey();

const removers: Array<() => void> = [];
afterEach(() => {
  while (removers.length > 0) removers.pop()!();
});

function register(kind: TimelineEntryKind): void {
  removers.push(registerTimelineEntryKind(kind));
}

function callWith(filters: TimelineKindCall["filters"] = {}, recordType: "person" | "organisation" = "person"): TimelineKindCall {
  return {
    reader: {} as unknown as RegisterReader, // the test kinds read no store
    subject: { recordType, recordId: PERSON_ID },
    subjectPeople: [PERSON_ID],
    filters,
    now: NOW,
  };
}

function entryOf(parts: { kind: string; id: string; group: TimelineGroup; date: string; subject: string; systemEntry?: boolean }): TimelineEntry {
  return {
    kind: parts.kind,
    id: parts.id,
    group: parts.group,
    systemEntry: parts.systemEntry ?? false,
    date: parts.date,
    hasTime: false,
    subject: parts.subject,
    status: { word: "Open", tone: "steady" },
    people: [],
    summary: null,
    source: null,
    path: `/${parts.kind}/${parts.id}`,
  };
}

/**
 * A kind over a fixed list of entries. It sorts them by the block's own sort key and answers "strictly after" with
 * the block's own comparison, as every real kind must. `readOrder` lets a test hand it the entries in another order.
 */
function kindOver(
  id: string,
  entries: readonly TimelineEntry[],
  supportedFilters: readonly TimelineFilterName[] = ["q"],
  recordTypes: TimelineEntryKind["recordTypes"] = ["person", "organisation"],
): TimelineEntryKind {
  return {
    id,
    recordTypes,
    supportedFilters,
    async page(_call, after, limit) {
      const inOrder = [...entries].sort((a, b) => compareSortKeys(sortKeyOf(a), sortKeyOf(b)));
      const remaining = after === null ? inOrder : inOrder.filter((entry) => compareSortKeys(sortKeyOf(entry), after) > 0);
      return { entries: remaining.slice(0, limit), hasMore: remaining.length > limit };
    },
  };
}

/** The pack's commitments: overdue = due before now and not done; upcoming = due later; the others are not shown. */
function packCommitments(): TimelineEntry[] {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as {
    records: Array<{ itemId: string; mockSeedForm: Record<string, unknown> }>;
  };
  return seed.records
    // F-030's briefing rows (numbered from 30001) are a case set of their own, with a long list of commitments for one person; the
    // earlier features' order is of the commitments before them.
    .filter((record) => !isBriefingItem(record.itemId))
    .map((record) => record.mockSeedForm)
    // F-034 (FR-033) seeds one commitment with no due date, brought over from the old system; it has no place in this order.
    .filter((row) => row["@srih.entitySet"] === "srih_commitments" && row.srih_status !== "done" && row.srih_duedate !== undefined)
    .map((row) => {
      const date = `${String(row.srih_duedate)}T00:00:00Z`;
      const group: TimelineGroup = new Date(date) < NOW ? "overdue" : "upcoming";
      return entryOf({ kind: "commitment", id: String(row.srih_commitmentid), group, date, subject: String(row.srih_title) });
    });
}

const NOTES = [
  entryOf({ kind: "note", id: "note-a", group: "history", date: "2026-11-30T01:00:00Z", subject: "Zeta" }),
  entryOf({ kind: "note", id: "note-b", group: "history", date: "2026-11-28T03:00:00Z", subject: "Beta" }),
  entryOf({ kind: "note", id: "note-c", group: "history", date: "2026-11-28T03:00:00Z", subject: "alpha" }),
  entryOf({ kind: "note", id: "note-d", group: "history", date: "2026-11-28T03:00:00Z", subject: "alpha" }),
  entryOf({ kind: "note", id: "note-e", group: "history", date: "2026-10-01T00:00:00Z", subject: "Old" }),
  entryOf({ kind: "note", id: "note-f", group: "upcoming", date: "2026-12-10T00:00:00Z", subject: "Soon" }),
];

/**
 * The answer key's order of the commitments: overdue oldest due first, then upcoming soonest first. The key puts commitments due
 * on the same day in id order; the block's own rule for entries on one date is subject, then id (FR-009), and since F-021's pack
 * added many commitments due on the same day, the key's ties are put in the block's order here. The days stay the key's.
 */
function keyCommitmentOrder(): string[] {
  const byId = new Map(packCommitments().map((entry) => [entry.id, entry]));
  // The key also lists F-030's commitments, which `packCommitments` leaves out.
  const ids = (JSON.parse(readFileSync("data/synthetic/answer-key/interaction-answer-key.json", "utf8")) as { commitmentOrder: string[] }).commitmentOrder.filter((id) => byId.has(id));
  const sameDay = (first: string, second: string) => byId.get(first)!.date === byId.get(second)!.date;
  const ordered: string[] = [];
  for (let start = 0; start < ids.length;) {
    let end = start + 1;
    while (end < ids.length && sameDay(ids[start], ids[end])) end += 1;
    ordered.push(...ids.slice(start, end).sort((first, second) => compareSortKeys(sortKeyOf(byId.get(first)!), sortKeyOf(byId.get(second)!))));
    start = end;
  }
  return ordered;
}

function pageOf(outcome: MergeOutcome) {
  if (outcome.kind !== "page") throw new Error(`Expected a page, got ${outcome.kind}.`);
  return outcome;
}

/** Follows every cursor from the first page and returns each page's entry ids. */
async function walk(call: TimelineKindCall, pageSize: number): Promise<string[][]> {
  const pages: string[][] = [];
  let cursor: string | undefined;
  do {
    const page = pageOf(await mergeTimeline({ call, pageSize, cursor, cursorKey }));
    pages.push(page.entries.map((entry) => entry.id));
    cursor = page.nextCursor;
  } while (cursor !== undefined && pages.length < 1000);
  return pages;
}

describe("a kind that stopped reading before it filled the page (T046)", () => {
  /** Reads nothing on the first call but says how far it got; the second call finds its one entry. */
  function slowKind(readUpTo: SortKey, found: TimelineEntry, asked: Array<SortKey | null>): TimelineEntryKind {
    return {
      id: "slow",
      recordTypes: ["person"],
      supportedFilters: [],
      async page(_call, after) {
        asked.push(after);
        return after === null ? { entries: [], hasMore: true, readUpTo } : { entries: [found], hasMore: false };
      },
    };
  }

  it("fr_006 the page carries on from there, and holds back what another kind has beyond it", async () => {
    const upTo = { ...sortKeyOf({ group: "history", date: "2026-11-29T00:00:00Z", subject: "", id: "" }) };
    const found = entryOf({ kind: "slow", id: "slow-a", group: "history", date: "2026-11-29T00:00:00Z", subject: "Found" });
    const asked: Array<SortKey | null> = [];
    register(slowKind(upTo, found, asked));
    register(kindOver("note", NOTES, []));

    const pages = await walk(callWith(), DEFAULT_PAGE_SIZE);

    // note-f is upcoming and note-a is dated before the place reached; the older notes wait for the next page.
    expect(pages).toEqual([["note-f", "note-a"], ["slow-a", "note-c", "note-d", "note-b", "note-e"]]);
    expect(asked[1]).toEqual(upTo);
  });

  it("fr_006 an empty page still gives the way to carry on", async () => {
    const upTo = sortKeyOf({ group: "history", date: "2026-11-29T00:00:00Z", subject: "", id: "" });
    const found = entryOf({ kind: "slow", id: "slow-a", group: "history", date: "2026-11-01T00:00:00Z", subject: "Found" });
    register(slowKind(upTo, found, []));

    expect(await walk(callWith(), DEFAULT_PAGE_SIZE)).toEqual([[], ["slow-a"]]);
  });
});

describe("the pack's commitments as a second entry kind (Story 8 scenario 1)", () => {
  const overdueCount = () => packCommitments().filter((entry) => entry.group === "overdue").length;

  it("guard: F-042 adds exactly one commitment to the pack, its own-G test commitment, and the key lists the same commitments", () => {
    const packIds = packCommitments().map((entry) => entry.id);
    expect(packIds.filter((id) => id === F042_OWN_G_ROW_ID)).toEqual([F042_OWN_G_ROW_ID]);
    expect([...keyCommitmentOrder()].sort()).toEqual([...packIds].sort());
  });

  it("fr_003 the pack holds at least 3 overdue commitments and the upcoming ones the pack added", () => {
    const commitments = packCommitments();
    // Three of F-005's, and since the merge one of F-050's that is past its due date.
    expect(overdueCount()).toBeGreaterThanOrEqual(3);
    expect(commitments.filter((entry) => entry.group === "upcoming").length).toBeGreaterThanOrEqual(2);
  });

  it("fr_001 gives overdue first (oldest due first), then upcoming (soonest first), as the answer key orders them", async () => {
    register(kindOver("commitment", packCommitments()));
    const pages = await walk(callWith(), 100);
    expect(pages).toHaveLength(1);
    expect(pages[0]).toEqual(keyCommitmentOrder());
  });

  it("fr_001 puts overdue before upcoming before history across two kinds, each group in its own order", async () => {
    register(kindOver("commitment", packCommitments()));
    register(kindOver("note", NOTES));
    // With the notes the pack holds more than 100 entries (F-042 adds the own-G commitment), so the answer is every page of 100 in turn.
    const ids = (await walk(callWith(), 100)).flat();
    const commitmentIds = keyCommitmentOrder();
    // The one upcoming note falls among the upcoming commitments by its date.
    // A commitment due the same day as the note is before it when its subject sorts first (FR-009), so the block's key decides.
    const note = NOTES.find((entry) => entry.id === "note-f")!;
    const dueBeforeNote = packCommitments().filter((entry) => entry.group === "upcoming" && compareSortKeys(sortKeyOf(entry), sortKeyOf(note)) < 0).length;
    const notePlace = overdueCount() + dueBeforeNote;
    const expected = [
      ...commitmentIds.slice(0, notePlace), // overdue, oldest due first, then those due before the note
      "note-f", // due 10 Dec 2026
      ...commitmentIds.slice(notePlace),
      "note-a", // history, newest first
      "note-c", // three on the same date and time: subject (case folded), then id
      "note-d",
      "note-b",
      "note-e",
    ];
    expect(ids).toEqual(expected);
  });
});

describe("a stable order (FR-009, FR-004)", () => {
  it("fr_009 sorts two entries on the same date and time by subject, then id, on every run and whatever order they arrive in", async () => {
    register(kindOver("note", [...NOTES].reverse()));
    const first = (await walk(callWith(), 100))[0];
    removers.pop()!();
    register(kindOver("note", NOTES));
    const second = (await walk(callWith(), 100))[0];
    expect(first).toEqual(second);
    expect(first.filter((id) => ["note-b", "note-c", "note-d"].includes(id))).toEqual(["note-c", "note-d", "note-b"]);
  });

  it.each([1, 25, 100])("fr_004 pages of %i repeat and miss nothing", async (pageSize) => {
    register(kindOver("commitment", packCommitments()));
    register(kindOver("note", NOTES));
    // The pages of 100, the largest the block gives, joined: the order the other sizes must reproduce. With F-042's own-G
    // commitment there are 101 entries in all, so the last falls on a second page ("page follows position", DEC-F031-PACK-01).
    const everything = (await walk(callWith(), 100)).flat();
    const pages = await walk(callWith(), pageSize);
    expect(pages.flat()).toEqual(everything);
    expect(new Set(pages.flat()).size).toBe(everything.length);
    for (const page of pages.slice(0, -1)) expect(page).toHaveLength(pageSize);
    expect(pages.at(-1)!.length).toBeLessThanOrEqual(pageSize);
    // The same walk again gives the same pages.
    expect(await walk(callWith(), pageSize)).toEqual(pages);
  });

  it("fr_004 gives no next cursor when the last page is exactly full", async () => {
    register(kindOver("note", NOTES));
    const page = pageOf(await mergeTimeline({ call: callWith(), pageSize: NOTES.length, cursorKey }));
    expect(page.entries).toHaveLength(NOTES.length);
    expect(page.nextCursor).toBeUndefined();
  });

  it("nfr_perf_10 uses a page of 25 when none is asked for, and refuses a size outside 1 to 100", async () => {
    expect(DEFAULT_PAGE_SIZE).toBe(25);
    register(kindOver("commitment", packCommitments()));
    const page = pageOf(await mergeTimeline({ call: callWith(), cursorKey }));
    expect(page.entries).toHaveLength(Math.min(25, packCommitments().length));
    await expect(mergeTimeline({ call: callWith(), pageSize: 0, cursorKey })).rejects.toThrow(RangeError);
    await expect(mergeTimeline({ call: callWith(), pageSize: 101, cursorKey })).rejects.toThrow(RangeError);
  });

  it("fr_004 shows an entry once when a kind returns it twice (de-duplicated by kind and id)", async () => {
    register(kindOver("note", [...NOTES, NOTES[0]]));
    const [ids] = await walk(callWith(), 100);
    expect(ids.filter((id) => id === "note-a")).toHaveLength(1);
    expect(ids).toHaveLength(NOTES.length);
  });

  it("t_04 refuses a cursor that was changed, or made for another timeline or page size", async () => {
    register(kindOver("note", NOTES));
    const first = pageOf(await mergeTimeline({ call: callWith(), pageSize: 2, cursorKey }));
    expect(first.nextCursor).toBeDefined();
    const changed = `${first.nextCursor!.slice(0, -2)}AA`;
    expect((await mergeTimeline({ call: callWith(), pageSize: 2, cursor: changed, cursorKey })).kind).toBe("bad_cursor");
    const otherSubject = callWith({}, "organisation");
    expect((await mergeTimeline({ call: otherSubject, pageSize: 2, cursor: first.nextCursor, cursorKey })).kind).toBe("bad_cursor");
    expect((await mergeTimeline({ call: callWith(), pageSize: 3, cursor: first.nextCursor, cursorKey })).kind).toBe("bad_cursor");
    expect((await mergeTimeline({ call: callWith({ q: "x" }), pageSize: 2, cursor: first.nextCursor, cursorKey })).kind).toBe("bad_cursor");
    expect((await mergeTimeline({ call: callWith(), pageSize: 2, cursor: first.nextCursor, cursorKey: createCursorKey() })).kind).toBe("bad_cursor");
  });
});

describe("what a kind may contribute (FR-003)", () => {
  it("fr_003 a kind that does not support a chosen filter contributes nothing while it is set", async () => {
    register(kindOver("commitment", packCommitments(), ["q"]));
    register(kindOver("note", NOTES, ["q", "role"]));
    const withoutFilter = (await walk(callWith(), 100))[0];
    expect(withoutFilter.some((id) => id.startsWith("5eed0005"))).toBe(true);
    const withRole = (await walk(callWith({ role: "00000000-0000-4000-8000-0000000000b1" }), 100))[0];
    expect(withRole.some((id) => id.startsWith("5eed0005"))).toBe(false);
    expect(withRole.filter((id) => id.startsWith("note-"))).toHaveLength(NOTES.length);
    // Clearing the filter brings the kind back.
    expect((await walk(callWith({}), 100))[0]).toEqual(withoutFilter);
  });

  it("fr_003 a kind contributes only to the record types it names", async () => {
    register(kindOver("note", NOTES, ["q"], ["person"]));
    expect((await walk(callWith({}, "person"), 100))[0]).toHaveLength(NOTES.length);
    expect((await walk(callWith({}, "organisation"), 100))[0]).toEqual([]);
  });

  it("fr_003 gives an empty page and no cursor when no kind is registered", async () => {
    const page = pageOf(await mergeTimeline({ call: callWith(), cursorKey }));
    expect(page.entries).toEqual([]);
    expect(page.nextCursor).toBeUndefined();
  });

  it("fr_006 fails the whole page when one kind fails, and never shows a partial page", async () => {
    register(kindOver("note", NOTES));
    register({ ...kindOver("broken", []), page: async () => { throw new Error("the kind could not read its records"); } });
    await expect(mergeTimeline({ call: callWith(), cursorKey })).rejects.toThrow("the kind could not read its records");
  });

  it("fr_003 refuses a kind id outside the pattern, and a second kind with an id already registered", () => {
    expect(() => registerTimelineEntryKind(kindOver("Bad_Id", []))).toThrow();
    register(kindOver("note", NOTES));
    expect(() => registerTimelineEntryKind(kindOver("note", NOTES))).toThrow();
  });

  it("fr_003 the way back removes the kind, so a later registration of the same id works", async () => {
    const remove = registerTimelineEntryKind(kindOver("note", NOTES));
    remove();
    register(kindOver("note", NOTES.slice(0, 1)));
    expect((await walk(callWith(), 100))[0]).toEqual(["note-a"]);
  });

  it("fr_003 asks each kind for the page size, so a page never reads more than size per kind", async () => {
    const asked: number[] = [];
    register({ ...kindOver("note", NOTES), page: async (_call, _after, limit) => { asked.push(limit); return { entries: [], hasMore: false }; } });
    await mergeTimeline({ call: callWith(), pageSize: 7, cursorKey });
    expect(asked).toEqual([7]);
  });
});
