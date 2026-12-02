// The store says "too many requests": a save waits as long as it was told, then saves once; a store that stays
// throttled gives the caller `throttled` and nothing is reported saved (T-FLT-01, T-FLT-01b; FR-005, FR-009, SC-004).
// The mock's Retry-After is shortened to 1 second so the wait is real but short; the default of 30 s equals the call budget.
import { afterEach, describe, expect, it } from "vitest";
import { sample, EXECUTIVE_USER_ID } from "../support/records-samples";
import { startConnectorHarness, requestLogOf, type ConnectorHarness } from "../support/records-connector-harness";

let harness: ConnectorHarness | undefined;
afterEach(async () => { await harness?.close(); harness = undefined; });

async function titledIssueCount(started: ConnectorHarness, title: string): Promise<number> {
  const listed = await started.connector.listRecords(started.as("SEED-USER-004"), "issue", { where: { title }, fields: ["title"] });
  if (listed.status !== "success") throw new Error("list failed");
  return listed.value.records.length;
}

describe("T-FLT-01 a throttled save waits for Retry-After and saves once", () => {
  it("returns success after the wait, with exactly one row", async () => {
    harness = await startConnectorHarness({ retryAfterSeconds: 1 }, { backOffMilliseconds: 10 });
    harness.running.setFault("throttled");
    const started = Date.now();
    const saving = harness.connector.createRecord(harness.as("SEED-USER-004"), "issue", sample.issue({ title: "Throttled then saved", responsiblePerson: EXECUTIVE_USER_ID }));
    // Clear the fault once the first attempt has been answered with 429.
    while (requestLogOf(harness).length === 0) await new Promise((resolve) => setTimeout(resolve, 10));
    harness.running.setFault("none");

    const result = await saving;
    expect(result.status).toBe("success");
    expect(Date.now() - started).toBeGreaterThanOrEqual(1000);
    expect(await titledIssueCount(harness, "Throttled then saved")).toBe(1);
  });
});

describe("T-FLT-01b a store that stays throttled gives throttled", () => {
  it("never reports success and leaves no row", async () => {
    harness = await startConnectorHarness({ retryAfterSeconds: 1 }, { backOffMilliseconds: 10, callBudgetMilliseconds: 1500 });
    harness.running.setFault("throttled");
    const result = await harness.connector.createRecord(harness.as("SEED-USER-004"), "issue", sample.issue({ title: "Always throttled" }));
    expect(result.status).toBe("failure");
    expect(result.status === "failure" && result.error.category).toBe("throttled");

    harness.running.setFault("none");
    expect(await titledIssueCount(harness, "Always throttled")).toBe(0);
  });

  it("gives throttled at once, with the retry time, when Retry-After is longer than the call budget", async () => {
    harness = await startConnectorHarness({ retryAfterSeconds: 30 }, { callBudgetMilliseconds: 5000 });
    harness.running.setFault("throttled");
    const started = Date.now();
    const result = await harness.connector.createRecord(harness.as("SEED-USER-004"), "issue", sample.issue({ title: "Too long a wait" }));
    expect(result.status === "failure" && result.error.category).toBe("throttled");
    expect(Date.now() - started).toBeLessThan(2000);
  });
});
