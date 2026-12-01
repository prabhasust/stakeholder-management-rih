// T034: after repeated `unavailable`, CON-09 makes no call during the open period (FR-010, CF-10, TS-23).
import { describe, expect, it } from "vitest";
import { createPowerAutomateConnector } from "../../connectors/power-automate";
import { createFakeClock, testLimits } from "../support/con-09-test-kit";

const unavailableBody = JSON.stringify({ error: { code: "ServiceUnavailable", message: "down" } });

describe("CON-09 circuit breaker", () => {
  it("makes no call while the circuit is open, and calls again when the open period has passed", async () => {
    const clock = createFakeClock();
    let calls = 0;
    const fetchFn = (async () => {
      calls += 1;
      return new Response(unavailableBody, { status: 503, headers: { "content-type": "application/json" } });
    }) as unknown as typeof fetch;
    const connector = createPowerAutomateConnector({
      mode: "simulated",
      environment: "simulation",
      baseUrl: "http://127.0.0.1:3007",
      environmentName: "Default-synthetic",
      limits: { ...testLimits, retryLimit: 1, rateLimit: { requests: 1000, unit: "minute" } },
      credentialSource: { getCredential: async () => "MOCK-TOKEN-unit" },
      fetchFn,
      now: clock.now,
      wait: clock.wait,
    });

    const first = await connector.startFlow("synthetic-reminder-flow", "t-1");
    expect(first.status).toBe("failure");
    expect(first.status === "failure" && first.error.category).toBe("unavailable");
    expect(connector.circuitState()).toBe("open");
    const callsAfterFirst = calls;
    expect(callsAfterFirst).toBe(2); // one call and one retry

    const second = await connector.startFlow("synthetic-reminder-flow", "t-2");
    expect(second.status === "failure" && second.error.category).toBe("unavailable");
    expect(calls).toBe(callsAfterFirst);

    await clock.wait(testLimits.circuitBreakerOpenMilliseconds);
    expect(connector.circuitState()).toBe("closed");
    await connector.startFlow("synthetic-reminder-flow", "t-3");
    expect(calls).toBeGreaterThan(callsAfterFirst);
  });
});
