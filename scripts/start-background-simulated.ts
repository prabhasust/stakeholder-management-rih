// `npm run start:background`: the background service in simulated mode on a developer workstation (FR-002, SIM-RT-04).
// It sets the simulation profile and hands the service the mock-token verifier from tests/stand-ins/.
// This script is the one place outside tests that imports a stand-in. It is not part of the service package,
// so a deployed service can never carry it (T-21). Start the mocks first with `npm run start:local`.
// F-013 (FR-001, R-02): `npm run start:local` now starts the service too, through `startSimulatedBackground`, with the
// flows-mock run credential as its CON-09 key. That start prints no bearer; this script still does, for trying the
// interface by hand.
import { readFileSync } from "node:fs";
import { createLocalStoreCredentialSource } from "../connectors/power-automate";
import type { TargetLimits } from "../connectors/shared/types";
import { createAccessDecisionSource } from "../services/background/src/adapters/access-decision-source";
import { SupportAlertOutbox } from "../services/background/src/adapters/support-alert-outbox";
import type { ActsAsLookup, Job } from "../services/background/src/domain/job";
import type { SupportAlert, SupportAlertSink } from "../services/background/src/domain/ports/support-alert-sink";
import { createCommitmentReminderReader, type CommitmentReminderReaderDependencies } from "../services/background/src/adapters/commitment-reminder-reader";
import { createCommitmentRemindersCheckJob } from "../services/background/src/jobs/commitment-reminders-check";
import { createNotificationSendJob, type NotificationSendDependencies } from "../services/background/src/jobs/notification-send";
import { createSaasSendJob } from "../services/background/src/jobs/saas-send";
import { createSaasReadbackJob } from "../services/background/src/jobs/saas-webhook-readback";
import { POLICY_WATCH_JOB_ID, policyWatchReadJob, policyWatchSchedule } from "../services/background/src/jobs/policy-watch-read";
import { startBackgroundService, type BackgroundService } from "../services/background/src/main";
import type { JobTriggerRegistry } from "../mocks/scenario-engine/target-map";
import { registerPolicyWatchTrigger, type HubJobs } from "./hub-job-triggers";
import type { LocalHubClock } from "./local-hub-clock";
import type { SimulatedPolicyWatch } from "./simulated-policy-watch";
import type { SimulatedPortalServices } from "./simulated-power-platform-services";
import type { SimulatedSaasServices } from "./simulated-saas-services";
import type { HubUserDirectory } from "../services/background/src/domain/ports/hub-user-directory";
import { seededGroupsOfRole, seededSettingsStore, seededUsersWithGroups } from "../tests/support/seeded-access-settings";
import { createAuditLogDouble, createCon13Double } from "../tests/stand-ins/con-13-and-audit-log-double";
import { createMockTokenCallerVerifier, type MockTokenCallerVerifier } from "../tests/stand-ins/mock-token-caller-verifier";
import { createTestElevation } from "../tests/stand-ins/test-elevation";
import { createTestHubUserList } from "../tests/stand-ins/test-hub-user-list";

/** The name of the local store value CON-09 reads its mock key from (SIM-MCK-04). */
const CON09_KEY_NAME = "CON09_MOCK_KEY";

export interface SimulatedBackgroundOptions {
  /** The settings source; the simulation profile and trigger rule are always set over it. */
  env?: Record<string, string | undefined>;
  /** Overrides JOB_CONTROL_PORT; 0 picks a free port. */
  port?: number;
  /** The flows-mock run credential CON-09 calls with. Without it, CON-09 reads CON09_MOCK_KEY from `env`. */
  con09Key?: string;
  /** The flows mock's address; without it, CON09_BASE_URL from `env`, then F-012's default. */
  flowsUrl?: string;
  /**
   * F-009 (T047): the verifier the backend's job-control relay mints its tokens with, so the relay's calls are
   * accepted here. Without it the service makes its own.
   */
  verifier?: MockTokenCallerVerifier;
  /** F-041: CON-23 and its stores, shared with the backend. Without them the SaaS jobs are not registered. */
  saas?: SimulatedSaasServices;
  /** F-039: CON-21 and the `portal-submission-read` job (no schedule). Without it the job is not registered. */
  portal?: SimulatedPortalServices;
  /** F-021 (CR-F021-06): what the commitment reminder check reads through. Without it the job is not registered. */
  reminders?: Omit<CommitmentReminderReaderDependencies, "settingsStore">;
  /** F-032 (CR-F032-08): what the `notification-send` job works with. Without it the job is not registered. */
  notifications?: Omit<NotificationSendDependencies, "log">;
  /** Test harness only (F-032 T101): the clock the reminder step uses. Without it, the real time. */
  reminderClock?: () => Date;
  /**
   * F-045 (FR-001, FR-016): what the policy watch read reads and writes through, and where its `tick` trigger is registered. Without it
   * the job is not registered. The job is registered only while the Catalogue lists "the policy watch read" (F-012's identity check).
   */
  policyWatch?: { services: SimulatedPolicyWatch; triggers: JobTriggerRegistry; clock: Pick<LocalHubClock, "moveTo"> };
  /** Test only: which Catalogue the identity check reads (the T094 negative case uses one without the watch read's listing). Default: the repository's. */
  actsAs?: ActsAsLookup;
}

