// T066: the shared errors (T-SHR-01; FR-009). Under each fault mode the connector's health reflects what its calls met
// (health makes no call of its own: it reports the breaker), and every failure a caller gets is one of the nine
// shared categories, never a SharePoint code or text.
import { afterEach, describe, expect, it } from "vitest";
import type { ConnectorResult } from "../../connectors/shared/result";
import { newRequestId, startConnectorHarness, storeRequestFor, type ConnectorHarness } from "../helpers/document-store-harness";
import { settle, useFakeTime, useRealTime } from "../helpers/fake-time";

// The nine categories of F-002 (connectors/shared/types.ts), written out so the test does not read the type it checks.
const SHARED_CATEGORIES = ["unauthorised", "forbidden", "not_found", "conflict", "throttled", "unavailable", "timeout", "bad_data", "duplicate"];
const MODES = ["none", "down", "throttled", "slow", "bad_data", "duplicate"] as const;

describe("T066 health and the nine shared categories under each fault mode", () => {
  let harness: ConnectorHarness;
  afterEach(async () => {
    useRealTime();
    await harness?.close();
  });

  it.each(MODES)("under %s: every failure is a shared category, and health matches the breaker", async (mode) => {
    harness = await startConnectorHarness({ retryAfterSeconds: 2 });
    const seeded = await harness.connector.storeDocument(harness.as("SEED-USER-004"), storeRequestFor("network", "general"));
    if (seeded.status !== "success") throw new Error("The file could not be stored.");
    harness.running.manager.setFault(harness.run.runId, mode);
    useFakeTime();

    const calls: Array<() => Promise<ConnectorResult<unknown>>> = [
      () => harness.connector.listFolders(harness.as("SEED-USER-004")),
      () => harness.connector.listDocuments(harness.as("SEED-USER-004"), harness.folder("network", "general")),
      () => harness.connector.readDocumentDetails(harness.as("SEED-USER-004"), seeded.value.pointer.ref),
      () => harness.connector.downloadDocument(harness.as("SEED-USER-004"), seeded.value.pointer.ref),
      () => harness.connector.previewAudience(harness.as("SEED-USER-004"), harness.folder("network", "general")),
      () => harness.connector.storeDocument(harness.as("SEED-USER-004", newRequestId("store")), storeRequestFor("network", "general")),
    ];
    const failures: string[] = [];
    for (const call of calls) {
      // Under `slow`, every request outlasts its 8,000 ms limit: the clock may move while one is on its way.
      const { value: result } = await settle(call, mode === "slow" ? () => false : harness.busy);
      if (result.status === "failure") failures.push(result.error.category);
    }

    for (const category of failures) expect(SHARED_CATEGORIES).toContain(category);
    if (mode === "none" || mode === "duplicate") expect(failures).toEqual([]);
    if (mode === "down") expect(new Set(failures)).toEqual(new Set(["unavailable"]));
    if (mode === "throttled") expect(new Set(failures)).toEqual(new Set(["throttled"]));
    if (mode === "slow") expect(new Set(failures)).toEqual(new Set(["timeout", "unavailable"]));
    if (mode === "bad_data") expect(failures.length).toBeGreaterThan(0);

    // Down and slow end each of the six calls unavailable or timed out, so the breaker is open after five.
    const health = await harness.connector.health();
    const expected = mode === "down" || mode === "slow" ? "unavailable" : "ok";
    expect(health.status === "success" && health.value).toEqual({ status: expected, mode: "simulated" });
  });
});
