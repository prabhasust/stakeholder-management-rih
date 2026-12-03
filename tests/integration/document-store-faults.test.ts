// T065: the five fault modes of the documents mock (T-FLT-01 to T-FLT-05; FR-010, FR-011, FR-014; NFR-AVL-11, the
// connector's part: no item is lost or stored twice; the job's retry and hold-aside is F-012). Fake timers carry
// the waits; the mock's log, stamped with the same faked clock, shows how long the connector waited.
import { afterEach, describe, expect, it, vi } from "vitest";
import { filesOf, moveRequestFor, storeForMove } from "../helpers/document-move-checks";
import { newRequestId, startConnectorHarness, storeRequestFor, type ConnectorHarness } from "../helpers/document-store-harness";
import { settle, useFakeTime, useRealTime } from "../helpers/fake-time";

describe("T065 the connector under each fault mode", () => {
  let harness: ConnectorHarness;
  afterEach(async () => {
    useRealTime();
    await harness?.close();
  });
  const setFault = (mode: "none" | "down" | "throttled" | "slow" | "bad_data" | "duplicate"): void => {
    harness.running.manager.setFault(harness.run.runId, mode);
  };

  it("T-FLT-01: throttled with Retry-After 2 waits at least 2 s, then stores once", async () => {
    harness = await startConnectorHarness({ retryAfterSeconds: 2 });
    const request = storeRequestFor("network", "sensitive");
    const requestId = newRequestId("store");
    setFault("throttled");
    // The first request is answered 429; the mock is back for the second.
    let sent = 0;
    harness.onSend = () => { sent += 1; if (sent === 2) setFault("none"); };
    useFakeTime();
    const { value: result } = await settle(() => harness.connector.storeDocument(harness.as("SEED-USER-001", requestId), request), harness.busy);

    expect(result.status === "success" && result.value.outcome).toBe("stored");
    const entries = harness.log().filter((entry) => entry.requestId === requestId);
    expect(entries[0].outcome).toBe("429");
    expect(entries[1].at - entries[0].at).toBeGreaterThanOrEqual(2_000);
    expect(filesOf(harness, request.hubDocumentId)).toHaveLength(1);
  });

  it("retries are counted: one throttled reply gives retryCount 1 in the result and in the diagnostic (FR-017, PR feedback 1)", async () => {
    harness = await startConnectorHarness({ retryAfterSeconds: 2 });
    const requestId = newRequestId("store");
    setFault("throttled");
    let sent = 0;
    harness.onSend = () => { sent += 1; if (sent === 2) setFault("none"); };
    useFakeTime();
    const { value: result } = await settle(() => harness.connector.storeDocument(harness.as("SEED-USER-001", requestId), storeRequestFor("network", "sensitive")), harness.busy);

    expect(result.status === "success" && result.value.outcome).toBe("stored");
    expect(result.retryCount).toBe(1);
    const diagnostic = harness.diagnostics.find((entry) => entry.requestIdentifier === requestId);
    expect(diagnostic?.retryCount).toBe(1);
  });

  it("retries are counted in a move: a promote that fails twice gives retryCount 2", async () => {
    harness = await startConnectorHarness({ runSettings: { failStep: { step: "promote", count: 2 } } });
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
    const requestId = newRequestId("move");
    useFakeTime();
    const { value: result } = await settle(
      () => harness.connector.moveDocument(harness.as("SEED-USER-004", requestId), moveRequestFor(stored, "retail-facing", "sensitive")),
      harness.busy,
    );

    expect(result.status === "success" && result.value.outcome).toBe("moved");
    expect(result.retryCount).toBe(2);
    expect(harness.diagnostics.find((entry) => entry.requestIdentifier === requestId)?.retryCount).toBe(2);
  });

  it("T-FLT-01: throttled throughout ends throttled with nothing stored", async () => {
    harness = await startConnectorHarness({ retryAfterSeconds: 2 });
    const request = storeRequestFor("network", "sensitive");
    setFault("throttled");
    useFakeTime();
    const { value: result } = await settle(() => harness.connector.storeDocument(harness.as("SEED-USER-001"), request), harness.busy);

    expect(result.status === "failure" && result.error.category).toBe("throttled");
    expect(filesOf(harness, request.hubDocumentId)).toEqual([]);
  });

  it("T-FLT-02: slow (10 s) on the upload gives timeout at 8,000 ms, no second upload, and a repeat leaves one file", async () => {
    harness = await startConnectorHarness();
    const request = storeRequestFor("network", "sensitive");
    const requestId = newRequestId("store");
    // The folder check runs normally; the mock turns slow for the upload itself.
    let uploadSent = false;
    let uploadsSent = 0;
    harness.onSend = (outgoing) => { if (outgoing.method === "PUT") { uploadSent = true; uploadsSent += 1; setFault("slow"); } };
    useFakeTime();
    // Once the upload is on its way, the clock may move: its 8,000 ms limit is the next timer, before the mock's 10 s.
    const { value: result, elapsedMilliseconds } = await settle(
      () => harness.connector.storeDocument(harness.as("SEED-USER-001", requestId), request),
      () => harness.busy() && !uploadSent,
    );

    expect(result.status === "failure" && result.error.category).toBe("timeout");
    expect(elapsedMilliseconds).toBeLessThan(10_000);
    expect(uploadsSent).toBe(1); // a write that timed out is not sent again inside the call (FR-011)
    // As on SharePoint, the slow upload is still applied once its delay ends, after the caller gave up (Story 6 s2).
    await vi.advanceTimersByTimeAsync(10_000);
    useRealTime();
    harness.onSend = undefined;
    setFault("none");
    const uploads = harness.log().filter((entry) => entry.requestId === requestId && entry.operation === "uploadSmallFile");
    expect(uploads.map((entry) => entry.outcome)).toEqual(["201"]);
    expect(filesOf(harness, request.hubDocumentId)).toHaveLength(1);

    // The repeat finds the same bytes already stored and answers stored, with still one file (FR-010).
    const repeat = await harness.connector.storeDocument(harness.as("SEED-USER-001", requestId), request);
    expect(repeat.status === "success" && repeat.value.outcome).toBe("stored");
    expect(filesOf(harness, request.hubDocumentId)).toHaveLength(1);
  });

  it("T-FLT-03: down gives unavailable; after 5 failed calls the breaker opens and the next call sends no request", async () => {
    harness = await startConnectorHarness();
    const ref = { driveId: "drive-network", itemId: "folder-network-general" };
    setFault("down");
    useFakeTime();
    for (let call = 0; call < 5; call += 1) {
      const { value: result } = await settle(() => harness.connector.readDocumentDetails(harness.as("SEED-USER-001"), ref), harness.busy);
      expect(result.status === "failure" && result.error.category).toBe("unavailable");
    }
    const requestId = newRequestId("open");
    const request = storeRequestFor("network", "sensitive");
    const { value: refused } = await settle(() => harness.connector.storeDocument(harness.as("SEED-USER-001", requestId), request), harness.busy);

    expect(refused.status === "failure" && refused.error.category).toBe("unavailable");
    expect(harness.log().filter((entry) => entry.requestId === requestId)).toEqual([]);
    expect(filesOf(harness, request.hubDocumentId)).toEqual([]);
    const health = await harness.connector.health();
    expect(health.status === "success" && health.value.status).toBe("unavailable");
  });

  it("T-FLT-04: bad data on details gives bad_data and passes on no field of the reply", async () => {
    harness = await startConnectorHarness();
    const stored = await harness.connector.storeDocument(harness.as("SEED-USER-001"), storeRequestFor("network", "sensitive"));
    if (stored.status !== "success") throw new Error("The file could not be stored.");
    setFault("bad_data");
    const result = await harness.connector.readDocumentDetails(harness.as("SEED-USER-001"), stored.value.pointer.ref);

    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    const text = JSON.stringify(result);
    expect(text).not.toContain(harness.store().malformedPayload);
    expect("value" in result).toBe(false);
  });

  it("T-FLT-05: duplicate on list returns each file once", async () => {
    harness = await startConnectorHarness();
    setFault("duplicate");
    const listed = await harness.connector.listDocuments(harness.as("SEED-USER-004"), harness.folder("network", "general"), { size: 100 });

    expect(listed.status).toBe("success");
    if (listed.status !== "success") return;
    const ids = listed.value.documents.map((document) => document.ref.itemId);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
