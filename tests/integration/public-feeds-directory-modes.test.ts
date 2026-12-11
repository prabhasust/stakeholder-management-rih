// T034: the connector is read only and goes only where it was told; the two feed modes of the mock return their
// change unchanged and make no match (FR-004, FR-007, NFR-INT-04, US1-3 to US1-5; T-DIR-03, T-DIR-05, T-DIR-06).
// The connector decides nothing about a person: it returns what the source says, and a person decides later.
import { readFileSync } from "node:fs";
import http from "node:http";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createRecordStoreMock } from "../../mocks/record-store/server";
import type { DirectoryChange, PublicFeedsPort } from "../../connectors/public-sources/port";
import {
  daysFromT, startPublicSources, TEST_PERSONA_ID, type PublicSourcesHarness, type SourceRun,
} from "../helpers/public-sources-harness";
import { connectFeeds, FEEDS_SOURCE_ID } from "../helpers/public-sources-connectors";
import { directoryChangeOf, directoryRecord } from "../helpers/public-sources-expected";

const ORGANISATION = "City and Environment Directorate";

let harness: PublicSourcesHarness;
beforeAll(async () => { harness = await startPublicSources(); });
afterAll(async () => { await harness.close(); });
afterEach(() => { vi.restoreAllMocks(); });

async function readChanges(port: PublicFeedsPort, sinceDays: number): Promise<DirectoryChange[]> {
  const start = port.startPosition("directory", daysFromT(sinceDays).toISOString(), ORGANISATION);
  if (start.status !== "success") throw new Error("startPosition failed");
  const result = await port.readDirectoryChanges({ sourceId: FEEDS_SOURCE_ID }, start.value);
  if (result.status !== "success") throw new Error(`the read failed: ${result.error.category}`);
  return result.value.items;
}

async function setFeedMode(run: SourceRun, mode: string): Promise<void> {
  const reply = await harness.call(run, "PUT", "/directory/feed-mode", run.token(TEST_PERSONA_ID), { body: { mode } });
  expect(reply.status).toBe(204);
}

describe("T-DIR-03 every request goes to the source, and the records mock hears nothing (FR-007, NFR-INT-04, US1-3)", () => {
  it("fr_007 each request the connector makes names the source's host and port, and the records mock's log stays empty", async () => {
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

    await readChanges(port, -30);
    await readChanges(port, -5);

    const sourceHost = new URL(harness.feedsUrl).host;
    expect(requestsSent).toHaveLength(2);
    expect(requestsSent.every((host) => host === sourceHost)).toBe(true);
    const recordsLog = harness.manager.status(recordsRun.runId)?.requestLog ?? [];
    expect(recordsLog.length).toBeLessThan(100);
    expect(recordsLog).toHaveLength(0);
  });

  it("fr_007 the connector offers no operation that writes", () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));
    const writes = Object.keys(port).filter((name) => /lodge|create|update|write|delete|withdraw|set|put|post/i.test(name));
    expect(writes).toEqual([]);
  });
});

describe("T-DIR-05 a person who is not in the hub is returned unchanged, and in that mode only (FR-004, US1-4)", () => {
  it("fr_004 in normal mode the change is not returned", async () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));

    const changes = await readChanges(port, -30);

    expect(changes.map((change) => change.itemId)).not.toContain("PACK-ITEM-710048");
  });

  it("fr_004 in person_not_in_hub mode the change is returned exactly as the source holds it", async () => {
    const run = harness.newRun("feeds");
    await setFeedMode(run, "person_not_in_hub");
    const { port } = connectFeeds(harness, run);

    const changes = await readChanges(port, -30);

    expect(changes.find((change) => change.itemId === "PACK-ITEM-710048")).toEqual(directoryChangeOf(directoryRecord("PACK-ITEM-710048")));
    expect(changes.map((change) => change.itemId)).not.toContain("PACK-ITEM-710049");
  });

  it("fr_004 the connector adds no hub record, match or decision to the change", async () => {
    const run = harness.newRun("feeds");
    await setFeedMode(run, "person_not_in_hub");
    const { port } = connectFeeds(harness, run);

    const changes = await readChanges(port, -30);

    const returned = changes.find((change) => change.itemId === "PACK-ITEM-710048");
    expect(Object.keys(returned ?? {}).sort()).toEqual(
      ["acting", "branch", "changeKind", "changedAt", "itemId", "organisationName", "personName", "positionTitle", "workEmail"]);
  });
});

describe("T-DIR-06 a change that contradicts a confirmed record is returned unchanged (FR-004, US1-5)", () => {
  it("fr_004 in contradicts_confirmed_record mode the change comes back with a title that differs from the verified record", async () => {
    const run = harness.newRun("feeds");
    await setFeedMode(run, "contradicts_confirmed_record");
    const { port } = connectFeeds(harness, run);

    const changes = await readChanges(port, -30);
    const returned = changes.find((change) => change.itemId === "PACK-ITEM-710049");

    expect(returned).toEqual(directoryChangeOf(directoryRecord("PACK-ITEM-710049")));
    const recordsSeed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ mockSeedForm: Record<string, unknown> }> };
    const verified = recordsSeed.records.find((record) => record.mockSeedForm.emailaddress1 === returned?.workEmail);
    expect(verified?.mockSeedForm.srih_verified).toBe(true);
    expect(verified?.mockSeedForm.jobtitle).not.toBe(returned?.positionTitle);
    expect(changes.map((change) => change.itemId)).not.toContain("PACK-ITEM-710048");
  });
});
