// The composition root of the background service (FR-001, FR-002, D-Q2, D-Q7, DEC-F012-06).
// It wires the ports to their adapters and starts the job-control interface and the scheduler.
//
// The caller verifier is a REQUIRED argument with no default. A client environment, or no environment profile
// at all, refuses to start with a mock-token verifier or with the `simulation` trigger rule, and nothing listens (T-21).
import type { AddressInfo } from "node:net";
import { createPowerAutomateConnector, type CredentialSource } from "../../../connectors/power-automate";
import type { ConnectorEnvironment, TargetLimits } from "../../../connectors/shared/types";
import { createRouter } from "./api/routes";
import { createApiServer } from "./api/server";
import { createCatalogueActsAs, createCatalogueResidency } from "./adapters/catalogue-acts-as";
import { InMemoryNotificationSink } from "./adapters/in-memory-notification-sink";
import { InMemoryRunHistoryStore } from "./adapters/in-memory-run-history-store";
import { InMemoryWorkItemStore } from "./adapters/in-memory-work-item-store";
import { SupportAlertOutbox } from "./adapters/support-alert-outbox";
import { systemClock } from "./adapters/system-clock";
import { HeldAsideActions } from "./domain/held-aside";
import type { ActsAsLookup, Job, JobRunContext } from "./domain/job";
import { JobRunner } from "./domain/job-runner";
import type { AccessDecisionSource } from "./domain/ports/access-decision-source";
import type { AuditLog } from "./domain/ports/audit-log";
import type { CallerVerifier } from "./domain/ports/caller-verifier";
import type { Clock } from "./domain/ports/clock";
import type { ElevationCheck } from "./domain/ports/elevation-check";
import type { FlowRunner } from "./domain/ports/flow-runner";
import type { HubUserDirectory } from "./domain/ports/hub-user-directory";
import type { NotificationSink } from "./domain/ports/notification-sink";
import { silentLogger, type SafeLogger } from "./domain/safe-log";
import type { RunHistoryStore } from "./domain/ports/run-history-store";
import type { AlertDelivery, SupportAlertSink } from "./domain/ports/support-alert-sink";
import type { WorkItemStore } from "./domain/ports/work-item-store";
import { RecipientGuard } from "./domain/recipient-guard";
import { Scheduler } from "./domain/scheduler";
import { TriggerPolicy } from "./domain/trigger-policy";
import { createSyntheticTestJob, type SyntheticItemSpec } from "./jobs/synthetic-test-job";
import { loadSettings, type Settings } from "./settings";

export type { SyntheticItemSpec } from "./jobs/synthetic-test-job";

const DEFAULT_SCHEDULER_INTERVAL_MILLISECONDS = 15_000;

export interface BackgroundServiceOptions {
  /** Required. There is no default: a default would be an unsafe one (T-21). */
  verifier: CallerVerifier;
  auditLog: AuditLog;
  alertDelivery: AlertDelivery;
  hubUsers: HubUserDirectory;
  elevation: ElevationCheck;
  /**
   * F-006's decision for a person's job action (FR-025; adapters/access-decision-source.ts). Without it every person
   * is refused manual trigger, send-back and discard (fail closed); the caller kind alone never allows them.
   */
  access?: AccessDecisionSource;
  /** The settings source. Defaults to the process environment. */
  env?: Record<string, string | undefined>;
  /** Overrides JOB_CONTROL_PORT. Zero picks a free port. */
  port?: number;
  clock?: Clock;
  /** A flow runner to use as it is. Otherwise CON-09 is built from `con09` and the settings. */
  flowRunner?: FlowRunner;
  con09?: { limits: TargetLimits; credentialSource: CredentialSource; environmentName?: string };
  notifications?: NotificationSink;
  /** Where log lines go. Defaults to none; every line is identifiers and categories only (safe-log.ts). */
  logger?: SafeLogger;
  actsAs?: ActsAsLookup;
  /** Jobs besides the synthetic test job. */
  jobs?: Job[];
  /** The circuit state of each connector those jobs call, so their items wait while it is open. */
  jobCircuits?: Record<string, () => "closed" | "open">;
  syntheticItems?: (context: JobRunContext) => SyntheticItemSpec[];
  /** Stores that outlive the service object, as the durable ones will (DEC-F012-02). */
  stores?: { runHistory?: RunHistoryStore; workItems?: WorkItemStore; alerts?: SupportAlertSink };
  /** Milliseconds between scheduler checks, or false for none (tests call `scheduler.tick()`). */
  schedulerIntervalMilliseconds?: number | false;
}

