// Simulated-mode stores (data-model §6, DEC-F041-06): held in memory and lost on restart. No hosted adapter exists.
// Each store keeps and returns copies, as a real store would, so nothing changes without a `put`.
import type { SaasSendRequestStore, SaasWebhookInbox, SaasWebhookOutcomeStore } from "./ports";
import type { AcceptedDelivery, SendRequest, WebhookOutcome } from "./types";

export function createInMemorySendRequestStore(): SaasSendRequestStore {
  const requests = new Map<string, SendRequest>();
  return {
    async put(request) {
      requests.set(request.sendRequestId, structuredClone(request));
    },
    async get(sendRequestId) {
      return structuredClone(requests.get(sendRequestId));
    },
    async listPending() {
      return structuredClone([...requests.values()].filter((request) => request.state === "pending"));
    },
  };
}

export function createInMemoryWebhookInbox(outcomes: SaasWebhookOutcomeStore): SaasWebhookInbox {
  const deliveries = new Map<string, AcceptedDelivery>();
  return {
    async putOnce(delivery) {
      if (deliveries.has(delivery.eventId)) return "already_stored";
      deliveries.set(delivery.eventId, structuredClone(delivery));
      return "stored";
    },
    async listUnprocessed() {
      const waiting: AcceptedDelivery[] = [];
      for (const delivery of deliveries.values()) {
        if (!(await outcomes.has(delivery.eventId))) waiting.push(structuredClone(delivery));
      }
      return waiting.sort((left, right) => Date.parse(left.receivedAt) - Date.parse(right.receivedAt));
    },
    async count() {
      return deliveries.size;
    },
  };
}

export function createInMemoryWebhookOutcomeStore(): SaasWebhookOutcomeStore {
  const outcomes = new Map<string, WebhookOutcome>();
  return {
    async record(outcome) {
      if (outcomes.has(outcome.eventId)) return "already_recorded";
      outcomes.set(outcome.eventId, structuredClone(outcome));
      return "recorded";
    },
    async has(eventId) {
      return outcomes.has(eventId);
    },
    async latestFor(recordId) {
      const processed = [...outcomes.values()].filter((outcome) => outcome.recordId === recordId && outcome.result === "processed");
      processed.sort((left, right) => Date.parse(right.changedAt) - Date.parse(left.changedAt));
      return structuredClone(processed[0]);
    },
    async count() {
      return outcomes.size;
    },
  };
}
