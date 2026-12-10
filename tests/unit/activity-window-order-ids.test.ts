// F-035 T012 (TS-18; FR-001, FR-011, FR-016, FR-019; data-model.md section 4, research R-05, R-07, R-08): the 30-day window
// in Canberra calendar days with an injected clock, the sort key and the keyset merge over five sources, the higher of two
// sensitivity levels, and the stable ids (UUID version 5) of entries, follows, mentions, marks and overdue items.
// Written first: it fails until T013 and T014 build `act/feed-window.ts`, `act/activity-ids.ts`, `act/feed-merge.ts` and
// `act/item-access.ts`.
import { describe, expect, it } from "vitest";
import {
  activityId, followId, mentionKeyOf, mentionRowId, notedMarkId, overdueItemId,
} from "../../services/bff/src/activity/activity-ids";
import { windowStartOf, isInWindow } from "../../services/bff/src/activity/feed-window";
import { cursorKeyOf, keyOfCursor, mergeSources, pageOf, type FeedKey } from "../../services/bff/src/activity/feed-merge";
import { higherLevel } from "../../services/bff/src/activity/item-access";

describe("TS-18 the window starts at Canberra midnight 30 days before the request's Canberra date", () => {
  // Canberra is UTC+11 in summer (daylight saving) and UTC+10 in winter. The clocks went forward on 4 Oct 2026 and go back on 4 Apr 2027.
  it("fr_001 in summer, 00:00 Canberra on the date 30 days earlier is 13:00 UTC the day before that", () => {
    // Request: 10 Dec 2026 at 09:00 Canberra (22:00 UTC on the 9th). Its Canberra date is 10 Dec; 30 days earlier is 10 Nov.
    expect(windowStartOf(new Date("2026-12-09T22:00:00Z")).toISOString()).toBe("2026-11-09T13:00:00.000Z");
  });

  it("fr_001 the Canberra date, not the UTC date, decides: 13:30 UTC on the 9th is already the 10th in Canberra", () => {
    expect(windowStartOf(new Date("2026-12-09T13:30:00Z")).toISOString()).toBe("2026-11-09T13:00:00.000Z");
    expect(windowStartOf(new Date("2026-12-09T12:30:00Z")).toISOString()).toBe("2026-11-08T13:00:00.000Z");
  });

  it("fr_001 across the daylight-saving change the window still starts at local midnight (UTC+10 before 4 Oct, +11 after)", () => {
    // Request: 3 Nov 2026 Canberra. 30 days earlier is 4 Oct 2026, the day the clocks went forward: midnight was still UTC+10.
    expect(windowStartOf(new Date("2026-11-03T05:00:00Z")).toISOString()).toBe("2026-10-03T14:00:00.000Z");
    // Request: 20 Oct 2026. 30 days earlier is 20 Sep (UTC+10): midnight is 14:00 UTC on the 19th.
    expect(windowStartOf(new Date("2026-10-20T05:00:00Z")).toISOString()).toBe("2026-09-19T14:00:00.000Z");
  });

  it("fr_001 a change at any time on the 30th day before is listed and one on the 31st day before is not", () => {
    const now = new Date("2026-12-09T22:00:00Z"); // 10 Dec, Canberra
    const start = windowStartOf(now);
    expect(isInWindow("2026-11-09T13:00:00.000Z", start)).toBe(true); // 00:00 on 10 Nov, the 30th day before
    expect(isInWindow("2026-11-10T12:59:59.000Z", start)).toBe(true); // 23:59 on 10 Nov
    expect(isInWindow("2026-11-09T12:59:59.000Z", start)).toBe(false); // 23:59 on 9 Nov, the 31st day before
  });

  it("fr_001 an item with no readable time is not in the window (fail closed)", () => {
    expect(isInWindow("not a time", windowStartOf(new Date("2026-12-09T22:00:00Z")))).toBe(false);
  });
});

const item = (id: string, occurredOn: string, savedOn: string, itemKind = "change"): FeedKey & { id: string } => ({ occurredOn, savedOn, itemKind, id });

