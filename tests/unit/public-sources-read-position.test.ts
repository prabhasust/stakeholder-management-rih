// T035 (rules half): the read position of CON-15 as plain functions (FR-013, NFR-INT-03, ADR-F037-03; T-POS-01 to
// T-POS-03, T-EDGE-01). A position is a value the caller keeps: the time read up to and the items already returned at
// that exact time. The connector never stores it. The reads that use these rules are in
// tests/integration/public-feeds-position.test.ts.
import { describe, expect, it } from "vitest";
import type { ReadPosition } from "../../connectors/public-sources/port";
import {
  cannotAdvance, isSeenAtSince, MOST_SEEN_AT_SINCE, nextPositionAfter, problemWithPosition, problemWithStart, type TimedItem,
} from "../../connectors/public-sources/read-position";

const NOW = new Date("2027-03-01T00:00:00.000Z");
const T1 = "2027-02-10T00:00:00.000Z";
const T2 = "2027-02-11T00:00:00.000Z";
const directoryPosition = (overrides: Partial<ReadPosition> = {}): ReadPosition =>
  ({ feed: "directory", organisationName: "City and Environment Directorate", since: T1, seenAtSince: [], ...overrides });
const item = (itemId: string, time: string): TimedItem => ({ itemId, time });

describe("T-EDGE-01 starting a position (FR-013)", () => {
  it("fr_013 a time in the future is refused, naming `since`", () => {
    expect(problemWithStart("policy_items", "2027-03-01T00:00:00.001Z", undefined, NOW)).toMatchObject({ fieldName: "since" });
  });

  it("fr_013 the present moment and any time before it are accepted", () => {
    expect(problemWithStart("policy_items", NOW.toISOString(), undefined, NOW)).toBeUndefined();
    expect(problemWithStart("policy_items", T1, undefined, NOW)).toBeUndefined();
  });

  it("fr_013 a text that is not a time is refused, naming `since`", () => {
    expect(problemWithStart("policy_items", "yesterday", undefined, NOW)).toMatchObject({ fieldName: "since" });
  });

  it("fr_013 the directory feed with no organisation is refused, naming `organisationName`", () => {
    expect(problemWithStart("directory", T1, undefined, NOW)).toMatchObject({ fieldName: "organisationName" });
    expect(problemWithStart("directory", T1, "", NOW)).toMatchObject({ fieldName: "organisationName" });
  });

  it("fr_013 the policy feed needs no organisation", () => {
    expect(problemWithStart("policy_items", T1, undefined, NOW)).toBeUndefined();
  });
});

describe("T-EDGE-01 a position handed back for a read (FR-013)", () => {
  it("fr_013 a good directory position is accepted", () => {
    expect(problemWithPosition(directoryPosition(), "directory", NOW)).toBeUndefined();
  });

  it("fr_013 a position of the other feed is refused, naming `feed`", () => {
    const policyPosition: ReadPosition = { feed: "policy_items", since: T1, seenAtSince: [] };
    expect(problemWithPosition(policyPosition, "directory", NOW)).toMatchObject({ fieldName: "feed" });
    expect(problemWithPosition(directoryPosition(), "policy_items", NOW)).toMatchObject({ fieldName: "feed" });
  });

  it("fr_013 a directory position with no organisation, or a policy position that names one, is refused, naming `organisationName`", () => {
    expect(problemWithPosition(directoryPosition({ organisationName: undefined }), "directory", NOW)).toMatchObject({ fieldName: "organisationName" });
    expect(problemWithPosition({ feed: "policy_items", organisationName: "City and Environment Directorate", since: T1, seenAtSince: [] }, "policy_items", NOW))
      .toMatchObject({ fieldName: "organisationName" });
  });

  it("fr_013 a time in the future is refused, naming `since`", () => {
    expect(problemWithPosition(directoryPosition({ since: "2027-03-02T00:00:00.000Z" }), "directory", NOW)).toMatchObject({ fieldName: "since" });
  });

  it("fr_013 200 seen ids are accepted and 201 are refused, naming `seenAtSince`", () => {
    const ids = (count: number): string[] => Array.from({ length: count }, (_unused, index) => `PACK-ITEM-71${String(index).padStart(4, "0")}`);
    expect(MOST_SEEN_AT_SINCE).toBe(200);
    expect(problemWithPosition(directoryPosition({ seenAtSince: ids(200) }), "directory", NOW)).toBeUndefined();
    expect(problemWithPosition(directoryPosition({ seenAtSince: ids(201) }), "directory", NOW)).toMatchObject({ fieldName: "seenAtSince" });
  });
});

