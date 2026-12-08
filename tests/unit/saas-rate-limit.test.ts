// F-041 T035: T-RATE-01, no more than the product's allowance of calls in a second (FR-017; NFR-PERF-10).
import { afterEach, describe, expect, it } from "vitest";
import { startSaasHarness, type SaasHarness } from "../helpers/saas-harness";
import { EVERYTHING } from "../helpers/saas-mock-harness";

let harness: SaasHarness;

afterEach(async () => {
  await harness?.close();
});

describe("T-RATE-01 ten calls a second", () => {
  it("holds the eleventh back until the next second", async () => {
    harness = await startSaasHarness();
    const calls = () => harness.server.mock.receivedCalls(harness.server.runId).length;
    const startedAt = Date.now();

    const reads = Array.from({ length: 11 }, () => harness.connector.readChangedRecords(harness.context(), { changedSince: EVERYTHING }));
    await new Promise((resolve) => setTimeout(resolve, 700));
    const reachedWithinTheSecond = calls();
    const results = await Promise.all(reads);

    expect(reachedWithinTheSecond).toBe(10);
    expect(calls()).toBe(11);
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(1_000);
    expect(results.every((result) => result.status === "success")).toBe(true);
  }, 20_000);
});
