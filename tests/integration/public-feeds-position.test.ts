// T035 (reads half): the read position through CON-15 against the feeds mock and a scripted source (FR-013,
// ADR-F037-03, NFR-INT-03; T-POS-01 to T-POS-03, T-EDGE-01). Items at one instant cannot be made with the mock's
// seed, so a scripted loopback source stands in where a test needs them. The rules themselves are in
// tests/unit/public-sources-read-position.test.ts.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { DirectoryChange, PublicFeedsPort, ReadPosition } from "../../connectors/public-sources/port";
import { daysFromT, FEEDS_SERVICE_PERSONA_ID, startPublicSources, type PublicSourcesHarness } from "../helpers/public-sources-harness";
import { connectFeeds, feedsSourceAt, FEEDS_SOURCE_ID } from "../helpers/public-sources-connectors";
import { startScriptedFeedSource, sampleDirectoryChange, SCRIPTED_ORGANISATION, type ScriptedFeedSource } from "../helpers/scripted-feed-source";

const T1 = daysFromT(-10).toISOString();
const T2 = daysFromT(-9).toISOString();
const context = { sourceId: FEEDS_SOURCE_ID };

let harness: PublicSourcesHarness;
let source: ScriptedFeedSource;
beforeAll(async () => { harness = await startPublicSources(); });
afterAll(async () => { await harness.close(); });
afterEach(async () => { await source?.close(); });

const idsOf = (items: DirectoryChange[]): string[] => items.map((change) => change.itemId);
const change = (itemId: string, at: string): DirectoryChange => sampleDirectoryChange(itemId, at);

/** CON-15 reading a fresh scripted source that holds `directory`. */
async function readingScripted(directory: unknown[], pageSize?: number): Promise<{ port: PublicFeedsPort; start: ReadPosition }> {
  source = await startScriptedFeedSource({ pageSize });
  source.directory.push(...directory);
  const { port } = connectFeeds(harness, harness.newRun("feeds"), feedsSourceAt(source.address));
  const start = port.startPosition("directory", daysFromT(-30).toISOString(), SCRIPTED_ORGANISATION);
  if (start.status !== "success") throw new Error("startPosition failed");
  return { port, start: start.value };
}

describe("T-POS-01 a failed read gives no position (FR-013)", () => {
  it("fr_013 the caller keeps its old position, and reading again from it returns the missed changes once", async () => {
    const run = harness.newRun("feeds");
    const start = connectFeeds(harness, run).port.startPosition("directory", daysFromT(-30).toISOString(), "City and Environment Directorate");
    if (start.status !== "success") throw new Error("startPosition failed");

    // A 403 is not retried, so this failure is quick: the portal identity may not read the feeds.
    const refused = await connectFeeds(harness, run, { persona: "MOCK-PORTAL-SERVICE-PERSONA" }).port.readDirectoryChanges(context, start.value);
    expect(refused.status).toBe("failure");
    expect("value" in refused).toBe(false);

    const { port } = connectFeeds(harness, run, { persona: FEEDS_SERVICE_PERSONA_ID });
    const first = await port.readDirectoryChanges(context, start.value);
    const second = await port.readDirectoryChanges(context, start.value);
    expect(first.status === "success" && idsOf(first.value.items)).toEqual(["PACK-ITEM-710044", "PACK-ITEM-710045", "PACK-ITEM-710043"]);
    expect(second.status === "success" && idsOf(second.value.items)).toEqual(["PACK-ITEM-710044", "PACK-ITEM-710045", "PACK-ITEM-710043"]);
  });
});

