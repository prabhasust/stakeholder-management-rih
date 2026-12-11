// F-035 T031 (TS-12 read part; FR-019, FR-020, Story 4 sc. 3, 4, 5, 6): what a caller sees of "Noted" on one feed item.
// The caller's own mark is `myMark`. Only an item's actor (or a mention's author) sees who noted it, at most 50 colleagues,
// oldest first, and never a colleague who may no longer open the record. A system entry's marks are seen only by their noter.
// A mention's author also sees each reached colleague's `notedOn`. Pure: stub rows in, views out.
import { describe, expect, it } from "vitest";
import { MAX_NOTED_BY, mentionRecipientsOf, notedViewOf, type NotedRow } from "../../services/bff/src/activity/noted-views";

const ME = "00000000-0000-4000-8000-000000000001";
const ANA = "00000000-0000-4000-8000-000000000002";
const BEN = "00000000-0000-4000-8000-000000000003";
const CAL = "00000000-0000-4000-8000-000000000004";
const names: Record<string, string> = { [ME]: "Me Tester", [ANA]: "Ana Synthetic", [BEN]: "Ben Synthetic", [CAL]: "Cal Synthetic" };
const refOf = (id: string) => ({ id, displayName: names[id] ?? "Synthetic Colleague" });

const mark = (notedBy: string, notedOn: string, extra: Partial<NotedRow> = {}): NotedRow => ({
  notedBy, itemAuthor: ME, itemKind: "change", itemId: "item-1", noted: true, notedOn, ...extra,
});
const everyoneMayOpen = () => true;

describe("TS-12 myMark is the caller's own mark", () => {
  it("is set from the caller's own row that is still noted, and null once it is taken away", () => {
    const view = notedViewOf({ me: ANA, itemActor: ME, marks: [mark(ANA, "2026-01-02T00:00:00Z")], mayStillOpen: everyoneMayOpen, refOf });
    expect(view.myMark).toEqual({ notedOn: "2026-01-02T00:00:00Z" });
    const taken = notedViewOf({ me: ANA, itemActor: ME, marks: [mark(ANA, "2026-01-02T00:00:00Z", { noted: false })], mayStillOpen: everyoneMayOpen, refOf });
    expect(taken.myMark).toBeNull();
  });

  it("ignores another user's mark", () => {
    const view = notedViewOf({ me: CAL, itemActor: ME, marks: [mark(ANA, "2026-01-02T00:00:00Z")], mayStillOpen: everyoneMayOpen, refOf });
    expect(view.myMark).toBeNull();
  });
});

describe("TS-12 notedBy is seen only by the item's actor", () => {
  it("lists the colleagues who noted it, oldest first, to the actor", () => {
    const marks = [mark(BEN, "2026-01-05T00:00:00Z"), mark(ANA, "2026-01-03T00:00:00Z")];
    const view = notedViewOf({ me: ME, itemActor: ME, marks, mayStillOpen: everyoneMayOpen, refOf });
    expect(view.notedBy).toEqual([
      { colleague: refOf(ANA), notedOn: "2026-01-03T00:00:00Z" },
      { colleague: refOf(BEN), notedOn: "2026-01-05T00:00:00Z" },
    ]);
  });

  it("is an empty list ('Not noted yet') for the actor when nobody noted it or every mark was taken away", () => {
    const none = notedViewOf({ me: ME, itemActor: ME, marks: [], mayStillOpen: everyoneMayOpen, refOf });
    expect(none.notedBy).toEqual([]);
    const taken = notedViewOf({ me: ME, itemActor: ME, marks: [mark(ANA, "2026-01-03T00:00:00Z", { noted: false })], mayStillOpen: everyoneMayOpen, refOf });
    expect(taken.notedBy).toEqual([]);
  });

  it("is null for any other user, even when marks exist", () => {
    const view = notedViewOf({ me: ANA, itemActor: ME, marks: [mark(ANA, "2026-01-03T00:00:00Z")], mayStillOpen: everyoneMayOpen, refOf });
    expect(view.notedBy).toBeNull();
  });

  it("leaves out a noter who may no longer open the record", () => {
    const marks = [mark(ANA, "2026-01-03T00:00:00Z"), mark(BEN, "2026-01-04T00:00:00Z")];
    const view = notedViewOf({ me: ME, itemActor: ME, marks, mayStillOpen: (user) => user !== ANA, refOf });
    expect(view.notedBy?.map((entry) => entry.colleague.id)).toEqual([BEN]);
  });

  it("lists at most 50 colleagues, the oldest 50", () => {
    const marks = Array.from({ length: 60 }, (_, index) => mark(`00000000-0000-4000-8000-${String(1000 + index).padStart(12, "0")}`, `2026-01-01T00:${String(index).padStart(2, "0")}:00Z`));
    const view = notedViewOf({ me: ME, itemActor: ME, marks, mayStillOpen: everyoneMayOpen, refOf });
    expect(MAX_NOTED_BY).toBe(50);
    expect(view.notedBy).toHaveLength(50);
    expect(view.notedBy?.[0].notedOn).toBe("2026-01-01T00:00:00Z");
    expect(view.notedBy?.[49].notedOn).toBe("2026-01-01T00:49:00Z");
  });
});

describe("TS-12 a system entry's marks are seen only by their noter", () => {
  it("gives notedBy null to everyone (there is no author) and myMark to the noter alone", () => {
    const marks = [mark(ANA, "2026-01-03T00:00:00Z", { itemAuthor: null })];
    const noter = notedViewOf({ me: ANA, itemActor: null, marks, mayStillOpen: everyoneMayOpen, refOf });
    const other = notedViewOf({ me: BEN, itemActor: null, marks, mayStillOpen: everyoneMayOpen, refOf });
    expect(noter.notedBy).toBeNull();
    expect(noter.myMark).toEqual({ notedOn: "2026-01-03T00:00:00Z" });
    expect(other.notedBy).toBeNull();
    expect(other.myMark).toBeNull();
  });
});

describe("TS-12 a mention's author sees each reached colleague's notedOn", () => {
  const reached = [ANA, BEN, CAL];
  it("gives notedOn for a colleague who noted it and null for one who did not, leaving out one who may not open the record", () => {
    const marks = [mark(ANA, "2026-01-03T00:00:00Z", { itemKind: "mention" }), mark(CAL, "2026-01-04T00:00:00Z", { itemKind: "mention", noted: false })];
    const recipients = mentionRecipientsOf({ reached, marks, mayStillOpen: (user) => user !== BEN, refOf });
    expect(recipients).toEqual([
      { colleague: refOf(ANA), notedOn: "2026-01-03T00:00:00Z" },
      { colleague: refOf(CAL), notedOn: null },
    ]);
  });
});
