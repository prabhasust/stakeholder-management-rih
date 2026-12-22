// Runs one job: claims its items, calls the job for each, and writes the run history (FR-001 to FR-006).
//
// What happens to an item (data-model.md "Work item"):
//   done        the job finished it; the result is recorded once.
//   waiting     a connector's circuit is open; the item goes back to pending and nothing is dropped.
//   held aside  the job failed it after its retries, or it is malformed; one support alert is raised.
// A run that ends with some items left is `partial`; with none done it is `failed`.
import { randomUUID } from "node:crypto";
import { holdAside } from "./held-aside";
import {
  findIdentityProblems, type ActsAsLookup, type FailureCategory, type ItemOutcome, type Job, type JobRunContext, type RunGrant, type StartedBy, type WorkItem,
} from "./job";
import type { Clock } from "./ports/clock";
import type { RunHistoryStore } from "./ports/run-history-store";
import type { SupportAlertSink } from "./ports/support-alert-sink";
import type { WorkItemStore } from "./ports/work-item-store";
import { createRunHistoryEntry, type RunHistoryEntry } from "./run-history";
import { silentLogger, type SafeLogger } from "./safe-log";

export interface JobRunnerDeps {
  history: RunHistoryStore;
  items: WorkItemStore;
  alerts: SupportAlertSink;
  clock: Clock;
  /** What the catalogue says each connector acts as (FR-003). */
  actsAs: ActsAsLookup;
  /** The circuit state of each connector a job may call, so readiness can show it and items can wait. */
  connectorCircuits: Record<string, () => "closed" | "open">;
  /** Where each connector's target processes data, from the catalogue. A target recorded outside Australia is refused (FR-008). */
  processingLocation?: (connectorId: string) => string | undefined;
  /** Identifiers and categories only (safe-log.ts). Defaults to none. */
  logger?: SafeLogger;
}

export interface RunTrigger {
  startedBy: StartedBy;
  late?: boolean;
  firstMissedTime?: string;
  missedCount?: number;
  triggeringEventTime?: string;
  /** From a simulated `tick` (F-045 CR-F045-08): the step's time and the engine run's grants, handed to the job in its run context. */
  simulatedTime?: string;
  grants?: readonly RunGrant[];
  /** Fixed by the caller when an audit record must name the run before it starts. */
  runId?: string;
  auditRecordRef?: string;
}

export interface StartedRun {
  entry: RunHistoryEntry;
  /** Resolves with the final entry when the run ends. */
  done: Promise<RunHistoryEntry>;
  /** True when a run of the job was already active: nothing ran and the entry is `skipped-overlap` (FR-006). */
  overlapped: boolean;
}

const ITEM_REF = /^[A-Za-z0-9:-]{1,128}$/;
const SENSITIVITIES = ["general", "sensitive", "restricted"];

// The most significant failure of a run is the first of these that happened.
const FAILURE_PRECEDENCE: readonly FailureCategory[] = [
  "forbidden", "unauthorised", "outcome_unknown", "bad_data", "throttled", "timeout", "unavailable", "not_found", "conflict", "duplicate",
];

/** Why an item cannot be handled at all, or nothing when it is well formed. Malformed items are held aside, not retried. */
function malformation(item: WorkItem): string | undefined {
  if (!ITEM_REF.test(item.itemRef) || !item.itemRef.startsWith(`${item.jobId}:`)) return "itemRef";
  if (typeof item.scope !== "string" || item.scope.length === 0 || item.scope.length > 128) return "scope";
  if (!SENSITIVITIES.includes(item.sensitivity)) return "sensitivity";
  return undefined;
}

/** What one run counts as it goes; `finishRun` turns it into the run history entry. */
interface RunTally {
  handled: number;
  done: number;
  heldAside: number;
  rejected: number;
  waiting: number;
  retries: number;
  refusedRecipients: number;
  failures: Set<FailureCategory>;
  omittedFieldNames: Set<string>;
}