describe("TS-18 sort key, merge, de-duplicate and keyset cursor", () => {
  it("fr_001 sorts occurredOn desc, then savedOn desc, then itemKind, then id", () => {
    const merged = mergeSources([[
      item("b", "2026-12-01T00:00:00Z", "2026-12-01T00:00:01Z", "change"),
      item("a", "2026-12-01T00:00:00Z", "2026-12-01T00:00:01Z", "change"),
      item("c", "2026-12-01T00:00:00Z", "2026-12-01T00:00:05Z", "change"),
      item("d", "2026-12-02T00:00:00Z", "2026-12-01T00:00:00Z", "mention"),
      item("e", "2026-12-01T00:00:00Z", "2026-12-01T00:00:01Z", "commitment-change"),
    ]]);
    expect(merged.map((one) => one.id)).toEqual(["d", "c", "a", "b", "e"]);
  });

  it("fr_001 an item in two sources appears once", () => {
    const shared = item("x", "2026-12-01T00:00:00Z", "2026-12-01T00:00:00Z");
    expect(mergeSources([[shared], [{ ...shared }], [item("y", "2026-11-30T00:00:00Z", "2026-11-30T00:00:00Z")]]).map((one) => one.id)).toEqual(["x", "y"]);
  });

  it("fr_001 the same id in two item kinds is two items", () => {
    expect(mergeSources([[item("x", "2026-12-01T00:00:00Z", "2026-12-01T00:00:00Z", "change")], [item("x", "2026-12-01T00:00:00Z", "2026-12-01T00:00:00Z", "mention")]])).toHaveLength(2);
  });

  it("fr_001 paging five sources of 7 items each by 4 repeats nothing and skips nothing", () => {
    const sources = [0, 1, 2, 3, 4].map((source) => Array.from({ length: 7 }, (_, index) => {
      const minute = String((source * 7 + index) % 50).padStart(2, "0"); // some equal times, so the later keys decide
      return item(`s${source}-${index}`, `2026-12-01T10:${minute}:00Z`, `2026-12-01T11:${String(index).padStart(2, "0")}:00Z`, ["change", "mention", "commitment-change", "overdue", "change"][source]);
    }));
    const all = mergeSources(sources);
    expect(all).toHaveLength(35);
    const seen: string[] = [];
    let after: FeedKey | undefined;
    for (let pages = 0; pages < 20; pages += 1) {
      const page = pageOf(all, 4, after);
      seen.push(...page.items.map((one) => one.id));
      if (page.next === undefined) break;
      after = page.next;
    }
    expect(seen).toEqual(all.map((one) => one.id));
    expect(new Set(seen).size).toBe(35);
  });

  it("fr_001 a page of 4 from a list of 4 has no next key, and an empty list gives an empty page", () => {
    const four = mergeSources([[1, 2, 3, 4].map((n) => item(`i${n}`, `2026-12-0${n}T00:00:00Z`, "2026-12-01T00:00:00Z"))]);
    expect(pageOf(four, 4).next).toBeUndefined();
    expect(pageOf([], 4)).toEqual({ items: [], next: undefined });
  });

  it("fr_001 a key survives the cursor text round trip, and text that is not a key is refused", () => {
    const key = { occurredOn: "2026-12-01T00:00:00Z", savedOn: "2026-12-01T00:00:01Z", itemKind: "change", id: "abc" };
    expect(keyOfCursor(cursorKeyOf(key))).toEqual(key);
    for (const bad of ["", "not base64 {", Buffer.from("[]").toString("base64url"), Buffer.from('{"occurredOn":1}').toString("base64url")]) {
      expect(keyOfCursor(bad), bad).toBeUndefined();
    }
  });
});

describe("TS-18 the higher of two sensitivity levels", () => {
  it("fr_011 the higher level wins, in either order", () => {
    expect(higherLevel("general", "sensitive")).toBe("sensitive");
    expect(higherLevel("restricted", "sensitive")).toBe("restricted");
    expect(higherLevel("general", "general")).toBe("general");
  });

  it("fr_011 an unreadable level gives the most restrictive (P7)", () => {
    expect(higherLevel("general", undefined)).toBe("restricted");
    expect(higherLevel(undefined, undefined)).toBe("restricted");
    expect(higherLevel("general", "not a level" as never)).toBe("restricted");
  });
});

