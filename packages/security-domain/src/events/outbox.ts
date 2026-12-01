// The outbox rules (FR-012, NFR-INT-03, ADR-004): every security event waits here until the monitoring tool has it.
// An event can only get in through the builder. Nothing is ever deleted and there is no cap on attempts,
// so an outage of any length loses nothing. Only the four delivery columns ever change (ADR-001).
import type { Clock, ErrorCategory, SecurityEventOutbox, SecurityEventOutboxEntry } from "../ports";
import { buildSecurityEvent } from "./security-event";

/** The monitoring tool takes one to 100 events in a call (CON-13). */
export const MAX_BATCH_SIZE = 100;

/** A failure the dispatch job may try again: the connector reports the shared category and the tool's wait, if any. */
export interface RetryableFailure {
  category: ErrorCategory;
  retryAfterMilliseconds?: number;
}

/**
 * Checks the event with the builder, then queues it, due at once. A second event with the same key is a duplicate
 * and is ignored, so a repeated read of the same audit record or approval adds nothing.
 */
export async function enqueueSecurityEvent(
  outbox: SecurityEventOutbox,
  clock: Clock,
  eventKey: string,
  input: unknown,
): Promise<"inserted" | "duplicate"> {
  if (eventKey.trim() === "") throw new Error("An outbox entry needs an event key");
  const event = buildSecurityEvent(input);
  return outbox.insert(eventKey, event, clock.now().toISOString());
}

/** The next batch to send: pending entries whose time has come, oldest first, at most `MAX_BATCH_SIZE`. */
export async function listDueBatch(outbox: SecurityEventOutbox, clock: Clock): Promise<SecurityEventOutboxEntry[]> {
  const due = await outbox.listDue(clock.now());
  return due.slice(0, MAX_BATCH_SIZE);
}

export async function markDelivered(outbox: SecurityEventOutbox, entries: readonly SecurityEventOutboxEntry[]): Promise<void> {
  for (const entry of entries) {
    await outbox.recordDelivery(entry.eventKey, { status: "delivered" });
  }
}

/**
 * Keeps the entry pending and sets its next attempt after the larger of the back-off and the tool's Retry-After.
 * Every failure counts as an attempt, and no count ever holds an entry.
 */
export async function scheduleRetry(
  outbox: SecurityEventOutbox,
  clock: Clock,
  entry: SecurityEventOutboxEntry,
  failure: RetryableFailure,
  backOffMilliseconds: number,
): Promise<void> {
  const waitMilliseconds = Math.max(backOffMilliseconds, failure.retryAfterMilliseconds ?? 0);
  await outbox.recordDelivery(entry.eventKey, {
    attempts: entry.attempts + 1,
    nextAttemptAt: new Date(clock.now().getTime() + waitMilliseconds).toISOString(),
    lastErrorCategory: failure.category,
  });
}

/** For a failure that trying again cannot fix (a refused batch, a missing permission): a person releases it. */
export async function holdEntries(
  outbox: SecurityEventOutbox,
  entries: readonly SecurityEventOutboxEntry[],
  category: ErrorCategory,
): Promise<void> {
  for (const entry of entries) {
    await outbox.recordDelivery(entry.eventKey, {
      status: "held",
      attempts: entry.attempts + 1,
      lastErrorCategory: category,
    });
  }
}
