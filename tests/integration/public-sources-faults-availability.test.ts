// T047: what CON-15 does when its source is slow, busy or down (FR-012, FR-013, FR-017, US6-1, US6-4, US6-5;
// T-FLT-01, T-FLT-04, T-FLT-05). Waits above 2 s run on a fake clock (tests/helpers/fake-clock.ts), so no test waits
// in real time. A failed read gives no page and no next position, and the caller's own position is not changed.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { ConnectorResult } from "../../connectors/shared/result";
import type { FeedPage, DirectoryChange, PublicFeedsPort, ReadPosition } from "../../connectors/public-sources/port";
import { daysFromT, startPublicSources, type PublicSourcesHarness } from "../helpers/public-sources-harness";
import { connectFeeds, feedsSourceAt, FEEDS_SOURCE_ID } from "../helpers/public-sources-connectors";
import { answerKeyDirectoryIds } from "../helpers/public-sources-expected";
import { passFakeTime, runOnFakeClock, useFakeClock } from "../helpers/fake-clock";
import { EMPTY_PAGE, startScriptedReplies, type ScriptedRepliesSource } from "../helpers/scripted-replies-source";

const ORGANISATION = "City and Environment Directorate";
const ONE_READ = { sourceId: FEEDS_SOURCE_ID };
const SECOND = 1000;

let harness: PublicSourcesHarness;
beforeAll(async () => { harness = await startPublicSources(); });
afterAll(async () => { await harness.close(); });
afterEach(() => { vi.useRealTimers(); });

function directoryPosition(port: PublicFeedsPort): ReadPosition {
  const start = port.startPosition("directory", daysFromT(-30).toISOString(), ORGANISATION);
  if (start.status !== "success") throw new Error("startPosition failed");
  return start.value;
}

const readDirectory = (port: PublicFeedsPort, position: ReadPosition): Promise<ConnectorResult<FeedPage<DirectoryChange>>> =>
  port.readDirectoryChanges(ONE_READ, position);

/** Failed reads hold no page and no position (FR-013, FR-017). */
function expectNoPage(result: ConnectorResult<unknown>): void {
  expect(result.status).toBe("failure");
  expect(result).not.toHaveProperty("value");
  expect(JSON.stringify(result)).not.toContain("nextPosition");
}

describe("T-FLT-01 a throttled source is waited for, and a long wait ends the read (FR-012, US6-1)", () => {
  let source: ScriptedRepliesSource | undefined;
  afterEach(async () => { await source?.close(); source = undefined; });

  it("fr_012 two 429s with Retry-After 2 are each waited for at least 2,000 ms, then the third try succeeds", async () => {
    source = await startScriptedReplies([
      { status: 429, headers: { "retry-after": "2" } }, { status: 429, headers: { "retry-after": "2" } }, EMPTY_PAGE,
    ]);
    const { port } = connectFeeds(harness, harness.newRun("feeds"), feedsSourceAt(source.address));
    useFakeClock();

    const result = await runOnFakeClock(readDirectory(port, directoryPosition(port)));

    expect(result.status).toBe("success");
    expect(source.arrivals).toHaveLength(3);
    expect(source.arrivals[1] - source.arrivals[0]).toBeGreaterThanOrEqual(2 * SECOND);
    expect(source.arrivals[2] - source.arrivals[1]).toBeGreaterThanOrEqual(2 * SECOND);
  });

  it("fr_012 the mock's throttled mode, tried three times, ends as throttled with the wait; the position is unchanged and the next read returns each change once", async () => {
    const run = harness.newRun("feeds");
    const { port } = connectFeeds(harness, run);
    const position = directoryPosition(port);
    const positionBefore = structuredClone(position);
    harness.setFault(run, "throttled");
    useFakeClock();

    const throttled = await runOnFakeClock(readDirectory(port, position));

    expectNoPage(throttled);
    expect(throttled).toMatchObject({ error: { category: "throttled", retryAfterMilliseconds: 2 * SECOND } });
    expect(harness.feedsMock.requestLog(run.runId)).toHaveLength(3);
    expect(position).toEqual(positionBefore);

    harness.setFault(run, "none");
    const recovered = await runOnFakeClock(readDirectory(port, position));
    expect(recovered.status === "success" && recovered.value.items.map((change) => change.itemId)).toEqual(answerKeyDirectoryIds(ORGANISATION, -30));
  });

  it.each([60, 40])("fr_012 a Retry-After of %i seconds ends the read as throttled with that wait, after one request", async (seconds) => {
    source = await startScriptedReplies([{ status: 429, headers: { "retry-after": String(seconds) } }]);
    const { port } = connectFeeds(harness, harness.newRun("feeds"), feedsSourceAt(source.address));
    useFakeClock();

    const result = await runOnFakeClock(readDirectory(port, directoryPosition(port)));

    expectNoPage(result);
    expect(result).toMatchObject({ error: { category: "throttled", retryAfterMilliseconds: seconds * SECOND } });
    expect(source.arrivals).toHaveLength(1);
  });
});

