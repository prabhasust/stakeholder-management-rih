// F-041 T035: T-FLT-01, T-FLT-02, T-FLT-06 and the connector part of T-FLT-03 (FR-013, FR-017; NFR-002,
// NFR-PERF-10, SIM-CON-05). The limits are test-only values (data-model §7). Real time is used, with the real limits.
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { seedSourceRecord, startSaasHarness, type SaasHarness } from "../helpers/saas-harness";
import { EVERYTHING } from "../helpers/saas-mock-harness";
import type { SendableRecord } from "../../packages/saas-domain/ports";

let harness: SaasHarness;

afterEach(async () => {
  vi.useRealTimers();
  await harness?.close();
});

const record = seedSourceRecord("COM-001") as SendableRecord;
const send = (sendRequestId = randomUUID()) => harness.connector.sendRecord(harness.context(), { sendRequestId, record });
const read = () => harness.connector.readChangedRecords(harness.context(), { changedSince: EVERYTHING });
const calls = () => harness.server.mock.receivedCalls(harness.server.runId);
const setFault = (mode: Parameters<SaasHarness["server"]["manager"]["setFault"]>[1]) =>
  harness.server.manager.setFault(harness.server.runId, mode);

describe("T-FLT-01 a throttling product", () => {
  it("is waited for as long as it asks, three attempts in all, and nothing is stored twice", async () => {
    harness = await startSaasHarness();
    setFault("throttled");
    const startedAt = Date.now();

    const result = await send();

    expect(result).toMatchObject({ status: "failure", error: { category: "throttled" }, retryCount: 2 });
    // The product asks for 1 second before each of the two retries.
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(2_000);
    expect(calls().map((call) => call.status)).toEqual([429, 429, 429]);
    expect(harness.server.mock.offeredRecords(harness.server.runId)).toEqual([]);
  }, 20_000);

  it("is not waited for when the wait does not fit the time the call has", async () => {
    harness = await startSaasHarness({ mock: { retryAfterSeconds: 30 } });
    setFault("throttled");
    const startedAt = Date.now();

    const result = await send();

    expect(result).toMatchObject({ status: "failure", error: { category: "throttled", retryAfterMilliseconds: 30_000 } });
    expect(Date.now() - startedAt).toBeLessThan(1_000);
    expect(calls()).toHaveLength(1);
  });
});

describe("T-FLT-02 a slow product", () => {
  it("ends each attempt at 2 seconds and the call within 9, as a timeout", async () => {
    harness = await startSaasHarness();
    setFault("slow");
    const startedAt = Date.now();

    const result = await send();

    const elapsed = Date.now() - startedAt;
    expect(result).toMatchObject({ status: "failure", error: { category: "timeout" } });
    expect(elapsed).toBeGreaterThanOrEqual(6_000);
    expect(elapsed).toBeLessThanOrEqual(9_100);
    expect(calls()).toHaveLength(3);
  }, 30_000);
});

describe("T-FLT-06 an attempt that timed out after the product stored it", () => {
  it("is retried under the same key, answered 200, and makes one record", async () => {
    harness = await startSaasHarness({ settings: { attemptTimeoutMilliseconds: 500 } });
    setFault("slow");
    const sendRequestId = randomUUID();

    const sending = send(sendRequestId);
    await vi.waitFor(() => expect(calls()).toHaveLength(1));
    setFault("none");
    const result = await sending;

    expect(result).toMatchObject({ status: "success", value: { repeated: true }, retryCount: 1 });
    expect(calls().map((call) => [call.idempotencyKey, call.status])).toEqual([[sendRequestId, 201], [sendRequestId, 200]]);
    expect(harness.server.mock.offeredRecords(harness.server.runId)).toHaveLength(1);
  }, 20_000);
});

describe("T-FLT-09 throttling is not a product that is down (T052)", () => {
  it("leaves the circuit closed however often the product answers 429", async () => {
    harness = await startSaasHarness({ mock: { retryAfterSeconds: 30 } });
    setFault("throttled");

    for (let call = 0; call < 6; call += 1) expect(await read()).toMatchObject({ error: { category: "throttled" } });

    expect(harness.connector.circuitState()).toBe("closed");
    expect(calls()).toHaveLength(6);
  });

  it("ends a wait for the hub's own allowance as throttled, calls nothing afterwards and leaves the circuit closed", async () => {
    harness = await startSaasHarness({
      settings: { requestsPerSecond: 1, attemptTimeoutMilliseconds: 1_000, totalBudgetMilliseconds: 1_500 },
    });
    expect((await read()).status).toBe("success");

    const held = await Promise.all(Array.from({ length: 6 }, () => read()));
    // Long enough for the next two windows, in which a wait left running would still make its call.
    await new Promise((resolve) => setTimeout(resolve, 2_000));

    for (const result of held) expect(result).toMatchObject({ status: "failure", error: { category: "throttled", retryable: true } });
    expect(calls()).toHaveLength(1);
    expect(harness.connector.circuitState()).toBe("closed");
  }, 20_000);
});

describe("T-FLT-03 a product that stays down", () => {
  it("is left alone for 30 seconds after five failed calls, then tried again", async () => {
    harness = await startSaasHarness({ settings: { backOffMilliseconds: 1 } });
    setFault("down");
    for (let call = 0; call < 4; call += 1) await read();
    expect(harness.connector.circuitState()).toBe("closed");

    await read();

    expect(harness.connector.circuitState()).toBe("open");
    const reached = calls().length;
    expect(await read()).toMatchObject({ status: "failure", error: { category: "unavailable", ruleId: "breaker_open" } });
    expect(await send()).toMatchObject({ status: "failure", error: { category: "unavailable" } });
    expect(calls()).toHaveLength(reached);

    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 29_000);
    expect(harness.connector.circuitState()).toBe("open");
    vi.setSystemTime(Date.now() + 1_000);
    expect(harness.connector.circuitState()).toBe("closed");
    vi.useRealTimers();
    setFault("none");
    expect((await read()).status).toBe("success");
  }, 30_000);
});
