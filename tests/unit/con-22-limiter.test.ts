// CON-22's request limit (NFR-002, NFR-PERF-10): a limiter that needs no data classes (T-LIM-02), and the connector
// holding to it by waiting inside the call (T-LIM-01, unit half: an injected clock, no real waiting).
import "../support/offline-setup";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createRequestRateLimiter, createTargetRateLimiter, type TargetLimits } from "../../connectors/shared/types";
import { failureOf, hubMessage, valueOf } from "../helpers/con-22-connector";
import { startStubTarget, type StubTarget } from "../helpers/con-22-stub-target";

describe("t_lim_01 the connector's calls", () => {
  let clock = 0;
  const wait = async (milliseconds: number) => { clock += milliseconds; };
  let stub: StubTarget;
  beforeAll(async () => { stub = await startStubTarget(() => clock); }, 60_000);
  afterAll(async () => { await stub?.close(); });

  it("are at most 20 in each second: of 40 publishes, 20 before the clock reaches 1,000 ms and 20 after", async () => {
    clock = 0;
    stub.script(() => ({ status: 201 }));
    const connector = stub.connector({ now: () => clock, wait });
    for (let count = 1; count <= 40; count += 1) valueOf(await connector.publishToQueue({ message: hubMessage() }));
    expect(stub.calls.filter((call) => call.at < 1000)).toHaveLength(20);
    expect(stub.calls.filter((call) => call.at >= 1000 && call.at < 2000)).toHaveLength(20);
  });

  it("end throttled, with no call, when the wait would pass the call budget", async () => {
    clock = 0;
    stub.script(() => ({ status: 201 }));
    const connector = stub.connector({ now: () => clock, wait, variables: { CON22_REQUEST_LIMIT: "1", CON22_CALL_BUDGET_MS: "500" } });
    valueOf(await connector.publishToQueue({ message: hubMessage() }));
    expect(failureOf(await connector.publishToQueue({ message: hubMessage() }))).toBe("throttled");
    expect(stub.calls).toHaveLength(1);
  });

  // T047 (NFR-002, FR-012): the health call counts against the limit and carries the caller's request id.
  it("make health wait its turn: after one publish at a limit of 1 in each second, health is sent only once the clock reaches 1,000 ms", async () => {
    clock = 0;
    stub.script((call) => ({ status: call.method === "POST" ? 201 : 200 }));
    const connector = stub.connector({ now: () => clock, wait, variables: { CON22_REQUEST_LIMIT: "1" } });
    valueOf(await connector.publishToQueue({ message: hubMessage() }));
    expect(valueOf(await connector.health())).toEqual({ reachable: true, mode: "simulated" });
    expect(stub.calls.map((call) => call.at >= 1000)).toEqual([false, true]);
  });

  it("end health throttled, with no call, when the wait would pass the call budget", async () => {
    clock = 0;
    stub.script(() => ({ status: 201 }));
    const connector = stub.connector({ now: () => clock, wait, variables: { CON22_REQUEST_LIMIT: "1", CON22_CALL_BUDGET_MS: "500" } });
    valueOf(await connector.publishToQueue({ message: hubMessage() }));
    expect(failureOf(await connector.health())).toBe("throttled");
    expect(stub.calls).toHaveLength(1);
  });

  it("send the caller's request id with the health call", async () => {
    clock = 0;
    stub.script(() => ({ status: 200 }));
    const requestId = "22222222-2222-4222-8222-222222222222";
    await stub.connector({ now: () => clock, wait }).health({ requestId });
    expect(stub.calls.map((call) => call.requestId)).toEqual([requestId]);
  });
});

describe("t_lim_02 createRequestRateLimiter", () => {
  it("builds with no data classes and grants 20 in one second, then none until the next", () => {
    const limiter = createRequestRateLimiter({ requests: 20, unit: "second" });
    const granted = Array.from({ length: 21 }, () => limiter.tryAcquire(5_000)).filter(Boolean);
    expect(granted).toHaveLength(20);
    expect(limiter.tryAcquire(5_999)).toBe(false);
    expect(limiter.tryAcquire(6_000)).toBe(true);
  });

  it("refuses a limit of zero, a fraction and an unknown unit", () => {
    expect(() => createRequestRateLimiter({ requests: 0, unit: "second" })).toThrow();
    expect(() => createRequestRateLimiter({ requests: 1.5, unit: "second" })).toThrow();
    expect(() => createRequestRateLimiter({ requests: 20, unit: "day" as "second" })).toThrow();
  });

  it("leaves createTargetRateLimiter refusing a target with no approved class", () => {
    const limits: TargetLimits = {
      timeoutMilliseconds: 1, retryLimit: 0, backOffMilliseconds: 1, circuitBreakerOpenMilliseconds: 1,
      processingLocation: "Australia", approvedDataClasses: [], rateLimit: { requests: 20, unit: "second" },
    };
    expect(() => createTargetRateLimiter(limits)).toThrow();
  });
});
