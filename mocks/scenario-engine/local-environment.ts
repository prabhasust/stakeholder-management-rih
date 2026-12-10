// The local simulation environment: the shared mock-control server, the test-only target and the output folder, all on
// loopback (FR-017, FR-029). The CLI, the tests and `npm run start:local` start one of these; no tenant is involved.
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import { EngineIntakeRegistry, sharedIntakeRegistry } from "../shared/engine-intake-registry";
import { BackendRouter } from "../shared/backend-router";
import { createMockControlServer } from "../shared/mock-control-server";
import { registerFeedsEngineIntake } from "../sys-013-public-feeds/feeds-engine-intake";
import { registerPortalEngineIntake } from "../sys-023-consultation-portal/portal-engine-intake";
import { createConsultationPortalMock, type ConsultationPortalMock } from "../sys-023-consultation-portal/server";
import { createPublicFeedsMock, type PublicFeedsMock } from "../sys-013-public-feeds/server";
import { mountAuditLabelsMock } from "../sys-010-audit-labels";
import { mountPrivilegedAccessMock, type PrivilegedAccessMockOptions } from "../sys-012-privileged-access";
import { mountSecurityMonitoringMock } from "../sys-011-security-monitoring";
import { MockRunManager } from "../shared/run-manager";
import { startProxy } from "../direct-call-proxy/proxy-server";
import type { ProxyLog } from "../direct-call-proxy/proxy-log";
import type { ProbeReport } from "../ring-fence-probe/probe-report";
import { loadSimulationSettings, type SimulationSettings } from "./environment-guard";
import { MockControlClient } from "./mock-control-client";
import { JobTriggerRegistry, sharedJobTriggers } from "./target-map";
import { TestOnlyTarget } from "./test-only-target";

export interface SimulationEnvironment {
  mockControlUrl: string;
  manager: MockRunManager;
  /** Where a mock that starts later mounts its own controls (F-041: the SaaS mock). */
  backendRouter: BackendRouter;
  testOnlyTarget: TestOnlyTarget;
  /** The jobs a `tick` can trigger in the `local` profile; F-012 registers the background service's jobs here. */
  localJobs: JobTriggerRegistry;
  /** F-037 (CR-F037-06): the feeds mock (SYS-013) and the portal mock (SYS-023). Each listens in its own start part. */
  publicFeedsMock: PublicFeedsMock;
  consultationPortalMock: ConsultationPortalMock;
  settings: SimulationSettings;
  outputFolder: string;
  /** The simulation control credential (the MOCK-TOKEN- one NFR-007 means) made at start (research R15). */
  controlCredential: string;
  /** Probe reports made in this environment, by id, for `GET /v1/probe-reports/{id}`. In memory only. */
  probeReports: Map<string, ProbeReport>;
  /** A client for the mock-control server of this environment. */
  mockControl: () => MockControlClient;
  /** The direct-call fault proxy, when this environment runs one. */
  proxyUrl?: string;
  proxyLog: () => ProxyLog;
  close: () => Promise<void>;
}

export interface EnvironmentOptions {
  outputFolder?: string;
  settings?: SimulationSettings;
  /** Port for mock control; 0 picks a free one. */
  mockControlPort?: number;
  /** Intake registry the mocks use; a test passes its own so registrations never leak between tests. */
  intakeRegistry?: EngineIntakeRegistry;
  localJobs?: JobTriggerRegistry;
  controlCredential?: string;
  /** Calls to one mock-control operation a minute (default 100). Only a test that replays a week at once raises it. */
  mockControlOperationLimit?: number;
  /** False runs no proxy. Otherwise the proxy starts on this port (0 picks a free one), with this wait for the slow fault. */
  proxy?: false | { port?: number; sleep?: (milliseconds: number) => Promise<void> };
  /**
   * F-013 (R-12): the run manager every mock of the started system shares, so one mock-control reset or fault reaches
   * them all. Without it the environment makes its own, as before.
   */
  manager?: MockRunManager;
  /** F-009 (FR-027): where the privileged access mock tells its support-group changes (the identity mock bridge). */
  onSupportGroupChange?: PrivilegedAccessMockOptions["onSupportGroupChange"];
}

const MAX_MOCK_RUNS = 1000;

export async function startSimulationEnvironment(options: EnvironmentOptions = {}): Promise<SimulationEnvironment> {
  const settings = options.settings ?? loadSimulationSettings();
  const intakeRegistry = options.intakeRegistry ?? sharedIntakeRegistry;
  const manager = options.manager ?? new MockRunManager(MAX_MOCK_RUNS, intakeRegistry);
  const testOnlyTarget = new TestOnlyTarget();
  testOnlyTarget.registerWith(intakeRegistry);
  // F-037 (CR-F037-06): the feeds mock and the portal mock are made on this manager, which registers how each builds a
  // run's state from its seed. What the engine plays into them finds that state through the same manager.
  const publicFeedsMock = createPublicFeedsMock({ manager });
  const consultationPortalMock = createConsultationPortalMock({ manager });
  registerFeedsEngineIntake(intakeRegistry, manager);
  registerPortalEngineIntake(intakeRegistry, manager);

  // The three F-008 backend mocks share this one server and its run manager, so one start brings them all up (SIM-MCK-14).
  const backendRouter = new BackendRouter();
  mountAuditLabelsMock(backendRouter, manager);
  mountSecurityMonitoringMock(backendRouter, manager);
  mountPrivilegedAccessMock(backendRouter, manager, { onSupportGroupChange: options.onSupportGroupChange });

  const server = createMockControlServer({ manager, intakeRegistry, operationLimit: options.mockControlOperationLimit, backendRouter });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(options.mockControlPort ?? 0, "127.0.0.1", resolve);
  });
  const port = (server.address() as AddressInfo).port;
  const controlCredential = options.controlCredential ?? `MOCK-TOKEN-${randomUUID()}`;
  const proxy = options.proxy === false
    ? undefined
    : await startProxy({ settings, controlCredential, port: options.proxy?.port ?? 0, sleep: options.proxy?.sleep });

  return {
    mockControlUrl: `http://127.0.0.1:${port}`,
    manager,
    backendRouter,
    testOnlyTarget,
    localJobs: options.localJobs ?? sharedJobTriggers,
    publicFeedsMock,
    consultationPortalMock,
    settings,
    outputFolder: options.outputFolder ?? settings.outputFolder,
    controlCredential,
    probeReports: new Map(),
    mockControl: () => new MockControlClient(`http://127.0.0.1:${port}`),
    proxyUrl: proxy?.url,
    proxyLog: () => {
      if (!proxy) throw new Error("This environment runs no proxy.");
      return proxy.log;
    },
    close: async () => {
      await proxy?.close();
      await new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); });
    },
  };
}
