// F-021 T077 (TS-29; FR-031): what Home draws from the commitment summary: the hero line, and the rows of the "Due soon" card.
import { describe, expect, it } from "vitest";
import { dueSoonItemsOf, heroWordsOf } from "./commitment-hero-part";
import type { CommitmentRow } from "./commitment-client";

const OWNER = { id: "00000000-0000-4000-8000-000000000001", displayName: "Synth Owner" };
const row = (over: Partial<CommitmentRow>): CommitmentRow => ({
  id: "00000000-0000-4000-8000-0000000000aa", title: "Send the plan", madeBy: "client", owner: OWNER, dueDate: "2026-12-10", status: "open",
  dueState: "due-soon", pinnedGroup: "due-soon", boardColumn: "open", sensitivity: "general", ...over,
});
const summary = (over: Partial<{ mayOpenList: boolean; dueThisWeek: number; dueSoon: CommitmentRow[]; dueSoonTotal: number }> = {}) =>
  ({ mayOpenList: true, dueThisWeek: 0, dueSoon: [], dueSoonTotal: 0, ...over });

describe("heroWordsOf", () => {
  it("says the count in the plural, and in the singular for one", () => {
    expect(heroWordsOf(summary({ dueThisWeek: 6 }))).toBe("6 commitments due this week");
    expect(heroWordsOf(summary({ dueThisWeek: 1 }))).toBe("1 commitment due this week");
  });

  it("says nothing for none, or for a user who may not open the list", () => {
    expect(heroWordsOf(summary({ dueThisWeek: 0 }))).toBeNull();
    expect(heroWordsOf(summary({ mayOpenList: false, dueThisWeek: 3 }))).toBeNull();
  });
});

describe("dueSoonItemsOf", () => {
  it("makes one item for each row, in the reply's order, with the word the row's due state gives", () => {
    const items = dueSoonItemsOf(summary({ dueSoon: [row({ id: "00000000-0000-4000-8000-0000000000b1", dueState: "overdue", pinnedGroup: "overdue" }), row({})], dueSoonTotal: 2 }));
    expect(items.map((item) => item.statusWord)).toEqual(["Overdue", "Due soon"]);
    expect(items[0]).toMatchObject({ title: "Send the plan", href: "/my-commitments/00000000-0000-4000-8000-0000000000b1", kind: "commitment", dueDate: "2026-12-10", sensitivity: "general" });
  });

  it("carries the hub's own trust facts, with no scope word", () => {
    const [item] = dueSoonItemsOf(summary({ dueSoon: [row({})], dueSoonTotal: 1 }));
    expect(item.trust).toMatchObject({ source: "hub", sourceLink: null, unverified: false, aiSuggestedFields: [] });
    expect(item.trust.whoCanSee).not.toMatch(/scope/i);
  });

  it("gives no items to a user who may not open the list", () => {
    expect(dueSoonItemsOf(summary({ mayOpenList: false, dueSoon: [row({})] }))).toEqual([]);
  });
});
