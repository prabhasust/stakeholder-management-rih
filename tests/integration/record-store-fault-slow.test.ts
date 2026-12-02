// The store is slow: a save stops after one attempt and says `timeout`; nothing is queued or copied and a later
// repeat leaves one row (T-FLT-02, T-FLT-07; FR-005, FR-006, SC-004). The mock's 10 s delay and the 8 s limit are
// shortened to 600 ms and 200 ms so the test is quick.
import { afterEach, describe, expect, it } from "vitest";
import { sample } from "../support/records-samples";
import { startConnectorHarness, requestLogOf, type ConnectorHarness } from "../support/records-connector-harness";

let harness: ConnectorHarness | undefined;
afterEach(async () => { await harness?.close(); harness = undefined; });

async function rowsTitled(started: ConnectorHarness, title: string): Promise<number> {
  const listed = await started.connector.listRecords(started.as("SEED-USER-004"), "issue", { where: { title }, fields: ["title"] });
  if (listed.status !== "success") throw new Error("list failed");
  return listed.value.records.length;
}

describe("T-FLT-02 a slow save gives timeout after one attempt", () => {
  it("makes one request, is not reported saved and leaves no row", async () => {
    harness = await startConnectorHarness({ slowDelayMilliseconds: 600 }, { attemptTimeoutMilliseconds: 200 });
    harness.running.setFault("slow");
    const started = Date.now();
    const result = await harness.connector.createRecord(harness.as("SEED-USER-004"), "issue", sample.issue({ title: "Slow save" }));

    expect(result.status === "failure" && result.error.category).toBe("timeout");
    expect(Date.now() - started).toBeLessThan(600);
    expect(requestLogOf(harness)).toHaveLength(0); // the slow reply never finished, so nothing was answered twice

    await new Promise((resolve) => setTimeout(resolve, 800)); // let the mock finish its delay
    harness.running.setFault("none");
    expect(await rowsTitled(harness, "Slow save")).toBe(0);
  });

  it("leaves exactly one row when the caller repeats the call later", async () => {
    harness = await startConnectorHarness({ slowDelayMilliseconds: 600 }, { attemptTimeoutMilliseconds: 200 });
    harness.running.setFault("slow");
    const fields = sample.issue({ title: "Slow then repeated" });
    const first = await harness.connector.createRecord(harness.as("SEED-USER-004"), "issue", fields);
    expect(first.status).toBe("failure");

    await new Promise((resolve) => setTimeout(resolve, 800));
    harness.running.setFault("none");
    expect((await harness.connector.createRecord(harness.as("SEED-USER-004"), "issue", fields)).status).toBe("success");
    expect(await rowsTitled(harness, "Slow then repeated")).toBe(1);
  });
});

describe("T-FLT-07 two separate calls with the same fields make two rows", () => {
  it("creates each record once, with its own id", async () => {
    harness = await startConnectorHarness();
    const fields = sample.issue({ title: "Same fields twice" });
    const first = await harness.connector.createRecord(harness.as("SEED-USER-004"), "issue", fields);
    const second = await harness.connector.createRecord(harness.as("SEED-USER-004"), "issue", fields);
    if (first.status !== "success" || second.status !== "success") throw new Error("setup failed");
    expect(first.value.id).not.toBe(second.value.id);
    expect(await rowsTitled(harness, "Same fields twice")).toBe(2);
  });
});