describe("T-POS-02 items at the position's own time are returned once (ADR-F037-03)", () => {
  it("fr_013 an item whose id the position lists, at the position's time, was returned before", () => {
    const position = directoryPosition({ seenAtSince: ["PACK-ITEM-710001"] });
    expect(isSeenAtSince(position, item("PACK-ITEM-710001", T1))).toBe(true);
  });

  it("fr_013 an item at the position's time that the position does not list is new", () => {
    expect(isSeenAtSince(directoryPosition({ seenAtSince: ["PACK-ITEM-710001"] }), item("PACK-ITEM-710002", T1))).toBe(false);
  });

  it("fr_013 an item with a listed id but another time is not treated as seen", () => {
    expect(isSeenAtSince(directoryPosition({ seenAtSince: ["PACK-ITEM-710001"] }), item("PACK-ITEM-710001", T2))).toBe(false);
  });

  it("fr_013 new items at a later time move the position to that time and list the ids at it", () => {
    const next = nextPositionAfter(directoryPosition({ seenAtSince: ["PACK-ITEM-710001"] }), [item("PACK-ITEM-710002", T1), item("PACK-ITEM-710003", T2), item("PACK-ITEM-710004", T2)]);
    expect(next).toEqual(directoryPosition({ since: T2, seenAtSince: ["PACK-ITEM-710003", "PACK-ITEM-710004"] }));
  });

  it("fr_013 new items at the position's own time are added to the ids already seen at it", () => {
    const next = nextPositionAfter(directoryPosition({ seenAtSince: ["PACK-ITEM-710001"] }), [item("PACK-ITEM-710002", T1)]);
    expect(next).toEqual(directoryPosition({ since: T1, seenAtSince: ["PACK-ITEM-710001", "PACK-ITEM-710002"] }));
  });

  it("fr_013 with nothing new the position stays as it was", () => {
    const position = directoryPosition({ seenAtSince: ["PACK-ITEM-710001"] });
    expect(nextPositionAfter(position, [])).toEqual(position);
  });

  it("fr_013 the position handed in is not changed", () => {
    const position = directoryPosition({ seenAtSince: ["PACK-ITEM-710001"] });
    nextPositionAfter(position, [item("PACK-ITEM-710002", T1)]);
    expect(position.seenAtSince).toEqual(["PACK-ITEM-710001"]);
  });
});

describe("T-POS-03 a page that cannot advance (ADR-F037-03)", () => {
  const ids = Array.from({ length: 200 }, (_unused, index) => `PACK-ITEM-71${String(index).padStart(4, "0")}`);

  it("fr_013 200 items at one instant give a position that lists all 200 and is still a valid position", () => {
    const first = nextPositionAfter(directoryPosition(), ids.map((id) => item(id, T1)));
    expect(first.seenAtSince).toHaveLength(200);
    expect(problemWithPosition(first, "directory", NOW)).toBeUndefined();
  });

  it("fr_013 more to read but nothing new means the position cannot advance", () => {
    const position = nextPositionAfter(directoryPosition(), ids.map((id) => item(id, T1)));
    const next = nextPositionAfter(position, []);
    expect(cannotAdvance(position, next, true)).toBe(true);
  });

  it("fr_013 nothing more to read is not a stop, even when nothing is new", () => {
    const position = directoryPosition();
    expect(cannotAdvance(position, nextPositionAfter(position, []), false)).toBe(false);
  });

  it("fr_013 more to read with something new is a position that has advanced", () => {
    const position = directoryPosition();
    expect(cannotAdvance(position, nextPositionAfter(position, [item("PACK-ITEM-710002", T2)]), true)).toBe(false);
  });
});
