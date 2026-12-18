// F-045 (T036 to T040, T045): the policy watch read job under the real job runner, reading the real feeds mock through CON-15 and writing
// the real records mock through the watch port. Test-only. The clock is the harness clock: setting it moves the feeds run and the job together.
import type { PublicFeedsPort } from "../../connectors/public-sources/port";
import type { PolicyWatchStorePort } from "../../connectors/record-store/policy-watch-store";
import { createCatalogueActsAs } from "../../services/background/src/adapters/catalogue-acts-as";
import { InMemoryRunHistoryStore } from "../../services/background/src/adapters/in-memory-run-history-store";
import { InMemoryWorkItemStore } from "../../services/background/src/adapters/in-memory-work-item-store";
import type { Job, RunTriggerDetails } from "../../services/background/src/domain/job";
import { JobRunner } from "../../services/background/src/domain/job-runner";
import type { RunHistoryEntry } from "../../services/background/src/domain/run-history";
import type { SupportAlert, SupportAlertSink } from "../../services/background/src/domain/ports/support-alert-sink";
import type { LogValue, SafeLogger } from "../../services/background/src/domain/safe-log";
import { policyWatchReadJob, policyWatchSchedule } from "../../services/background/src/jobs/policy-watch-read";
import type { PolicyWatchSettings } from "../../services/background/src/jobs/policy-watch-settings";
import { createTestClock, type TestClock } from "../support/background-harness";
import { connectFeeds, FEEDS_SOURCE_ID } from "./public-sources-connectors";
import { startPolicyWatchHarness, type PolicyWatchHarness, type PolicyWatchHarnessOptions } from "./policy-watch-harness";

/** The setting values the default job reads: the defaults of the five definitions, Network and general, one approved source. */
export const READY_SETTINGS: Extract<PolicyWatchSettings, { status: "ready" }> = {
  status: "ready", readIntervalDays: 1, approvedSources: [FEEDS_SOURCE_ID], itemScope: "network", itemSensitivity: "general",
  itemResponsiblePerson: "0e5a1000-0000-5000-8000-3857451c9da2",
};

export interface RecordingAlerts extends SupportAlertSink { raised: SupportAlert[] }

function recordingAlerts(): RecordingAlerts {
  const raised: SupportAlert[] = [];
  return {
    raised,
    async raise(alert) { if (!raised.some((known) => known.alertId === alert.alertId)) raised.push(alert); },
    async flush() { /* nothing is sent in a test */ },
    pendingCount: () => 0,
    readiness: () => "ok",
  };
}

export interface JobBench {
  harness: PolicyWatchHarness;
  runner: JobRunner;
  history: InMemoryRunHistoryStore;
  alerts: RecordingAlerts;
  clock: TestClock;
  job: Job;
  feeds: PublicFeedsPort;
  store: PolicyWatchStorePort;
  /** Every operational log line the job wrote, oldest first. */
  logged: LogLine[];
  /** What the settings reader answers now; a test changes it. */
  settings: { current: PolicyWatchSettings };
  /** Moves the harness clock, and so the job's and the feeds run's, forward. */
  advance(milliseconds: number): void;
  /** Starts the job as a person's "run now" would and waits for it to end. */
  runOnce(): Promise<RunHistoryEntry>;
  close(): Promise<void>;
}

/** One operational log line of the job, as the job wrote it. */
export type LogLine = { event: string; fields: Record<string, LogValue> };

export interface BenchOptions {
  settings?: PolicyWatchSettings;
  /** Wraps the store, so a test can make one call fail. */
  wrapStore?: (store: PolicyWatchStorePort) => PolicyWatchStorePort;
  wrapFeeds?: (feeds: PublicFeedsPort) => PublicFeedsPort;
  /** The port for one run, from what its trigger carried (a tick brings the engine run's grants); default: the started system's own. */
  feedsFor?: (trigger?: RunTriggerDetails) => PublicFeedsPort;
  /** Wraps the records gateway the doors use (T055: plant a rival decision, or fail one store call). The job's own store is not wrapped by it. */
  wrapGateway?: PolicyWatchHarnessOptions["wrapGateway"];
  /** Receipt reads (T069 onward): portal runs made by engine runs, and a wrapper for each CON-16 port. */
  engineRunsAtPortal?: PolicyWatchHarnessOptions["engineRunsAtPortal"];
  wrapPortal?: PolicyWatchHarnessOptions["wrapPortal"];
}

export async function startJobBench(options: BenchOptions = {}): Promise<JobBench> {
  const harness = await startPolicyWatchHarness({ wrapGateway: options.wrapGateway, engineRunsAtPortal: options.engineRunsAtPortal, wrapPortal: options.wrapPortal });
  const clock = createTestClock(harness.now().toISOString());
  const connector = connectFeeds(harness.sources, harness.feedsRun, { now: () => harness.now() });
  const feeds = options.wrapFeeds ? options.wrapFeeds(connector.port) : connector.port;
  const store = options.wrapStore ? options.wrapStore(harness.records.connector) : harness.records.connector;
  const settings = { current: options.settings ?? READY_SETTINGS };
  const alerts = recordingAlerts();
  const logged: LogLine[] = [];
  const log: SafeLogger = { info: (event, fields = {}) => { logged.push({ event, fields }); } };
  const history = new InMemoryRunHistoryStore();
  const runner = new JobRunner({
    history, items: new InMemoryWorkItemStore(), alerts, clock, actsAs: createCatalogueActsAs(), connectorCircuits: {},
  });
  const job = policyWatchReadJob({
    feeds: options.feedsFor ?? (() => feeds), watchStore: store, watchContext: () => harness.policyWatchContext(), settings: async () => settings.current, alerts, log,
    clock: () => harness.now(), schedule: policyWatchSchedule(settings.current, harness.now().toISOString()),
  });
  if (!(await runner.register(job))) throw new Error("The policy watch read job was not accepted by the catalogue check.");
  return {
    harness, runner, history, alerts, clock, job, feeds, store, settings, logged,
    advance(milliseconds) {
      harness.setNow(new Date(harness.now().getTime() + milliseconds));
      clock.set(harness.now().toISOString());
    },
    async runOnce() {
      clock.set(harness.now().toISOString());
      const started = await runner.start(job, { startedBy: "manual" });
      return started.done;
    },
    close: () => harness.close(),
  };
}
