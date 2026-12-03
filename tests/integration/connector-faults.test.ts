// Conformance for every F-008 connector against its mock: the interface, the five fault modes, the breaker.
// TS-CONN-01, TS-CONN-FAULT. Runs for each target in tests/support/conformance-targets.ts.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SHARED_ERROR_CATEGORIES } from "../../connectors/shared/result";
import {
  conformanceTargets,
  targetFacts,
  type ConformanceConnector,
  type ConformanceTarget,
} from "../support/conformance-targets";
import {
  countLoggedRequests,
  failureOf,
  setFault,
  simulatedOptions,
  startRun,
  startServerFor,
} from "../support/conformance-harness";
import { createFakeClock } from "../support/fake-clock";

describe("conformance registry (T038)", () => {
  it("lists each connector at most once, and only connectors this feature builds", () => {
    const names = conformanceTargets.map((target) => target.name);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(Object.keys(targetFacts)).toContain(name);
  });
});

function sorted(ids: readonly string[]): string[] {
  return [...ids].sort();
}

describe.each(conformanceTargets)("$name connector and $mockBackend mock: faults", (target: ConformanceTarget) => {
  let server: Awaited<ReturnType<typeof startServerFor>>;

  beforeAll(async () => {
    server = await startServerFor(target);
  });
  afterAll(async () => {
    await server.stop();
  });

  async function freshConnector() {
    const run = await startRun(target, server.baseUrl);
    return { run, connector: target.createConnector(simulatedOptions(run)) };
  }

  /** After a fault clears, the same call must move every item: nothing was lost on the way. */
  async function expectNothingLost(connector: ConformanceConnector): Promise<void> {
    const outcome = await connector.exerciseSample();
    expect(sorted(outcome.takenItemIds)).toEqual(sorted(outcome.sentItemIds));
  }

  it("FR-022 SIM-CON-04: health() and capabilities() list the operations", async () => {
    const { connector } = await freshConnector();
    expect(await connector.health()).toMatchObject({ ok: true, mode: "simulated" });
    expect([...connector.capabilities()].sort()).toEqual([...target.expectedOperations].sort());
  });

  it("FR-023 SIM-MCK-05: down gives unavailable and loses no item", async () => {
    const { run, connector } = await freshConnector();
    await setFault(server.baseUrl, run, "down");
    const failure = await failureOf(connector.exerciseSample());
    expect(failure.category).toBe("unavailable");
    await setFault(server.baseUrl, run, "none");
    await expectNothingLost(connector);
  });

  it("FR-023 SIM-MCK-05: slow (10 s) against the 5 s time-out gives timeout and loses no item", async () => {
    const { run, connector } = await freshConnector();
    await setFault(server.baseUrl, run, "slow");
    const failure = await failureOf(connector.exerciseSample());
    expect(failure.category).toBe("timeout");
    await setFault(server.baseUrl, run, "none");
    await expectNothingLost(connector);
  }, 20_000);

  it("FR-023 SIM-CON-05: throttled with Retry-After gives throttled, names the wait, and loses no item", async () => {
    const { run, connector } = await freshConnector();
    await setFault(server.baseUrl, run, "throttled");
    const failure = await failureOf(connector.exerciseSample());
    expect(failure.category).toBe("throttled");
    expect(failure.retryAfterMilliseconds).toBeGreaterThanOrEqual(30_000); // the mock says Retry-After: 30
    await setFault(server.baseUrl, run, "none");
    await expectNothingLost(connector);
  });

  it("FR-026 SIM-CON-08: bad data is rejected, reported, and loses no item", async () => {
    const { run, connector } = await freshConnector();
    await setFault(server.baseUrl, run, "bad_data");
    const failure = await failureOf(connector.exerciseSample());
    expect(failure.category).toBe("bad_data");
    expect(connector.diagnostics().at(-1)?.outcome).toBe("bad_data");
    await setFault(server.baseUrl, run, "none");
    await expectNothingLost(connector);
  });

  it("FR-023 SIM-MCK-05: a duplicate is taken once", async () => {
    const { run, connector } = await freshConnector();
    await setFault(server.baseUrl, run, "duplicate");
    const outcome = await connector.exerciseSample();
    expect(new Set(outcome.takenItemIds).size).toBe(outcome.takenItemIds.length);
    expect(sorted(outcome.takenItemIds)).toEqual(sorted(outcome.sentItemIds));
  });

  it("NFR-INT-03 TS-CONN-01: every failure is one of the shared categories", async () => {
    const { run, connector } = await freshConnector();
    for (const mode of ["down", "throttled", "bad_data"] as const) {
      await setFault(server.baseUrl, run, mode);
      const failure = await failureOf(connector.exerciseSample());
      expect(SHARED_ERROR_CATEGORIES).toContain(failure.category);
    }
  });

  it("SIM-CON-05: after three failures the breaker stops calls for 30 s", async () => {
    const run = await startRun(target, server.baseUrl);
    const clock = createFakeClock(new Date("2026-12-01T09:00:00.000Z"));
    const connector = target.createConnector(simulatedOptions(run, { clock }));
    await setFault(server.baseUrl, run, "down");
    for (let failure = 1; failure <= 3; failure += 1) {
      expect((await failureOf(connector.exerciseSample())).category).toBe("unavailable");
    }

    const callsBefore = await countLoggedRequests(server.baseUrl, run);
    const stopped = await failureOf(connector.exerciseSample());
    expect(stopped.category).toBe("unavailable");
    expect(await countLoggedRequests(server.baseUrl, run)).toBe(callsBefore); // the call never left the connector

    await setFault(server.baseUrl, run, "none");
    clock.advanceMinutes(0.5); // 30 s, the stop period
    await expectNothingLost(connector);
  });
});
