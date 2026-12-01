// Port: where run history entries are kept. In memory in F-012; durable adapters follow DEC-F012-02.
import type { RunHistoryEntry } from "../run-history";

export interface RunHistoryStore {
  add(entry: RunHistoryEntry): Promise<void>;
  /** Changes one entry; returns the new entry, or nothing when the run is unknown. */
  update(runId: string, changes: Partial<RunHistoryEntry>): Promise<RunHistoryEntry | undefined>;
  get(runId: string): Promise<RunHistoryEntry | undefined>;
  /** Entries of one job, newest first. */
  listForJob(jobId: string): Promise<RunHistoryEntry[]>;
  /** The run of this job that is still `running`, if any. */
  findActive(jobId: string): Promise<RunHistoryEntry | undefined>;
  /** Every run still marked `running` (used to find interrupted runs at start-up). */
  listRunning(): Promise<RunHistoryEntry[]>;
  /** The `startTime` of the newest entry with `startedBy: schedule`; nothing when there is none (D-Q4). */
  latestScheduled(jobId: string): Promise<string | undefined>;
}