/** Whether the policy watch read ended up registered; `not-registered` is the Catalogue refusing the job (named in the start output). */
export type PolicyWatchRegistration = "not-configured" | "registered" | "not-registered";

export interface SimulatedBackground {
  service: BackgroundService;
  /** The hub-user list the recipient guard asks (the seeded hub users). */
  hubUsers: HubUserDirectory;
  /** F-045: the job's registration, read from the runner and not from what was handed in. */
  policyWatch: PolicyWatchRegistration;
  /** F-045: waits for the runs a `tick` started; undefined when the job's trigger was not registered. */
  policyWatchRuns?: HubJobs;
  /** A mock bearer for one caller kind, accepted only by this process (for tests and for trying the interface by hand). */
  issueBearer: MockTokenCallerVerifier["issueToken"];
  /** The alerts the CON-13 stand-in has accepted, as it holds them now. */
  supportAlerts: readonly SupportAlert[];
}

/** F-041's jobs, every minute in simulation (contracts/saas-ports.md). */
function saasJobs(saas: SimulatedSaasServices | undefined, alerts: SupportAlertSink): Job[] {
  if (!saas) return [];
  const schedule = { anchor: new Date().toISOString(), everyMinutes: 1 };
  const { connector, retryLimit } = saas;
  const send = { gate: connector.gate, sender: connector, sources: saas.sources, requests: saas.requests, retryLimit, alerts };
  const readback = { sender: connector, inbox: saas.inbox, outcomes: saas.outcomes, retryLimit, now: () => new Date() };
  return [createSaasSendJob(send, schedule), createSaasReadbackJob(readback, schedule)];
}

/**
 * F-021's job, once a day (CR-F021-06). Access is decided from the seeded access settings, as the job actions are. Without
 * a reader the job is left out, so a start with no records mock has no reminder check.
 */
function reminderJobs(reminders: SimulatedBackgroundOptions["reminders"], alerts: SupportAlertSink): Job[] {
  if (!reminders) return [];
  const sources = createCommitmentReminderReader({ ...reminders, settingsStore: seededSettingsStore() });
  // F-032: the first run is a day after the start, not at the start. At start-up the system is busy (the first run took about 2.5
  // seconds), so a person who started the check by hand soon after, through job control, met that run still going and got
  // `skipped-overlap` with no counts. The notification-send job raises due reminders itself every minute (notification-reminders.ts),
  // so nothing waits for a start-up run of this check; it still runs when job control starts it.
  const oncePerDay = { anchor: new Date(Date.now() + 24 * 60 * 60_000).toISOString(), everyMinutes: 24 * 60 };
  return [createCommitmentRemindersCheckJob({ sources, alerts, now: () => new Date() }, oncePerDay)];
}

/** F-032's job, every minute (plan: the job runs every 60 s). Without its dependencies the job is left out. */
function notificationJobs(notifications: SimulatedBackgroundOptions["notifications"], reminders: SimulatedBackgroundOptions["reminders"], clock: () => Date): Job[] {
  if (!notifications) return [];
  // The first run is a minute after the start, not at the start. The records mock keeps only the latest 100 requests across all
  // mock runs, so a run at start-up (reading, claiming, sending) crowded out the first requests of tests that read that log.
  const everyMinute = { anchor: new Date(Date.now() + 60_000).toISOString(), everyMinutes: 1 };
  // The job raises the due commitment reminders itself when the listed reminder read is available (F-032 T101, DEC-F032-10).
  const reminderRaising = reminders
    ? { sources: createCommitmentReminderReader({ ...reminders, settingsStore: seededSettingsStore() }), now: clock }
    : undefined;
  return [createNotificationSendJob({ ...notifications, ...(reminderRaising === undefined ? {} : { reminderRaising }) }, everyMinute)];
}

/**
 * F-045's job, on the schedule the settings give (every `readIntervalDays` days, once a day with the settings not set). The settings are
 * read once here, so a changed interval takes effect at the next start (ASSUMPTION: F-012's scheduler has no way to move a registered
 * job's schedule).
 */
async function policyWatchJobs(policyWatch: SimulatedBackgroundOptions["policyWatch"], alerts: SupportAlertSink): Promise<Job[]> {
  if (!policyWatch) return [];
  const schedule = policyWatchSchedule(await policyWatch.services.settings(), new Date().toISOString());
  return [policyWatchReadJob({ ...policyWatch.services, alerts, schedule })];
}

