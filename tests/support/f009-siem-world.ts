// The security monitoring side of the F-009 tests (T042, T043): F-008's monitoring mock (sys-011) on its own server,
// the hub's connector to it, an in-memory F-008 outbox, and F-008's own dispatch job between them. The F-009 code under
// test writes to the outbox; the tests read what the mock received and the alerts its rules raised.
// The clock is the caller's hub clock, so the outbox and the dispatch run on the same simulated time as the pick-up.
// Synthetic data only.
import { SecurityMonitoringConnector } from "../../connectors/security-monitoring";
import { BackendRouter } from "../../mocks/shared/backend-router";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { mountSecurityMonitoringMock } from "../../mocks/sys-011-security-monitoring";
import type { Clock, SecurityEvent, SecurityEventOutbox } from "../../packages/security-domain/src/ports";
import { dispatchSecurityEvents } from "../../services/background/src/jobs/dispatch-security-events";
import { setFault, startRun, quickLimits, type ConformanceRun } from "./conformance-harness";
import { targetFacts } from "./conformance-targets";
import { createInMemorySecurityEventOutbox } from "./in-memory-elevation-store";
import { startMockServer } from "./start-mock-server";

export interface SiemAlert {
  rule: string;
  [field: string]: unknown;
}

export interface SiemWorld {
  /** F-008's outbox: the F-009 code under test writes here. */
  outbox: SecurityEventOutbox;
  /** Runs F-008's dispatch job once: everything due goes to the monitoring mock. */
  dispatch(): Promise<void>;
  /** The events the monitoring mock holds, oldest first. */
  received(): Promise<SecurityEvent[]>;
  /** The alerts the mock's rules raised, oldest first. */
  alerts(): Promise<SiemAlert[]>;
  setFault(mode: FaultMode): Promise<void>;
  stop(): Promise<void>;
}

async function readMock(run: ConformanceRun, path: string): Promise<Record<string, unknown>> {
  const response = await fetch(`${run.runAddress}${path}`, { headers: { authorization: `Bearer ${run.bearer}` } });
  if (response.status !== 200) throw new Error(`The monitoring mock answered ${response.status} to ${path}.`);
  return (await response.json()) as Record<string, unknown>;
}

export async function startSiemWorld(clock: Clock): Promise<SiemWorld> {
  const backendRouter = new BackendRouter();
  const manager = new MockRunManager();
  mountSecurityMonitoringMock(backendRouter, manager);
  const server = await startMockServer({ backendRouter, manager });
  const run = await startRun(targetFacts["security-monitoring"], server.baseUrl);
  const siem = new SecurityMonitoringConnector({
    address: run.connectorAddress, bearer: run.bearer, environment: "simulation", mode: "simulated", limits: quickLimits, clock,
  });
  const outbox = createInMemorySecurityEventOutbox();

  return {
    outbox,
    async dispatch() {
      await dispatchSecurityEvents({ outbox, port: siem, clock, backOffMilliseconds: 1000, log: () => undefined, reportToRunTeam: () => undefined });
    },
    async received() {
      return (await readMock(run, "/siem/events?pageSize=500")).events as SecurityEvent[];
    },
    async alerts() {
      return (await readMock(run, "/siem/alerts?pageSize=500")).alerts as SiemAlert[];
    },
    setFault: (mode) => setFault(server.baseUrl, run, mode),
    stop: () => server.stop(),
  };
}