describe("TS-18 ids are version 5 UUIDs, stable for the same inputs and distinct per key", () => {
  const V5 = /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  const A = "00000000-0000-4000-8000-0000000000a1";
  const B = "00000000-0000-4000-8000-0000000000b2";
  const R = "00000000-0000-4000-8000-0000000000c3";

  it("fr_016 an entry's id is stable and holds the revision, the record, the kind, the related record and the person", () => {
    const base = { record: R, change: "owner-added", revision: "3", related: undefined, person: A } as const;
    expect(activityId(base)).toMatch(V5);
    expect(activityId({ ...base })).toBe(activityId(base));
    for (const changed of [{ revision: "4" }, { record: B }, { change: "owner-removed" }, { related: B }, { person: B }] as const) {
      expect(activityId({ ...base, ...changed }), JSON.stringify(changed)).not.toBe(activityId(base));
    }
  });

  it("fr_016 an entry's id has no call time: the same change sent in a new door call gives the same id", () => {
    const base = { record: R, change: "created", revision: "1" } as const;
    const first = activityId(base);
    const later = activityId({ ...base });
    expect(later).toBe(first);
    // The function takes no clock at all.
    expect(activityId.length).toBe(1);
  });

  it("fr_016 a follow's id is per follower and record: two tabs and a retry give one row", () => {
    const base = { follower: A, recordTable: "person", record: R } as const;
    expect(followId(base)).toMatch(V5);
    expect(followId({ ...base })).toBe(followId(base));
    expect(followId({ ...base, follower: B })).not.toBe(followId(base));
    expect(followId({ ...base, recordTable: "organisation" })).not.toBe(followId(base));
  });

  it("fr_016 a mention row's id holds the Canberra day: the same day gives one row, a later day a new one", () => {
    const base = { author: A, recipient: B, recordTable: "person", record: R, canberraDay: "2026-12-10" } as const;
    expect(mentionRowId(base)).toMatch(V5);
    expect(mentionRowId({ ...base })).toBe(mentionRowId(base));
    expect(mentionRowId({ ...base, canberraDay: "2026-12-11" })).not.toBe(mentionRowId(base));
    expect(mentionRowId({ ...base, recipient: A })).not.toBe(mentionRowId(base));
  });

  it("fr_016 a mention key is per author and Idempotency-Key", () => {
    expect(mentionKeyOf({ author: A, idempotencyKey: "k1" })).toMatch(V5);
    expect(mentionKeyOf({ author: A, idempotencyKey: "k1" })).toBe(mentionKeyOf({ author: A, idempotencyKey: "k1" }));
    expect(mentionKeyOf({ author: A, idempotencyKey: "k2" })).not.toBe(mentionKeyOf({ author: A, idempotencyKey: "k1" }));
    expect(mentionKeyOf({ author: B, idempotencyKey: "k1" })).not.toBe(mentionKeyOf({ author: A, idempotencyKey: "k1" }));
  });

  it("fr_019 a mark's id is per user, item kind and item; an overdue item's id is per commitment and due date", () => {
    const mark = { notedBy: A, itemKind: "change", itemId: R } as const;
    expect(notedMarkId(mark)).toMatch(V5);
    expect(notedMarkId({ ...mark })).toBe(notedMarkId(mark));
    expect(notedMarkId({ ...mark, notedBy: B })).not.toBe(notedMarkId(mark));
    expect(notedMarkId({ ...mark, itemKind: "mention" })).not.toBe(notedMarkId(mark));
    expect(overdueItemId({ commitment: R, dueDate: "2026-12-01" })).toMatch(V5);
    expect(overdueItemId({ commitment: R, dueDate: "2026-12-01" })).toBe(overdueItemId({ commitment: R, dueDate: "2026-12-01" }));
    expect(overdueItemId({ commitment: R, dueDate: "2026-12-02" })).not.toBe(overdueItemId({ commitment: R, dueDate: "2026-12-01" }));
  });

  it("fr_016 the six kinds of id never collide for the same inputs", () => {
    const ids = [
      activityId({ record: R, change: "created", revision: "1" }),
      followId({ follower: A, recordTable: "person", record: R }),
      mentionRowId({ author: A, recipient: B, recordTable: "person", record: R, canberraDay: "2026-12-10" }),
      mentionKeyOf({ author: A, idempotencyKey: "k" }),
      notedMarkId({ notedBy: A, itemKind: "change", itemId: R }),
      overdueItemId({ commitment: R, dueDate: "2026-12-10" }),
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });
});
