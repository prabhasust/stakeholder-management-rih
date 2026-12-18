// T049: the five fault modes of the portal mock, met by CON-16's receipt read (FR-012, FR-017, US6-6; T-FLT-06).
// As T-FLT-01 to T-FLT-05 for one receipt read; and, in duplicate mode, a receipt read answers once and a lodging adds
// one submission. Waits above 2 s run on a fake clock (tests/helpers/fake-clock.ts). No failed read returns a receipt.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { ConnectorResult } from "../../connectors/shared/result";
import {
  SEEDED_LODGER_ID, startPublicSources, TEST_PERSONA_ID, type PublicSourcesHarness, type SourceRun,
} from "../helpers/public-sources-harness";
import { connectPortal, PORTAL_SOURCE_ID } from "../helpers/public-sources-connectors";
import { receiptOfSeededSubmission } from "../helpers/public-sources-expected";
import { passFakeTime, runOnFakeClock, useFakeClock } from "../helpers/fake-clock";

const RECEIPT_ID = "RCPT-740001XX";
const SECOND = 1000;
const MARKING = "SIMULATED DATA – NOT A REAL COMMUNICATION";

let harness: PublicSourcesHarness;
beforeAll(async () => { harness = await startPublicSources(); });
afterAll(async () => { await harness.close(); });
afterEach(() => { vi.useRealTimers(); });

async function portalReader(run: SourceRun) {
  const { port } = await connectPortal(harness, run);
  return () => port.readSubmissionReceipt({ sourceId: PORTAL_SOURCE_ID }, RECEIPT_ID);
}

function expectNoReceipt(result: ConnectorResult<unknown>): void {
  expect(result.status).toBe("failure");
  expect(result).not.toHaveProperty("value");
}

describe("T-FLT-06 the receipt read meets each fault mode as the feeds reads do (FR-012, FR-017, US6-6)", () => {
  it("fr_012 throttled: three tries, then throttled with the wait; after the mode is cleared the receipt is read", async () => {
    const run = harness.newRun("portal");
    const readReceipt = await portalReader(run);
    harness.setFault(run, "throttled");
    useFakeClock();

    const throttled = await runOnFakeClock(readReceipt());

    expectNoReceipt(throttled);
    expect(throttled).toMatchObject({ error: { category: "throttled", retryAfterMilliseconds: 2 * SECOND } });
    expect(harness.portalMock.requestLog(run.runId)).toHaveLength(3);

    harness.setFault(run, "none");
    const recovered = await runOnFakeClock(readReceipt());
    expect(recovered.status === "success" && recovered.value).toEqual(receiptOfSeededSubmission("PACK-ITEM-740001"));
  });

  it("fr_017 slow: each try is cut off at 5,000 ms and the read ends as timeout inside 45,000 ms", async () => {
    const run = harness.newRun("portal");
    const readReceipt = await portalReader(run);
    harness.setFault(run, "slow");
    useFakeClock();

    const result = await runOnFakeClock(readReceipt());
    await passFakeTime(10 * SECOND);

    expectNoReceipt(result);
    expect(result).toMatchObject({ error: { category: "timeout" }, retryCount: 2 });
    expect(result.durationMilliseconds).toBeGreaterThanOrEqual(3 * 5 * SECOND);
    expect(result.durationMilliseconds).toBeLessThanOrEqual(45 * SECOND);
    expect(harness.portalMock.requestLog(run.runId)).toHaveLength(3);
  });

  it("fr_017 down: three failed reads open the breaker, no request is made while it is open, and the receipt is read after recovery", async () => {
    const run = harness.newRun("portal");
    const { port } = await connectPortal(harness, run);
    const readReceipt = () => port.readSubmissionReceipt({ sourceId: PORTAL_SOURCE_ID }, RECEIPT_ID);
    harness.setFault(run, "down");
    useFakeClock();

    for (let failedRead = 1; failedRead <= 3; failedRead += 1) {
      const failed = await runOnFakeClock(readReceipt());
      expectNoReceipt(failed);
      expect(failed).toMatchObject({ error: { category: "unavailable" }, retryCount: 2 });
    }
    expect(harness.portalMock.requestLog(run.runId)).toHaveLength(9);
    expect(port.health().status).toBe("breaker_open");

    expect(await readReceipt()).toMatchObject({ status: "failure", error: { category: "unavailable", ruleId: "breaker_open" } });
    expect(harness.portalMock.requestLog(run.runId)).toHaveLength(9);

    await passFakeTime(30 * SECOND);
    harness.setFault(run, "none");
    const recovered = await runOnFakeClock(readReceipt());
    expect(recovered.status).toBe("success");
  });

  it("fr_016 bad_data: the reply that is not a receipt is bad_data with no receipt, and is not tried again", async () => {
    const run = harness.newRun("portal");
    const readReceipt = await portalReader(run);
    harness.setFault(run, "bad_data");

    const result = await readReceipt();

    expectNoReceipt(result);
    expect(result).toMatchObject({ error: { category: "bad_data" }, retryCount: 0 });
    expect(harness.portalMock.requestLog(run.runId)).toHaveLength(1);
  });

  it("fr_015 duplicate: a receipt read answers once, with exactly one receipt", async () => {
    const run = harness.newRun("portal");
    const readReceipt = await portalReader(run);
    harness.setFault(run, "duplicate");

    const result = await readReceipt();

    expect(result.status === "success" && result.value).toEqual(receiptOfSeededSubmission("PACK-ITEM-740001"));
    expect(harness.portalMock.requestLog(run.runId)).toHaveLength(1);
  });

  it("fr_015 duplicate: a lodging by a seeded user is delivered twice and adds one submission, with one receipt", async () => {
    const run = harness.newRun("portal");
    harness.setFault(run, "duplicate");

    const lodged = await harness.call(run, "POST", "/gov/submissions", run.token(SEEDED_LODGER_ID), {
      body: { consultationItemId: "PACK-ITEM-730001", text: `We support the timetable. ${MARKING}` },
      headers: { "Idempotency-Key": randomUUID() },
    });
    const status = await harness.call(run, "GET", "/status", run.token(TEST_PERSONA_ID));

    expect(lodged.status).toBe(201);
    // Three submissions are seeded (740001, 740002 and F-045's 740004); the lodging makes the fourth, not a fourth and a fifth.
    expect((status.body as { counts: { submissions: number } }).counts.submissions).toBe(4);
    harness.setFault(run, "none");
    const { port } = await connectPortal(harness, run);
    const receiptId = (lodged.body as { receiptId: string }).receiptId;
    const read = await port.readSubmissionReceipt({ sourceId: PORTAL_SOURCE_ID }, receiptId);
    expect(read.status === "success" && read.value.receiptId).toBe(receiptId);
  });
});
