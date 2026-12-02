// Keyword search is quick enough against the seeded mock (P-SRCH-01; NFR-001, NFR-PERF-03, NFR-PERF-09, NFR-INT-11).
// EARLY WARNING ONLY: this measures the mock on one machine. It is not evidence for the real record store,
// whose speed is shown by a person in sandbox mode.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const SEARCHES = 100;
const LIMIT_MILLISECONDS = 5000;
const REQUIRED_WITHIN_LIMIT = 95;
let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });

describe("P-SRCH-01 at least 95 of 100 keyword searches finish within 5 seconds", () => {
  it("measures each search from the caller's side", async () => {
    const context = harness.as("SEED-USER-004");
    const keywords = ["meeting", "policy", "briefing", "review", "regulation", "stakeholder", "update", "network", "retail", "risk"];
    const durations: number[] = [];
    for (let index = 0; index < SEARCHES; index += 1) {
      const startedAt = performance.now();
      const result = await harness.connector.searchRecords(context, keywords[index % keywords.length]);
      durations.push(performance.now() - startedAt);
      expect(result.status).toBe("success");
    }
    const within = durations.filter((duration) => duration <= LIMIT_MILLISECONDS).length;
    // Labelled early warning in the test output so no one reads it as evidence about the real store.
    console.info(`P-SRCH-01 (early warning, mock only): ${within}/${SEARCHES} within ${LIMIT_MILLISECONDS} ms; slowest ${Math.max(...durations).toFixed(0)} ms`);
    expect(within).toBeGreaterThanOrEqual(REQUIRED_WITHIN_LIMIT);
  });
});