const newTally = (): RunTally => ({
  handled: 0, done: 0, heldAside: 0, rejected: 0, waiting: 0, retries: 0, refusedRecipients: 0, failures: new Set(), omittedFieldNames: new Set(),
});

// A catalogue entry still marked "<confirm …>" has no location to refuse yet; one that names a place outside Australia does.
// F-045 (T094): "n/a (public data is read; nothing is sent)", as SYS-013 and SYS-023 say, names no place either: nothing leaves the hub for it, so there is no
// target outside Australia to refuse. Without this the watch read could never be registered against the repository's own Catalogue.
function isRecordedOutsideAustralia(location: string | undefined): boolean {
  return location !== undefined && !location.startsWith("<") && !/^n\/a\b/i.test(location) && !/^Australia/i.test(location);
}

export class JobRunner {
  private readonly jobs = new Map<string, Job>();
  private readonly enabled = new Set<string>();
  private readonly activeRuns = new Map<string, string>();
  private readonly inFlight = new Set<Promise<unknown>>();
  private readonly logger: SafeLogger;

  public constructor(private readonly deps: JobRunnerDeps) {
    this.logger = deps.logger ?? silentLogger;
  }

  /**
   * Checks the job's connectors against the catalogue and enables it. A job that would use an identity its
   * connector does not allow, or a target recorded outside Australia, is refused, and the refusal is written
   * to the run history (FR-003, FR-008, US1 scenario 6).
   */
  public async register(job: Job): Promise<boolean> {
    this.jobs.set(job.jobId, job);
    const problems = [
      ...findIdentityProblems(job, this.deps.actsAs),
      ...job.connectors.filter((connectorId) => isRecordedOutsideAustralia(this.deps.processingLocation?.(connectorId))),
    ];
    if (problems.length > 0) {
      const now = this.deps.clock.now().toISOString();
      await this.deps.history.add(createRunHistoryEntry({
        runId: randomUUID(),
        jobId: job.jobId,
        startedBy: "schedule",
        startTime: now,
        endTime: now,
        outcome: "failed",
        failureCategory: "forbidden",
        requestIdentifier: randomUUID(),
      }));
      return false;
    }
    this.enabled.add(job.jobId);
    return true;
  }

  public isEnabled(jobId: string): boolean {
    return this.enabled.has(jobId);
  }

  public getJob(jobId: string): Job | undefined {
    return this.enabled.has(jobId) ? this.jobs.get(jobId) : undefined;
  }

  public listJobs(): Job[] {
    return [...this.jobs.values()].filter((job) => this.enabled.has(job.jobId));
  }

  /** The circuit state of each connector any enabled job uses. */
  public circuitStates(): Record<string, "closed" | "open"> {
    return Object.fromEntries(Object.entries(this.deps.connectorCircuits).map(([connectorId, state]) => [connectorId, state()]));
  }

  /** The run of this job that is still going, if any. */
  public async findActiveRun(jobId: string): Promise<RunHistoryEntry | undefined> {
    const runId = this.activeRuns.get(jobId);
    return runId ? this.deps.history.get(runId) : this.deps.history.findActive(jobId);
  }

