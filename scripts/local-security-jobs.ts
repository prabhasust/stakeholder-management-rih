// F-008's two jobs as engine job triggers in the local landscape (F-009 R-06, T047): `security-event-dispatch` carries
// the backend's shared outbox to the security monitoring mock, and `elevation-reconcile` reads the privileged access
// mock into the shared elevation store. Both are F-008's own jobs, unchanged; only their wiring is here.
// The two mocks are the simulation's (one seedless run each, made at start), so a scenario's `tick` events drive the
// pick-up's events (IT-02 to IT-04) and an elevation (IT-24, IT-36, IT-74) in simulated time. Simulated mode only.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { PrivilegedAccessConnector } from "../connectors/privileged-access";
import { SecurityMonitoringConnector } from "../connectors/security-monitoring";
import type { SimulationEnvironment } from "../mocks/scenario-engine/local-environment";
import type { ElevationRecordStore, SecurityEventOutbox } from "../packages/security-domain/src/ports";
import { dispatchSecurityEvents } from "../services/background/src/jobs/dispatch-security-events";
import { reconcileOnce } from "../services/background/src/jobs/reconcile-elevations";
import type { HubClock } from "../services/bff/src/directory-access/membership-record";
import { createInMemoryReadCursorStore } from "../tests/support/in-memory-elevation-store";
import type { ExtraHubJob } from "./hub-job-triggers";

// The synthetic persona the local landscape's own mock runs belong to (F-002 fixed personas).
const LANDSCAPE_PERSONA = "MOCK-TEST-PERSONA";
// The F-008 elevation groups of the pack (generated, synthetic placeholders; FR-019 item 10).
const ELEVATION_INPUTS = "data/synthetic/inputs/sys-012-requests.json";
const LOCAL_LIMITS = {
  timeoutMilliseconds: 5000, retryLimit: 1, backOffMilliseconds: 200, circuitBreakerOpenMilliseconds: 30_000, processingLocation: "Australia",
} as const;

function connectorAddressFor(environment: SimulationEnvironment, backend: "sys-011" | "sys-012"): { address: string; bearer: string } {
  const run = environment.manager.createSeedless(LANDSCAPE_PERSONA, backend);
  return { address: `${environment.mockControlUrl}/v1/mock-runs/${run.runId}`, bearer: run.credential.credential };
}

export function localSecurityJobs(
  environment: SimulationEnvironment,
  shared: { outbox: SecurityEventOutbox; elevationStore: ElevationRecordStore; clock: HubClock },
): Record<string, ExtraHubJob> {
  const siemRun = connectorAddressFor(environment, "sys-011");
  const pamRun = connectorAddressFor(environment, "sys-012");
  const common = { environment: "simulation" as const, mode: "simulated" as const, limits: LOCAL_LIMITS, clock: shared.clock };
  const siem = new SecurityMonitoringConnector({ ...siemRun, ...common });
  const pam = new PrivilegedAccessConnector({ ...pamRun, ...common });
  const groups = (JSON.parse(readFileSync(ELEVATION_INPUTS, "utf8")) as { groupSetup: { approverGroupId: string; supportGroupId: string } }).groupSetup;
  const cursors = createInMemoryReadCursorStore();
  const writeLine = (line: unknown) => { process.stderr.write(`local-job: ${JSON.stringify(line)}\n`); };
  const deps = { store: shared.elevationStore, outbox: shared.outbox, clock: shared.clock, newId: () => randomUUID() };

  return {
    "security-event-dispatch": () => dispatchSecurityEvents({
      outbox: shared.outbox, port: siem, clock: shared.clock, backOffMilliseconds: LOCAL_LIMITS.backOffMilliseconds, log: writeLine, reportToRunTeam: writeLine,
    }),
    "elevation-reconcile": () => reconcileOnce({
      ...deps, port: pam, cursors, settings: { approverGroupId: groups.approverGroupId, supportGroupId: groups.supportGroupId }, log: writeLine, reportToRunTeam: writeLine,
    }),
  };
}
