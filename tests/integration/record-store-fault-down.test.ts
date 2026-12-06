// The store is down: each save gives `unavailable`, the circuit opens after five failures and the sixth call
// makes no request; nothing is queued (T-FLT-03; FR-005, SIM-CON-05, SC-004).
import { afterEach, describe, expect, it } from "vitest";
import { sample } from "../support/records-samples";
import { startConnectorHarness, requestLogOf, type ConnectorHarness } from "../support/records-connector-harness";

let harness: ConnectorHarness | undefined;
afterEach(async () => { await harness?.close(); harness = undefined; });

describe("T-FLT-03 a down store opens the circuit", () => {
  it("gives unavailable five times, then refuses the sixth without a request", async () => {
    harness = await startConnectorHarness({}, { backOffMilliseconds: 1 });
    harness.running.setFault("down");
    const user = harness.as("SEED-USER-004");

    for (let save = 1; save <= 5; save += 1) {
      const result = await harness.connector.createRecord(user, "issue", sample.issue({ title: `Down save ${save}` }));
      expect(result.status === "failure" && result.error.category).toBe("unavailable");
    }
    const requestsBefore = requestLogOf(harness).length;

    const sixth = await harness.connector.createRecord(user, "issue", sample.issue({ title: "Down save 6" }));
    expect(sixth.status === "failure" && sixth.error.category).toBe("unavailable");
    expect(requestLogOf(harness).length).toBe(requestsBefore);
  });

  it("leaves no row and queues nothing once the store is back", async () => {
    harness = await startConnectorHarness({}, { backOffMilliseconds: 1, breakerOpenMilliseconds: 50 });
    harness.running.setFault("down");
    const user = harness.as("SEED-USER-004");
    await harness.connector.createRecord(user, "issue", sample.issue({ title: "Lost while down" }));

    harness.running.setFault("none");
    await new Promise((resolve) => setTimeout(resolve, 100));
    const listed = await harness.connector.listRecords(user, "issue", { where: { title: "Lost while down" }, fields: ["title"] });
    expect(listed.status === "success" && listed.value.records).toHaveLength(0);
  });
});