  /**
   * Writes the run history entry, starts the run in the background and returns at once.
   * Only one run of a job is active at a time: a start during a run writes a `skipped-overlap` entry and runs nothing.
   */
  public async start(job: Job, trigger: RunTrigger): Promise<StartedRun> {
    const runId = trigger.runId ?? randomUUID();
    const common = {
      jobId: job.jobId,
      startedBy: trigger.startedBy,
      startTime: this.deps.clock.now().toISOString(),
      requestIdentifier: randomUUID(),
      auditRecordRef: trigger.auditRecordRef,
    };

    // Reserve the job before any await, so two starts at the same moment cannot both begin.
    const alreadyActive = this.activeRuns.get(job.jobId);
    if (alreadyActive === undefined) this.activeRuns.set(job.jobId, runId);
    const stored = alreadyActive === undefined ? await this.deps.history.findActive(job.jobId) : undefined;
    const activeRunRef = alreadyActive ?? stored?.runId;
    if (activeRunRef !== undefined) {
      if (alreadyActive === undefined) this.activeRuns.delete(job.jobId);
      const skipped = createRunHistoryEntry({ ...common, runId, outcome: "skipped-overlap", endTime: common.startTime, activeRunRef });
      await this.deps.history.add(skipped);
      return { entry: skipped, done: Promise.resolve(skipped), overlapped: true };
    }

    const entry = createRunHistoryEntry({
      ...common,
      runId,
      late: trigger.late ?? false,
      firstMissedTime: trigger.firstMissedTime,
      missedCount: trigger.missedCount,
      triggeringEventTime: trigger.triggeringEventTime,
    });
    await this.deps.history.add(entry);
    this.logger.info("run.started", { runId, jobId: job.jobId, startedBy: trigger.startedBy, requestIdentifier: entry.requestIdentifier });

    const done = this.execute(job, entry, trigger)
      .catch((error: unknown) => this.endFailed(entry, error))
      .finally(() => {
        this.activeRuns.delete(job.jobId);
        this.inFlight.delete(done);
      });
    this.inFlight.add(done);
    return { entry, done, overlapped: false };
  }

  /** Resolves when no run is in progress. Tests use it to wait for a run they started. */
  public async idle(): Promise<void> {
    while (this.inFlight.size > 0) await Promise.allSettled([...this.inFlight]);
  }

  /**
   * Start-up recovery (FR-006, NFR-AVL-12): a run still marked `running` was cut off, so it is `interrupted`;
   * its in-progress items go back to pending with their content unchanged; one `recovery` run finishes them.
   */
  public async recover(): Promise<void> {
    const cutOff = await this.deps.history.listRunning();
    for (const job of this.listJobs()) {
      const interrupted = cutOff.filter((entry) => entry.jobId === job.jobId);
      const stuck = (await this.deps.items.listForJob(job.jobId)).filter((item) => item.state === "in-progress");
      if (interrupted.length === 0 && stuck.length === 0) continue;

      const now = this.deps.clock.now().toISOString();
      for (const entry of interrupted) await this.deps.history.update(entry.runId, { outcome: "interrupted", endTime: now });
      for (const item of stuck) await this.deps.items.put({ ...item, state: "pending" });
      const stillPending = (await this.deps.items.listForJob(job.jobId)).some((item) => item.state === "pending");
      if (stillPending) await this.start(job, { startedBy: "recovery" });
    }
  }

  // A job that throws must not leave its run marked `running` for ever, or the next start would find it active.
  private async endFailed(entry: RunHistoryEntry, error: unknown): Promise<RunHistoryEntry> {
    void error; // The message may hold content, so it is not recorded (BE-20).
    const failed = await this.deps.history.update(entry.runId, { endTime: this.deps.clock.now().toISOString(), outcome: "failed" });
    return failed as RunHistoryEntry;
  }

  private async execute(job: Job, entry: RunHistoryEntry, trigger: RunTrigger): Promise<RunHistoryEntry> {
    const context: JobRunContext = {
      requestIdentifier: entry.requestIdentifier, runId: entry.runId, triggeringEventTime: trigger.triggeringEventTime,
    };
    if (trigger.simulatedTime !== undefined || trigger.grants !== undefined) context.trigger = { simulatedTime: trigger.simulatedTime, grants: trigger.grants };
    const tally = newTally();

    await this.takeNewItems(job, context);
    for (const item of (await this.deps.items.listForJob(job.jobId)).filter((stored) => stored.state === "pending")) {
      tally.handled += 1;
      await this.settleItem(job, item, entry.runId, context, tally);
    }
    return this.finishRun(entry, trigger, tally);
  }

  /** Keeps each item the job offers that the store has not seen. An item seen before keeps its state (idempotency by itemRef). */
  private async takeNewItems(job: Job, context: JobRunContext): Promise<void> {
    for (const item of await job.collectItems(context)) {
      if (!(await this.deps.items.get(item.itemRef))) await this.deps.items.put({ ...item, state: "pending", attempts: 0 });
    }
  }