/** Starts the background service in simulated mode and prints nothing. */
export async function startSimulatedBackground(options: SimulatedBackgroundOptions = {}): Promise<SimulatedBackground> {
  const env = options.env ?? process.env;
  const verifier = options.verifier ?? createMockTokenCallerVerifier();
  const limits = JSON.parse(readFileSync("tests/fixtures/con-09-test-limits.json", "utf8")) as TargetLimits;
  // The key is read through the same local-store path a real credential takes (SIM-MCK-04); here the store is this map.
  const keyStore: Record<string, string | undefined> = { [CON09_KEY_NAME]: options.con09Key ?? env[CON09_KEY_NAME] };

  const alertDelivery = createCon13Double({ systemAcceptsGeneral: true });
  // One outbox for the runner's alerts and the one a SaaS job raises itself.
  const alerts = new SupportAlertOutbox(alertDelivery);

  // The recipient guard knows the seeded hub users, so a notification to one of them is not refused as a stranger (F-032 FR-045).
  const hubUsers = createTestHubUserList(seededUsersWithGroups().map((user) => user.hubUserId));

  const service = await startBackgroundService({
    verifier,
    auditLog: createAuditLogDouble(),
    alertDelivery,
    hubUsers,
    elevation: createTestElevation(),
    // F-006 (FR-025): job actions are decided from the token's groups and the seeded access settings.
    access: createAccessDecisionSource({ settingsStore: seededSettingsStore() }),
    // The simulation profile is set here, so a developer cannot start this script as a client environment.
    env: {
      ...env, ENVIRONMENT_PROFILE: "simulation", JOB_TRIGGER_RULE: env.JOB_TRIGGER_RULE ?? "simulation",
      CON09_BASE_URL: options.flowsUrl ?? env.CON09_BASE_URL,
    },
    port: options.port,
    actsAs: options.actsAs,
    jobs: [...saasJobs(options.saas, alerts), ...(options.portal ? [options.portal.job] : []), ...reminderJobs(options.reminders, alerts), ...notificationJobs(options.notifications, options.reminders, options.reminderClock ?? (() => new Date())), ...await policyWatchJobs(options.policyWatch, alerts)],
    stores: { alerts },
    jobCircuits: {
      ...(options.saas ? { "CON-23": options.saas.connector.circuitState } : {}),
      ...(options.portal ? { "CON-21": options.portal.connector.circuitState } : {}),
    },
    con09: { limits, credentialSource: createLocalStoreCredentialSource(CON09_KEY_NAME, (name) => keyStore[name]) },
  });
  // The job is given its `tick` trigger only if the runner accepted it. One the Catalogue does not list is refused by F-012's identity check.
  const watchJob = service.runner.getJob(POLICY_WATCH_JOB_ID);
  const policyWatch: PolicyWatchRegistration = options.policyWatch === undefined ? "not-configured" : watchJob === undefined ? "not-registered" : "registered";
  const policyWatchRuns = options.policyWatch && watchJob
    ? registerPolicyWatchTrigger(options.policyWatch.triggers, { clock: options.policyWatch.clock, runner: service.runner, job: watchJob })
    : undefined;
  return {
    service,
    hubUsers,
    policyWatch, policyWatchRuns,
    issueBearer: (callerKind, userId, groups) => verifier.issueToken(callerKind, userId, groups),
    supportAlerts: alertDelivery.received,
  };
}

/**
 * Starts the background service and prints its address and two mock bearers for trying it by hand.
 * `verifier`: F-009 (T047) passes the one the backend's job-control relay mints its tokens with, when `start:local`
 * runs this service in its own process. Alone, the script makes its own.
 */
export async function startBackgroundSimulated(
  env: Record<string, string | undefined> = process.env,
  verifier: MockTokenCallerVerifier = createMockTokenCallerVerifier(),
): Promise<BackgroundService> {
  const { service, issueBearer } = await startSimulatedBackground({ env, verifier });
  // Mock bearers for trying the interface by hand. They only work against this process.
  process.stderr.write(`start-background: url=http://127.0.0.1:${service.port} result=ready\n`);
  process.stderr.write(`start-background: scenario-engine bearer=${issueBearer("scenario-engine")}\n`);
  process.stderr.write(`start-background: hub-administrator bearer=${issueBearer("hub-administrator", "user-admin-1", seededGroupsOfRole("hub_administrator"))}\n`);
  return service;
}

if (process.argv[1]?.endsWith("start-background-simulated.ts")) {
  startBackgroundSimulated().catch((error: unknown) => {
    process.stderr.write(`start-background: result=failure reason=${(error as Error).message}\n`);
    process.exit(1);
  });
}
