// T042: the policy and consultation reads go only to the source, and the connector writes nothing (FR-007, US2-5;
// T-POL-02, which is T-DIR-03 for these two reads). The records mock's log, reset before the reads, stays empty, and
// every request the connector makes names the source's host and port.
import http from "node:http";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createRecordStoreMock } from "../../mocks/record-store/server";
import { daysFromT, startPublicSources, type PublicSourcesHarness } from "../helpers/public-sources-harness";
import { connectFeeds, FEEDS_SOURCE_ID } from "../helpers/public-sources-connectors";

let harness: PublicSourcesHarness;
beforeAll(async () => { harness = await startPublicSources(); });
afterAll(async () => { await harness.close(); });
afterEach(() => { vi.restoreAllMocks(); });

describe("T-POL-02 every request goes to the source, and the records mock hears nothing (FR-007, US2-5)", () => {
  it("fr_007 the policy read and the open read each send one request to the source's host and port, and the records mock's log stays empty", async () => {
    const requestsSent: string[] = [];
    const sendOver = http.request;
    vi.spyOn(http, "request").mockImplementation(((...args: Parameters<typeof http.request>) => {
      requestsSent.push(String((args[0] as URL).host));
      return sendOver(...args);
    }) as typeof http.request);
    const records = createRecordStoreMock({ manager: harness.manager });
    const recordsRun = records.createRun("SEED-USER-004");
    records.resetRun(recordsRun.runId);
    const { port } = connectFeeds(harness, harness.newRun("feeds"));
    const start = port.startPosition("policy_items", daysFromT(-70).toISOString());
    if (start.status !== "success") throw new Error("startPosition failed");

    const policy = await port.readPolicyItems({ sourceId: FEEDS_SOURCE_ID }, start.value);
    const open = await port.readOpenConsultations({ sourceId: FEEDS_SOURCE_ID });

    expect(policy.status).toBe("success");
    expect(open.status).toBe("success");
    const sourceHost = new URL(harness.feedsUrl).host;
    expect(requestsSent).toHaveLength(2);
    expect(requestsSent.every((host) => host === sourceHost)).toBe(true);
    const recordsLog = harness.manager.status(recordsRun.runId)?.requestLog ?? [];
    expect(recordsLog.length).toBeLessThan(100);
    expect(recordsLog).toHaveLength(0);
  });

  it("fr_007 both reads are GET requests in the source's log, with no body field", async () => {
    const run = harness.newRun("feeds");
    const { port } = connectFeeds(harness, run);
    const start = port.startPosition("policy_items", daysFromT(-70).toISOString());
    if (start.status !== "success") throw new Error("startPosition failed");

    await port.readPolicyItems({ sourceId: FEEDS_SOURCE_ID }, start.value);
    await port.readOpenConsultations({ sourceId: FEEDS_SOURCE_ID });

    const log = harness.feedsMock.requestLog(run.runId);
    expect(log.map((entry) => `${entry.method} ${entry.path}`)).toEqual(["GET /policy/items", "GET /policy/consultations"]);
    expect(log.every((entry) => entry.bodyFieldNames.length === 0)).toBe(true);
  });

  it("fr_007 the connector offers no operation that writes, and the three reads are all it lists", () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));

    const writes = Object.keys(port).filter((name) => /lodge|create|update|write|delete|withdraw|set|put|post/i.test(name));

    expect(writes).toEqual([]);
    expect(port.capabilities()).toEqual(["readDirectoryChanges", "readPolicyItems", "readOpenConsultations"]);
  });
});