  /** One item, one outcome: held aside as malformed, left waiting behind an open circuit, done, waiting again or held aside. */
  private async settleItem(job: Job, item: WorkItem, runId: string, context: JobRunContext, tally: RunTally): Promise<void> {
    if (malformation(item)) {
      await holdAside(this.deps, item, runId, "bad_data", job.alertNamesItem);
      tally.heldAside += 1;
      tally.rejected += 1;
      tally.failures.add("bad_data");
      return;
    }
    if (this.circuitOpenFor(job)) {
      tally.waiting += 1;
      tally.failures.add("unavailable");
      return;
    }

    await this.deps.items.put({ ...item, state: "in-progress" });
    const outcome = await this.deliver(job, item, context);
    tally.retries += outcome.retries;
    tally.refusedRecipients += outcome.refusedRecipientCount;
    outcome.omittedFieldNames.forEach((name) => tally.omittedFieldNames.add(name));

    if (outcome.status === "done") {
      tally.done += 1;
      await this.deps.items.put({ ...item, state: "done", attempts: item.attempts + 1, result: outcome.result });
    } else if (outcome.status === "waiting") {
      tally.waiting += 1;
      tally.failures.add("unavailable");
      await this.deps.items.put({ ...item, state: "pending", attempts: item.attempts + 1 });
    } else {
      tally.heldAside += 1;
      tally.failures.add(outcome.category);
      if (outcome.category === "bad_data") tally.rejected += 1;
      await holdAside(this.deps, item, runId, outcome.category, job.alertNamesItem);
    }
  }

  /** Writes the end of the run to the run history: counts, categories and the end time, nothing about a person. */
  private async finishRun(entry: RunHistoryEntry, trigger: RunTrigger, tally: RunTally): Promise<RunHistoryEntry> {
    const now = this.deps.clock.now().toISOString();
    const failureCategory = FAILURE_PRECEDENCE.find((category) => tally.failures.has(category));
    const finished = await this.deps.history.update(entry.runId, {
      endTime: now,
      outcome: tally.done === tally.handled ? "succeeded" : tally.done > 0 ? "partial" : "failed",
      itemsHandled: tally.handled,
      itemsDone: tally.done,
      itemsHeldAside: tally.heldAside,
      itemsRejected: tally.rejected,
      itemsWaiting: tally.waiting,
      retries: tally.retries,
      omittedFieldNames: [...tally.omittedFieldNames],
      refusedRecipientCount: tally.refusedRecipients,
      ...(tally.refusedRecipients > 0 ? { recipientRefusalReason: "not-a-hub-user" as const } : {}),
      ...(failureCategory === undefined ? {} : { failureCategory }),
      ...(trigger.triggeringEventTime === undefined ? {} : { resultReadyTime: now }),
    });
    const ended = finished as RunHistoryEntry;
    this.logger.info("run.ended", {
      runId: ended.runId, jobId: ended.jobId, outcome: ended.outcome, itemsHandled: ended.itemsHandled, itemsDone: ended.itemsDone,
      itemsHeldAside: ended.itemsHeldAside, itemsWaiting: ended.itemsWaiting, retries: ended.retries,
    });
    return ended;
  }

  /** A second delivery of an item that is already done returns the recorded result and does nothing else (BE-13). */
  private async deliver(job: Job, item: WorkItem, context: JobRunContext): Promise<ItemOutcome> {
    const recorded = await this.deps.items.get(item.itemRef);
    if (recorded?.state === "done") {
      return { status: "done", result: recorded.result, retries: 0, omittedFieldNames: [], refusedRecipientCount: 0 };
    }
    return job.handleItem(item, context);
  }

  private circuitOpenFor(job: Job): boolean {
    return job.connectors.some((connectorId) => this.deps.connectorCircuits[connectorId]?.() === "open");
  }
}
