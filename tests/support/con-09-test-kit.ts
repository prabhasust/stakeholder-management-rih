// Helpers shared by the CON-09 tests: the test-only target limits, a fake clock and a connector built on the flows mock.
import { readFileSync } from "node:fs";
import { createPowerAutomateConnector, type PowerAutomateConnector } from "../../connectors/power-automate";
import type { TargetLimits } from "../../connectors/shared/types";
import { ENVIRONMENT_NAME, type FlowsMockHarness } from "./flows-mock-harness";

export const testLimits: TargetLimits = JSON.parse(readFileSync("tests/fixtures/con-09-test-limits.json", "utf8")) as TargetLimits;

export interface FakeClock {
  now(): number;
  wait(milliseconds: number): Promise<void>;
  /** Every wait asked for, in order. */
  readonly waits: number[];
}

/** A clock that moves forward when something waits, so retry and back-off times need no real waiting. */
export function createFakeClock(start = 1_000_000): FakeClock {
  let current = start;
  const waits: number[] = [];
  return {
    waits,
    now: () => current,
    async wait(milliseconds) {
      waits.push(milliseconds);
      current += milliseconds;
    },
  };
}

export function connectorFor(
  harness: FlowsMockHarness,
  overrides: { limits?: Partial<TargetLimits>; clock?: FakeClock; fetchFn?: typeof fetch } = {},
): PowerAutomateConnector {
  return createPowerAutomateConnector({
    mode: "simulated",
    environment: "simulation",
    baseUrl: harness.baseUrl,
    environmentName: ENVIRONMENT_NAME,
    limits: { ...testLimits, ...overrides.limits },
    credentialSource: { getCredential: async () => harness.credential },
    now: overrides.clock?.now,
    wait: overrides.clock?.wait,
    fetchFn: overrides.fetchFn,
  });
}
