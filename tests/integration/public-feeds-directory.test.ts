// T033: CON-15 `readDirectoryChanges` against the feeds mock (FR-001, US1-1, US1-2, SIM-CON-05; T-DIR-01, T-DIR-02,
// T-DIR-04). The expected ids are the answer key's; the expected fields are the seed's. The mock is started on port 0
// by the harness, so no identity-seed review record is needed.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DirectoryChange, FeedPage, PublicFeedsPort } from "../../connectors/public-sources/port";
import { daysFromT, startPublicSources, type PublicSourcesHarness } from "../helpers/public-sources-harness";
import { connectFeeds, FEEDS_SOURCE_ID } from "../helpers/public-sources-connectors";
import { answerKeyDirectoryIds, directoryChangeOf, directoryRecord } from "../helpers/public-sources-expected";

const ORGANISATION = "City and Environment Directorate";
const OTHER_ORGANISATION = "Chief Minister, Treasury and Economic Development Directorate";
const ALL_SIX_KINDS = ["acting_end", "acting_start", "departure", "move", "new_arrival", "role_change"];

let harness: PublicSourcesHarness;
beforeAll(async () => { harness = await startPublicSources(); });
afterAll(async () => { await harness.close(); });

/** Reads one organisation from a position `sinceDays` from T and returns the page, or fails the test. */
async function readFrom(port: PublicFeedsPort, organisation: string, sinceDays: number): Promise<FeedPage<DirectoryChange>> {
  const start = port.startPosition("directory", daysFromT(sinceDays).toISOString(), organisation);
  if (start.status !== "success") throw new Error("startPosition failed");
  const result = await port.readDirectoryChanges({ sourceId: FEEDS_SOURCE_ID }, start.value);
  if (result.status !== "success") throw new Error(`the read failed: ${result.error.category}`);
  return result.value;
}

describe("T-DIR-01 a people read returns exactly the answer-key changes after the position (FR-001, US1-1)", () => {
  it.each([-400, -30, -5])("fr_001 from a position %i days from T the ids are the answer key's, oldest first", async (sinceDays) => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));

    const page = await readFrom(port, ORGANISATION, sinceDays);

    expect(page.items.map((change) => change.itemId)).toEqual(answerKeyDirectoryIds(ORGANISATION, sinceDays));
    expect(page.hasMore).toBe(false);
  });

  it("fr_001 each change carries every field of the seed record, with its time re-based to T", async () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));

    const page = await readFrom(port, ORGANISATION, -30);

    expect(page.items).toEqual(answerKeyDirectoryIds(ORGANISATION, -30).map((itemId) => directoryChangeOf(directoryRecord(itemId))));
  });

  it("fr_001 nothing before the position is returned", async () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));

    const page = await readFrom(port, ORGANISATION, -4);

    expect(page.items).toEqual([]);
  });

  it("fr_001 the next position is the time of the last change and its id, and reading from it returns nothing new", async () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));
    const first = await readFrom(port, ORGANISATION, -30);
    const last = first.items[first.items.length - 1];

    expect(first.nextPosition).toEqual({ feed: "directory", organisationName: ORGANISATION, since: last.changedAt, seenAtSince: [last.itemId] });

    const again = await port.readDirectoryChanges({ sourceId: FEEDS_SOURCE_ID }, first.nextPosition);
    expect(again.status === "success" && again.value.items).toEqual([]);
    expect(again.status === "success" && again.value.nextPosition).toEqual(first.nextPosition);
  });
});

describe("T-DIR-02 all six kinds, and the role change at -5 days (FR-001, FR-024, US1-2)", () => {
  it("fr_001 the seed's changes, read for every organisation from before the oldest, include each of the six kinds", async () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));

    const kinds = new Set<string>();
    for (const organisation of [ORGANISATION, OTHER_ORGANISATION]) {
      (await readFrom(port, organisation, -400)).items.forEach((change) => kinds.add(change.changeKind));
    }

    expect([...kinds].sort()).toEqual(ALL_SIX_KINDS);
  });

  it("fr_001 the change at -5 days comes back as role_change with the answer key's title", async () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));

    const page = await readFrom(port, ORGANISATION, -5);

    expect(page.items).toHaveLength(1);
    expect(page.items[0]).toMatchObject({ itemId: "PACK-ITEM-710043", changeKind: "role_change", positionTitle: "Deputy Director-General", changedAt: daysFromT(-5).toISOString() });
  });
});

describe("T-DIR-04 the edge cases of the directory (spec edge cases)", () => {
  it("fr_001 an organisation the source does not know gives an empty page", async () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));

    const page = await readFrom(port, "Directorate That Does Not Exist", -400);

    expect(page.items).toEqual([]);
    expect(page.hasMore).toBe(false);
  });

  it("fr_001 a departure is returned as it is, with an empty position title", async () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));

    const page = await readFrom(port, ORGANISATION, -14);

    const departure = page.items.find((change) => change.changeKind === "departure");
    expect(departure).toMatchObject({ itemId: "PACK-ITEM-710045", positionTitle: "" });
  });

  it("fr_001 the acting start and the acting end of one person come back in time order", async () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));

    const page = await readFrom(port, OTHER_ORGANISATION, -30);

    const acting = page.items.filter((change) => change.changeKind === "acting_start" || change.changeKind === "acting_end");
    expect(acting.map((change) => change.changeKind)).toEqual(["acting_start", "acting_end"]);
    expect(acting[0].workEmail).toBe(acting[1].workEmail);
    expect(Date.parse(acting[0].changedAt)).toBeLessThan(Date.parse(acting[1].changedAt));
  });
});
