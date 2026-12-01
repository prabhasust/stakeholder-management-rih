// T035: CON-09 keeps to half of the target's request limit, by holding back and never by dropping
// (FR-012, NFR-003, NFR-PERF-10, SC-005, TS-24). The limit here is the test-only fixture value.
import { describe, expect, it } from "vitest";
import { createPowerAutomateConnector } from "../../connectors/power-automate";
import { createFakeClock, testLimits } from "../support/con-09-test-kit";

describe("CON-09 request headroom", () => {
  it("lets at most floor(N / 2) requests leave in a period, and every request completes", async () => {
    const limitPerPeriod = 10;
    const periodMilliseconds = 60_000;
    const clock = createFakeClock(0);
    const sendTimes: number[] = [];
    const fetchFn = (async () => {
      sendTimes.push(clock.now());
      return new Response(JSON.stringify({
        name: "mock-run-0001",
        properties: { status: "Running", startTime: "2026-12-01T00:00:00.000Z", trigger: { name: "manual" }, correlation: { clientTrackingId: "x" } },
      }), { status: 202, headers: { "content-type": "application/json" } });
    }) as unknown as typeof fetch;
    const connector = createPowerAutomateConnector({
      mode: "simulated",
      environment: "simulation",
      baseUrl: "http://127.0.0.1:3007",
      environmentName: "Default-synthetic",
      limits: { ...testLimits, rateLimit: { requests: limitPerPeriod, unit: "minute" } },
      credentialSource: { getCredential: async () => "MOCK-TOKEN-unit" },
      fetchFn,
      now: clock.now,
      wait: clock.wait,
    });

    const results = [];
    for (let index = 0; index < limitPerPeriod * 2; index += 1) {
      results.push(await connector.startFlow("synthetic-reminder-flow", `t-${index}`));
    }

    expect(results.every((result) => result.status === "success")).toBe(true);
    expect(sendTimes).toHaveLength(limitPerPeriod * 2);
    const perPeriod = new Map<number, number>();
    for (const time of sendTimes) {
      const period = Math.floor(time / periodMilliseconds);
      perPeriod.set(period, (perPeriod.get(period) ?? 0) + 1);
    }
    for (const count of perPeriod.values()) expect(count).toBeLessThanOrEqual(Math.floor(limitPerPeriod / 2));
  });
});
