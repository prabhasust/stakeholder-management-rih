// T048: what CON-15 does when a reply's content is wrong: an item twice, a bad element, a bad page, text that is not
// JSON, a reply that is too big (FR-015, FR-016, NFR-AVL-11, US6-2, US6-3; T-FLT-02, T-FLT-03). No item is lost and none
// is doubled: the good items come back, and what was left out is named in the report by position, never by value.
// Waits here are none: bad content is never retried.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { ConnectorResult } from "../../connectors/shared/result";
import type { PublicFeedsPort, ReadPosition } from "../../connectors/public-sources/port";
import { MAX_REPLY_BYTES } from "../../connectors/public-sources/limits";
import { daysFromT, SIMULATION_NOW, startPublicSources, type PublicSourcesHarness, type SourceRun } from "../helpers/public-sources-harness";
import { connectFeeds, feedsSourceAt, FEEDS_SOURCE_ID } from "../helpers/public-sources-connectors";
import { answerKeyDirectoryIds, answerKeyPolicyIds } from "../helpers/public-sources-expected";
import { startScriptedReplies, type ScriptedReply, type ScriptedRepliesSource } from "../helpers/scripted-replies-source";

const ORGANISATION = "City and Environment Directorate";
const DUPLICATED_CHANGE = "PACK-ITEM-710001";
const DUPLICATED_CONSULTATION = "PACK-ITEM-730001";
const ONE_READ = { sourceId: FEEDS_SOURCE_ID };

let harness: PublicSourcesHarness;
beforeAll(async () => { harness = await startPublicSources(); });
afterAll(async () => { await harness.close(); });

const positionOf = (port: PublicFeedsPort, feed: "directory" | "policy_items", sinceDays: number): ReadPosition => {
  const start = port.startPosition(feed, daysFromT(sinceDays).toISOString(), feed === "directory" ? ORGANISATION : undefined);
  if (start.status !== "success") throw new Error("startPosition failed");
  return start.value;
};

/** One of the three reads, so each case below is stated once and run on all three. */
interface ReadUnderTest {
  name: string;
  /** Reads with a run whose clock stands at `clockNow`, and returns the ids and the report, or the failure. */
  read(run: SourceRun, port: PublicFeedsPort): Promise<ConnectorResult<{ items: Array<{ itemId: string }>; report: { duplicates: Array<{ itemId: string; position: number }>; rejected: Array<{ position: number; reason: string }> } }>>;
  /** The ids a read with no fault returns, from the answer key. */
  goodIds: string[];
  /** The id the duplicate fault sends twice on this read (the seed's fault fixture). */
  duplicatedId: string;
}

const READS: ReadUnderTest[] = [
  {
    name: "readDirectoryChanges",
    read: (_run, port) => port.readDirectoryChanges(ONE_READ, positionOf(port, "directory", -400)),
    goodIds: answerKeyDirectoryIds(ORGANISATION, -400),
    duplicatedId: DUPLICATED_CHANGE,
  },
  {
    name: "readPolicyItems",
    read: (_run, port) => port.readPolicyItems(ONE_READ, positionOf(port, "policy_items", -250)),
    // The policy read lists the two policy items and the two consultations that opened by T, oldest first. F-045 (T035) adds the
    // consultation 730004 and the policy items 720003 and 720004, which F-037's answer key does not list.
    goodIds: ["PACK-ITEM-730001", "PACK-ITEM-730002", ...answerKeyPolicyIds(-250), "PACK-ITEM-730004", "PACK-ITEM-720003", "PACK-ITEM-720004"],
    duplicatedId: DUPLICATED_CONSULTATION,
  },
  {
    name: "readOpenConsultations",
    read: (_run, port) => port.readOpenConsultations(ONE_READ),
    // F-045's 730004 opens at -30 and closes at +7, so it is open at T with 730001.
    goodIds: ["PACK-ITEM-730001", "PACK-ITEM-730004"],
    duplicatedId: DUPLICATED_CONSULTATION,
  },
];

const newRun = (): SourceRun => harness.newRun("feeds");

describe.each(READS)("$name", (operation: ReadUnderTest) => {
  describe("T-FLT-02 an item sent twice is returned once and reported (FR-015, US6-2)", () => {
    it("fr_015 the duplicate is left out of the items and listed in report.duplicates by id and position", async () => {
      const run = newRun();
      const { port } = connectFeeds(harness, run);
      harness.setFault(run, "duplicate");

      const result = await operation.read(run, port);

      expect(result.status).toBe("success");
      if (result.status !== "success") return;
      const ids = result.value.items.map((item) => item.itemId);
      expect(ids.filter((id) => id === operation.duplicatedId)).toHaveLength(1);
      expect(new Set(ids).size).toBe(ids.length);
      expect(result.value.report.duplicates).toEqual([{ itemId: operation.duplicatedId, position: ids.indexOf(operation.duplicatedId) + 1 }]);
      expect(result.value.report.rejected).toEqual([]);
    });

    it("fr_015 a read with no fault reports no duplicate and returns the answer key's items", async () => {
      const run = newRun();
      const { port } = connectFeeds(harness, run);

      const result = await operation.read(run, port);

      expect(result.status === "success" && result.value.report.duplicates).toEqual([]);
      expect(result.status === "success" && result.value.items.map((item) => item.itemId).sort()).toEqual([...operation.goodIds].sort());
    });
  });

  describe("T-FLT-03 a bad element is left out and the rest are returned (FR-016, US6-3)", () => {
    it("fr_016 the unfinished element is rejected at its position, listed as bad_data, and every good item is returned", async () => {
      const run = newRun();
      const { port } = connectFeeds(harness, run);
      harness.setFault(run, "bad_data");

      const result = await operation.read(run, port);

      expect(result.status).toBe("success");
      if (result.status !== "success") return;
      // The mock puts the bad element at index 1, or last when the page has one item or none.
      const badPosition = Math.min(1, operation.goodIds.length);
      expect(result.value.report.rejected).toEqual([{ position: badPosition, reason: "bad_data" }]);
      expect(result.value.items.map((item) => item.itemId).sort()).toEqual([...operation.goodIds].sort());
    });
  });
});