export interface BackgroundService {
  port: number;
  scheduler: Scheduler;
  runner: JobRunner;
  history: RunHistoryStore;
  items: WorkItemStore;
  alerts: SupportAlertSink;
  /** Resolves when no run is in progress. */
  idle(): Promise<void>;
  /** Waits for the runs in progress, then stops listening. */
  stop(): Promise<void>;
  /**
   * Stops listening and the timer at once and leaves any run as it is, as when the process is killed.
   * Tests use it to show start-up recovery (TS-13).
   */
  halt(): Promise<void>;
}

/** Refuses an unsafe combination, naming it. Nothing has been started when this throws. */
function refuseUnsafeStart(settings: Settings, verifier: CallerVerifier): void {
  if (!settings.isClientEnvironment) return;
  const where = settings.environmentProfile === undefined ? "no environment profile (treated as a client environment)" : "a client environment";
  if (verifier.kind === "mock-token") {
    throw new Error(`Refusing to start: the mock-token verifier cannot run with ${where}. Pass a real caller verifier.`);
  }
  if (settings.requestedTriggerRule === "simulation") {
    throw new Error(`Refusing to start: JOB_TRIGGER_RULE simulation is not allowed with ${where}.`);
  }
}

function connectorEnvironmentOf(settings: Settings): ConnectorEnvironment {
  if (settings.environmentProfile === "simulation") return "simulation";
  if (settings.environmentProfile === "ust-pilot") return "sandbox";
  return "client";
}

export async function startBackgroundService(options: BackgroundServiceOptions): Promise<BackgroundService> {
  if (!options?.verifier) throw new Error("A caller verifier is required: pass one to startBackgroundService (there is no default).");
  const env = options.env ?? process.env;
  const settings = loadSettings(env);
  refuseUnsafeStart(settings, options.verifier);

  const clock = options.clock ?? systemClock;
  const history = options.stores?.runHistory ?? new InMemoryRunHistoryStore();
  const items = options.stores?.workItems ?? new InMemoryWorkItemStore();
  const alerts = options.stores?.alerts ?? new SupportAlertOutbox(options.alertDelivery);
  const flowRunner = options.flowRunner ?? buildCon09(settings, env, options);

  const runner = new JobRunner({
    history,
    items,
    alerts,
    clock,
    actsAs: options.actsAs ?? createCatalogueActsAs(),
    processingLocation: createCatalogueResidency(),
    logger: options.logger ?? silentLogger,
    connectorCircuits: { ...options.jobCircuits, ...(flowRunner ? { "CON-09": () => flowRunner.circuitState() } : {}) },
  });
  if (flowRunner) {
    await runner.register(createSyntheticTestJob({
      schedule: settings.syntheticTestJobSchedule,
      flowRunner,
      notifications: options.notifications ?? new InMemoryNotificationSink(),
      recipientGuard: new RecipientGuard(options.hubUsers),
      itemSource: options.syntheticItems,
    }));
  }
  for (const job of options.jobs ?? []) await runner.register(job);

  const policy = new TriggerPolicy({ rule: settings.triggerRule, audit: options.auditLog, access: options.access });
  const actions = new HeldAsideActions({ items, history, policy, elevation: options.elevation, runner, clock });
  const router = createRouter({ verifier: options.verifier, policy, runner, actions, history, items, alerts, audit: options.auditLog, clock });
  const server = createApiServer(router, { rateLimitPerMinute: settings.rateLimitPerMinute, clock });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(options.port ?? settings.controlPort, "127.0.0.1", resolve);
  });

  const scheduler = new Scheduler({ runner, history, clock });
  await scheduler.onStartup();
  const interval = options.schedulerIntervalMilliseconds ?? DEFAULT_SCHEDULER_INTERVAL_MILLISECONDS;
  if (interval !== false) scheduler.startTimer(interval);

  return {
    port: (server.address() as AddressInfo).port,
    scheduler,
    runner,
    history,
    items,
    alerts,
    idle: () => runner.idle(),
    async stop() {
      scheduler.stopTimer();
      await runner.idle();
      await closeServer();
    },
    async halt() {
      scheduler.stopTimer();
      await closeServer();
    },
  };

  async function closeServer(): Promise<void> {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

/** Builds CON-09 from the settings, or nothing when the caller gave no limits (none is invented, DEC-F012-01). */
function buildCon09(settings: Settings, env: Record<string, string | undefined>, options: BackgroundServiceOptions): FlowRunner | undefined {
  if (!options.con09) return undefined;
  return createPowerAutomateConnector({
    mode: settings.connectorModes["CON-09"],
    environment: connectorEnvironmentOf(settings),
    baseUrl: settings.con09BaseUrl ?? "http://127.0.0.1:3007",
    environmentName: options.con09.environmentName ?? env.CON09_ENVIRONMENT_NAME ?? "Default-synthetic",
    limits: options.con09.limits,
    credentialSource: options.con09.credentialSource,
  });
}
