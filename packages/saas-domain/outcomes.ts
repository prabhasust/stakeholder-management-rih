// What one accepted webhook delivery comes to (data-model §5.4; FR-004, FR-008). The delivery only says that a record
// changed: the hub reads the record back from the product and records one outcome of identifiers, times and a result.
import { NOTHING_TO_REPORT, outcomeOfFailure, type SaasItemOutcome } from "./item-outcomes";
import type { SaasSender, SaasWebhookOutcomeStore } from "./ports";
import type { AcceptedDelivery, WebhookOutcomeResult } from "./types";

export interface ProcessDeliveryDeps {
  sender: SaasSender;
  outcomes: SaasWebhookOutcomeStore;
  now: () => Date;
  /** How many later runs a failing read-back gets before it is held aside (CON23_RETRY_LIMIT). */
  retryLimit: number;
}

export async function processDelivery(
  deps: ProcessDeliveryDeps, delivery: AcceptedDelivery, item: { requestIdentifier: string; attempts: number },
): Promise<SaasItemOutcome> {
  const { eventId, recordId, changedAt } = delivery;
  const finish = async (result: WebhookOutcomeResult, retries = 0): Promise<SaasItemOutcome> => {
    await deps.outcomes.record({ eventId, recordId, changedAt, result, recordedAt: deps.now().toISOString() });
    return { status: "done", result: { outcome: result }, retries, ...NOTHING_TO_REPORT };
  };

  // Deliveries can arrive out of order. A change at or before one already processed has nothing new to say.
  const processed = await deps.outcomes.latestFor(recordId);
  if (processed && Date.parse(processed.changedAt) >= Date.parse(changedAt)) return finish("superseded");

  const context = { requestContext: { requestIdentifier: item.requestIdentifier }, actingAs: "service" as const };
  const read = await deps.sender.readChangedRecords(context, { changedSince: changedAt });
  if (read.status === "failure") {
    if (read.error.category === "bad_data") return finish("rejected", read.retryCount);
    // No outcome yet: a send-back reads it again and records its one outcome.
    return outcomeOfFailure(read, item.attempts, deps.retryLimit);
  }
  const found = read.value.some((record) => record.productId === recordId);
  return finish(found ? "processed" : "not found", read.retryCount);
}
