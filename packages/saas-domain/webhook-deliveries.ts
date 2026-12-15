// Takes in a webhook delivery that passed every check (FR-004, FR-007). It only stores identifiers and times: the
// record itself is read back later by the background job, so nothing the caller said about it is trusted.
import type { SaasWebhookInbox } from "./ports";
import type { WebhookDelivery } from "./types";

export async function acceptDelivery(
  inbox: SaasWebhookInbox, delivery: WebhookDelivery, received: { receivedAt: string; requestIdentifier: string },
): Promise<void> {
  const { eventId, recordId, changedAt } = delivery;
  // A repeat is "already_stored": it is acknowledged like the first and has no second effect.
  await inbox.putOnce({ eventId, recordId, changedAt, ...received });
}
