// T070: the per-user request limit (T-RATE-01; NFR-002, NFR-PERF-10). With a test-only limit of 5 per second, the
// sixth call in a second waits in the connector and is not sent in that second. F-002's per-user limiter keeps a
// connector at half of the limit it is given, so fewer than five go in the first second. No product limit is written
// here: SYS-004 has none recorded, and the headroom against a real one is F-036's (DEC-F007-13).
import { afterEach, describe, expect, it } from "vitest";
import { newRequestId, startConnectorHarness, storeRequestFor, type ConnectorHarness } from "../helpers/document-store-harness";
import { settle, useFakeTime, useRealTime } from "../helpers/fake-time";

const TEST_ONLY_LIMIT = { requests: 5, unit: "second" as const };

describe("T070 the per-user request limit", () => {
  let harness: ConnectorHarness;
  afterEach(async () => {
    useRealTime();
    await harness?.close();
  });

  it("T-RATE-01: the sixth call in a second waits in the connector and is not sent in that second", async () => {
    harness = await startConnectorHarness({ connector: { requestLimit: TEST_ONLY_LIMIT } });
    // Another user stores the file, which also teaches the connector the library ids.
    const stored = await harness.connector.storeDocument(harness.as("SEED-USER-004"), storeRequestFor("network", "sensitive"));
    if (stored.status !== "success") throw new Error("The file could not be stored.");
    const ids = Array.from({ length: 6 }, () => newRequestId("rate"));

    useFakeTime();
    const startedAt = Date.now();
    const { value: results } = await settle(
      () => Promise.all(ids.map((id) => harness.connector.readDocumentDetails(harness.as("SEED-USER-001", id), stored.value.pointer.ref))),
      harness.busy,
    );

    expect(results.every((result) => result.status === "success")).toBe(true);
    const sentAt = (id: string): number[] => harness.log().filter((entry) => entry.requestId === id).map((entry) => entry.at);
    const inFirstSecond = ids.flatMap(sentAt).filter((at) => at < startedAt + 1_000);
    expect(inFirstSecond.length).toBeLessThanOrEqual(TEST_ONLY_LIMIT.requests);
    // The sixth call was held back: its request went in a later second.
    expect(Math.min(...sentAt(ids[5]))).toBeGreaterThanOrEqual(startedAt + 1_000);
  });
});