describe("T-FLT-04 a source that does not answer ends as timeout after three tries, within the budget (FR-017, US6-4)", () => {
  it("fr_017 the slow mode is cut off at 5,000 ms three times and the read ends as timeout inside 45,000 ms, with no page", async () => {
    const run = harness.newRun("feeds");
    const { port } = connectFeeds(harness, run);
    const position = directoryPosition(port);
    harness.setFault(run, "slow");
    useFakeClock();

    const result = await runOnFakeClock(readDirectory(port, position));
    await passFakeTime(10 * SECOND);

    expectNoPage(result);
    expect(result).toMatchObject({ error: { category: "timeout" }, retryCount: 2 });
    // Three tries of 5,000 ms and the waits of about 1,000 ms and 2,000 ms between them.
    expect(result.durationMilliseconds).toBeGreaterThanOrEqual(3 * 5 * SECOND);
    expect(result.durationMilliseconds).toBeLessThanOrEqual(45 * SECOND);
    expect(harness.feedsMock.requestLog(run.runId)).toHaveLength(3);
  });
});

describe("T-FLT-05 a source that is down opens the breaker, and a read after recovery returns each missed change once (FR-012, FR-013, FR-017, US6-5)", () => {
  it("fr_017 three failed reads open the breaker for 30,000 ms with no request, then the unchanged position returns every change once", async () => {
    const run = harness.newRun("feeds");
    const { port } = connectFeeds(harness, run);
    const position = directoryPosition(port);
    const positionBefore = structuredClone(position);
    harness.setFault(run, "down");
    useFakeClock();

    for (let failedRead = 1; failedRead <= 3; failedRead += 1) {
      const failed = await runOnFakeClock(readDirectory(port, position));
      expectNoPage(failed);
      expect(failed).toMatchObject({ error: { category: "unavailable" }, retryCount: 2 });
    }
    expect(harness.feedsMock.requestLog(run.runId)).toHaveLength(9);
    expect(port.health().status).toBe("breaker_open");

    const refused = await readDirectory(port, position);
    expect(refused).toMatchObject({ status: "failure", error: { category: "unavailable", ruleId: "breaker_open" } });
    await passFakeTime(29 * SECOND);
    expect(port.health().status).toBe("breaker_open");
    expect(harness.feedsMock.requestLog(run.runId)).toHaveLength(9);

    await passFakeTime(SECOND);
    harness.setFault(run, "none");
    expect(port.health().status).toBe("ready");
    const recovered = await runOnFakeClock(readDirectory(port, position));

    expect(position).toEqual(positionBefore);
    expect(recovered.status === "success" && recovered.value.items.map((change) => change.itemId)).toEqual(answerKeyDirectoryIds(ORGANISATION, -30));
  });
});
