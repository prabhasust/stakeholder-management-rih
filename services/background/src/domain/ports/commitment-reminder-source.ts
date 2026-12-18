// Port: where the commitment reminder check gets what the rule needs (F-021 FR-016; CR-F021-06). It is the rule's own
// `ReminderSource` (packages/commitment-rules): the schedule text, the commitments around a day, and whether a named
// user may open one. Read only: nothing here writes, and nothing sends a reminder (F-032 does that).
import type { ReminderSource } from "../../../../../packages/commitment-rules";

export type CommitmentReminderSource = ReminderSource;

/** Makes one source for one run, so the access settings are read afresh each time (an administrator's change applies to the next run). */
export interface CommitmentReminderSourceFactory {
  openForRun(): Promise<CommitmentReminderSource>;
}
