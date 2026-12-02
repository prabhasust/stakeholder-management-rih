// Reads, lists and searches fail the way saves do in throttled, slow and down modes, and return nothing
// partial or stale (T-FLT-06; FR-005, FR-009).
import { afterEach, describe, expect, it } from "vitest";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

let harness: ConnectorHarness | undefined;
afterEach(async () => { await harness?.close(); harness = undefined; });

const MODES = [
  { fault: "throttled", expected: "throttled", mock: { retryAfterSeconds: 30 }, settings: { callBudgetMilliseconds: 5000 } },
  { fault: "slow", expected: "timeout", mock: { slowDelayMilliseconds: 600 }, settings: { attemptTimeoutMilliseconds: 150, backOffMilliseconds: 1, retryLimit: 1 } },
  { fault: "down", expected: "unavailable", mock: {}, settings: { backOffMilliseconds: 1 } },
] as const;

describe.each(MODES)("T-FLT-06 $fault mode", ({ fault, expected, mock, settings }) => {
  it(`gives ${expected} for a read, a list and a search, with no content`, async () => {
    harness = await startConnectorHarness(mock, settings);
    const user = harness.as("SEED-USER-004");
    // A good read first, so there is something stale the connector could wrongly hand back.
    const listed = await harness.connector.listRecords(user, "interaction", { fields: ["subject"], pageSize: 1 });
    if (listed.status !== "success") throw new Error("setup failed");
    const id = listed.value.records[0].id;

    harness.running.setFault(fault);
    const results = [
      await harness.connector.readRecord(user, "interaction", id, ["subject"]),
      await harness.connector.listRecords(user, "interaction", { fields: ["subject"] }),
      await harness.connector.searchRecords(user, "meeting"),
    ];
    for (const result of results) {
      expect(result.status).toBe("failure");
      expect(result.status === "failure" && result.error.category).toBe(expected);
      expect("value" in result).toBe(false);
    }
  });
});