describe("T-POS-02 items at one time across reads are returned exactly once (ADR-F037-03)", () => {
  it("fr_013 two changes at one time, then a third arriving later at that same time, each come back once", async () => {
    const { port, start } = await readingScripted([change("PACK-ITEM-710101", T1), change("PACK-ITEM-710102", T1)]);

    const first = await port.readDirectoryChanges(context, start);
    if (first.status !== "success") throw new Error("the first read failed");
    expect(idsOf(first.value.items)).toEqual(["PACK-ITEM-710101", "PACK-ITEM-710102"]);

    source.directory.push(change("PACK-ITEM-710103", T1));
    const second = await port.readDirectoryChanges(context, first.value.nextPosition);
    if (second.status !== "success") throw new Error("the second read failed");
    expect(idsOf(second.value.items)).toEqual(["PACK-ITEM-710103"]);

    const third = await port.readDirectoryChanges(context, second.value.nextPosition);
    expect(third.status === "success" && third.value.items).toEqual([]);
  });

  it("fr_013 a change at a later time moves the position on and the earlier ones are not read again", async () => {
    const { port, start } = await readingScripted([change("PACK-ITEM-710101", T1)]);
    const first = await port.readDirectoryChanges(context, start);
    if (first.status !== "success") throw new Error("the first read failed");

    source.directory.push(change("PACK-ITEM-710102", T2));
    const second = await port.readDirectoryChanges(context, first.value.nextPosition);

    expect(second.status === "success" && idsOf(second.value.items)).toEqual(["PACK-ITEM-710102"]);
    expect(second.status === "success" && second.value.nextPosition).toEqual({
      feed: "directory", organisationName: SCRIPTED_ORGANISATION, since: T2, seenAtSince: ["PACK-ITEM-710102"],
    });
  });
});

describe("T-POS-03 201 changes at one time end in no_progress (ADR-F037-03)", () => {
  const sameTime = Array.from({ length: 201 }, (_unused, index) => change(`PACK-ITEM-71${String(index).padStart(4, "0")}`, T1));

  it("fr_013 the first read returns 200, and the second read stops with bad_data no_progress", async () => {
    const { port, start } = await readingScripted(sameTime);

    const first = await port.readDirectoryChanges(context, start);
    if (first.status !== "success") throw new Error("the first read failed");
    expect(first.value.items).toHaveLength(200);
    expect(first.value.hasMore).toBe(true);

    const second = await port.readDirectoryChanges(context, first.value.nextPosition);
    expect(second).toMatchObject({ status: "failure", error: { category: "bad_data", ruleId: "no_progress" } });
    expect("value" in second).toBe(false);
  });

  // Needs a per-item check, which is built in T052 (reply-checks.ts); it passes from then.
  it("fr_013 a page whose every element is rejected stops with bad_data no_progress", async () => {
    // Each element names the organisation and a time so the scripted source serves it; what is wrong is its item id.
    const notItems = ["not-an-item", "also-not-one"].map((itemId) => ({ itemId, organisationName: SCRIPTED_ORGANISATION, changedAt: T1 }));
    const { port, start } = await readingScripted(notItems);

    const result = await port.readDirectoryChanges(context, start);

    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data", ruleId: "no_progress" } });
  });
});

describe("T-EDGE-01 a position that is refused makes no request (FR-013)", () => {
  const OTHER_FEED: ReadPosition = { feed: "policy_items", since: daysFromT(-30).toISOString(), seenAtSince: [] };
  const goodDirectory = (): ReadPosition => ({ feed: "directory", organisationName: SCRIPTED_ORGANISATION, since: daysFromT(-30).toISOString(), seenAtSince: [] });
  const tooManySeen = Array.from({ length: 201 }, (_unused, index) => `PACK-ITEM-71${String(index).padStart(4, "0")}`);

  it.each([
    ["a time in the future", { ...goodDirectory(), since: daysFromT(1).toISOString() }, "since"],
    ["no organisation", { ...goodDirectory(), organisationName: undefined }, "organisationName"],
    ["a position of the other feed", OTHER_FEED, "feed"],
    ["201 seen ids", { ...goodDirectory(), seenAtSince: tooManySeen }, "seenAtSince"],
  ])("fr_013 %s is bad_data naming the field, with no request", async (_what, position, fieldName) => {
    const run = harness.newRun("feeds");
    const { port } = connectFeeds(harness, run);

    const result = await port.readDirectoryChanges(context, position as ReadPosition);

    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data", fieldName } });
    expect(harness.feedsMock.requestLog(run.runId)).toHaveLength(0);
  });

  it("fr_013 startPosition with a future time or no organisation is bad_data, with no request", () => {
    const run = harness.newRun("feeds");
    const { port } = connectFeeds(harness, run);

    expect(port.startPosition("policy_items", daysFromT(1).toISOString())).toMatchObject({ status: "failure", error: { category: "bad_data", fieldName: "since" } });
    expect(port.startPosition("directory", daysFromT(-1).toISOString())).toMatchObject({ status: "failure", error: { category: "bad_data", fieldName: "organisationName" } });
    expect(harness.feedsMock.requestLog(run.runId)).toHaveLength(0);
  });
});