describe("T-FLT-03 a page with nothing but bad elements cannot advance (FR-016, FR-017)", () => {
  it("fr_016 a directory read that holds only the bad element is bad_data no_progress, with no items", async () => {
    const run = newRun();
    const { port } = connectFeeds(harness, run);
    harness.setFault(run, "bad_data");

    const result = await port.readDirectoryChanges(ONE_READ, positionOf(port, "directory", -4));

    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data", ruleId: "no_progress" } });
    expect(result).not.toHaveProperty("value");
  });

  it("fr_016 a policy read that holds only the bad element is bad_data no_progress", async () => {
    const run = newRun();
    const { port } = connectFeeds(harness, run);
    harness.setFault(run, "bad_data");

    const result = await port.readPolicyItems(ONE_READ, positionOf(port, "policy_items", -4));

    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data", ruleId: "no_progress" } });
  });

  it("fr_016 an open read with no open consultation that holds only the bad element is bad_data no_progress", async () => {
    const afterEveryClosing = new Date(SIMULATION_NOW.getTime() + 60 * 24 * 60 * 60 * 1000);
    const run = harness.newRun("feeds", SIMULATION_NOW, afterEveryClosing);
    const { port } = connectFeeds(harness, run);
    harness.setFault(run, "bad_data");

    const result = await port.readOpenConsultations(ONE_READ);

    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data", ruleId: "no_progress" } });
  });

  it("fr_016 the position is the caller's own and is not changed by the failed read", async () => {
    const run = newRun();
    const { port } = connectFeeds(harness, run);
    harness.setFault(run, "bad_data");
    const position = positionOf(port, "directory", -4);
    const before = structuredClone(position);

    await port.readDirectoryChanges(ONE_READ, position);

    expect(position).toEqual(before);
  });
});

describe("T-FLT-03 a reply whose page shape or text is wrong is bad_data, from one request (FR-016, NFR-AVL-11)", () => {
  let source: ScriptedRepliesSource | undefined;
  afterEach(async () => { await source?.close(); source = undefined; });

  async function readOnceFrom(reply: ScriptedReply, operation: "directory" | "policy_items" | "open"): Promise<ConnectorResult<unknown>> {
    source = await startScriptedReplies([reply]);
    const { port } = connectFeeds(harness, newRun(), feedsSourceAt(source.address));
    if (operation === "open") return port.readOpenConsultations(ONE_READ);
    if (operation === "policy_items") return port.readPolicyItems(ONE_READ, positionOf(port, "policy_items", -30));
    return port.readDirectoryChanges(ONE_READ, positionOf(port, "directory", -30));
  }

  it.each([
    ["items is a string", { items: "PACK-ITEM-710001", hasMore: false }],
    ["items is an object", { items: { itemId: "PACK-ITEM-710001" }, hasMore: false }],
    ["items is missing", { hasMore: false }],
    ["hasMore is a string", { items: [], hasMore: "false" }],
    ["hasMore is a number", { items: [], hasMore: 0 }],
    ["hasMore is missing", { items: [] }],
    ["the page is a list", []],
    ["the page is null", null],
  ])("fr_016 a feed page where %s is bad_data, with no items and no next position", async (_what, body) => {
    for (const operation of ["directory", "policy_items"] as const) {
      const result = await readOnceFrom({ status: 200, body }, operation);

      expect(result, operation).toMatchObject({ status: "failure", error: { category: "bad_data" } });
      expect(result, operation).not.toHaveProperty("value");
      expect(source?.arrivals, operation).toHaveLength(1);
      await source?.close();
    }
  });

  it("fr_016 an open read whose items is not a list is bad_data", async () => {
    const result = await readOnceFrom({ status: 200, body: { items: "PACK-ITEM-730001" } }, "open");

    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data" } });
    expect(source?.arrivals).toHaveLength(1);
  });

  // Already built by T032 (the HTTP client): these check it through the whole connector.
  it.each(["directory", "policy_items", "open"] as const)("fr_016 text that is not JSON is bad_data on the %s read, from one request", async (operation) => {
    const result = await readOnceFrom({ status: 200, body: "<html>not json</html>" }, operation);

    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data" } });
    expect(source?.arrivals).toHaveLength(1);
  });

  it.each(["directory", "policy_items", "open"] as const)("fr_016 a reply of 1 MiB plus one byte is bad_data on the %s read, from one request", async (operation) => {
    const tooBig = JSON.stringify({ items: [], hasMore: false, pad: "x".repeat(MAX_REPLY_BYTES) });

    const result = await readOnceFrom({ status: 200, body: tooBig }, operation);

    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data" } });
    expect(source?.arrivals).toHaveLength(1);
  });
});
