// Interval scheduler with an injected clock (FR-002, D-Q4, ADR-004). No cron library.
// A job is due at anchor + n x everyMinutes. The last scheduled time is read from the run history, so a
// service that was stopped runs each job once on start-up, marked late, with the first missed time and the count.
import type { Job, Schedule } from "./job";
import type { Clock } from "./ports/clock";
import type { RunHistoryStore } from "./ports/run-history-store";
import type { JobRunner } from "./job-runner";

// A service stopped for months on a one-minute schedule would otherwise build a list of tens of thousands.
const LARGEST_DUE_LIST = 10_000;

/**
 * Every scheduled time up to `now` that comes after the last scheduled start.
 * With no earlier scheduled run, the anchor is the first due time.
 */
export function dueTimes(schedule: Schedule, lastScheduledStart: string | undefined, now: Date): string[] {
  const anchor = Date.parse(schedule.anchor);
  const step = schedule.everyMinutes * 60_000;
  if (now.getTime() < anchor) return [];

  const firstIndex = lastScheduledStart === undefined
    ? 0
    : Math.max(0, Math.floor((Date.parse(lastScheduledStart) - anchor) / step) + 1);
  const due: string[] = [];
  for (let index = firstIndex; anchor + index * step <= now.getTime() && due.length < LARGEST_DUE_LIST; index += 1) {
    due.push(new Date(anchor + index * step).toISOString());
  }
  return due;
}

export class Scheduler {
  private timer: ReturnType<typeof setInterval> | undefined;

  public constructor(private readonly deps: { runner: JobRunner; history: RunHistoryStore; clock: Clock }) {}

  /**
   * Starts every job that is due. Each job runs once however many times it was missed (one run per job).
   * `atStartup` marks the run late, even when only one time was missed.
   */
  public async tick(atStartup = false): Promise<void> {
    for (const job of this.deps.runner.listJobs()) await this.tickJob(job, atStartup);
  }

  /** What to do when the service starts: find work a stop left unfinished, then catch up on missed times. */
  public async onStartup(): Promise<void> {
    await this.deps.runner.recover();
    await this.tick(true);
  }

  public startTimer(intervalMilliseconds: number): void {
    this.stopTimer();
    this.timer = setInterval(() => void this.tick(), intervalMilliseconds);
    this.timer.unref();
  }

  public stopTimer(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }

  private async tickJob(job: Job, atStartup: boolean): Promise<void> {
    const last = await this.deps.history.latestScheduled(job.jobId);
    const due = dueTimes(job.schedule, last, this.deps.clock.now());
    if (due.length === 0) return;
    const late = atStartup || due.length > 1;
    await this.deps.runner.start(job, {
      startedBy: "schedule",
      late,
      ...(late ? { firstMissedTime: due[0], missedCount: due.length } : {}),
    });
  }
}
