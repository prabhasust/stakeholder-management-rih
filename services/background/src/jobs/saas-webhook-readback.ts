// The `saas-webhook-readback` job (contracts/saas-ports.md; FR-004, FR-008): turns each accepted delivery into one
// outcome. The entry point has already answered, so a slow or failing product never delays the caller.
import { processDelivery, type ProcessDeliveryDeps } from "../../../../packages/saas-domain/outcomes";
import type { SaasWebhookInbox } from "../../../../packages/saas-domain/ports";
import type { AcceptedDelivery } from "../../../../packages/saas-domain/types";
import type { Job, Schedule, WorkItem } from "../domain/job";

export const SAAS_READBACK_JOB_ID = "saas-webhook-readback";

export interface SaasReadbackDeps extends ProcessDeliveryDeps {
  inbox: SaasWebhookInbox;
}

const itemRefOf = (eventId: string): string => `${SAAS_READBACK_JOB_ID}:${eventId}`;

function workItemOf(delivery: AcceptedDelivery): WorkItem {
  return {
    itemRef: itemRefOf(delivery.eventId),
    jobId: SAAS_READBACK_JOB_ID,
    state: "pending",
    // A delivery names no scope, so it takes the widest; it holds ids and a time only (data-model §4.4).
    scope: "hub-wide",
    sensitivity: "general",
    dataClass: "general",
    attempts: 0,
  };
}

export function createSaasReadbackJob(deps: SaasReadbackDeps, schedule: Schedule): Job {
  return {
    jobId: SAAS_READBACK_JOB_ID,
    schedule,
    connectors: ["CON-23"],
    identityByConnector: { "CON-23": "service" },
    // Support must know which delivery is stuck (NFR-AVL-11). A discarded one records no outcome (DEC-F041-15).
    alertNamesItem: true,
    // Oldest received first, so a newer change processed in this run supersedes an older one behind it.
    collectItems: async () => (await deps.inbox.listUnprocessed()).map(workItemOf),
    async handleItem(item, context) {
      const delivery = (await deps.inbox.listUnprocessed()).find((waiting) => itemRefOf(waiting.eventId) === item.itemRef);
      // No delivery left to process: it already has its one outcome.
      if (!delivery) return { status: "done", result: {}, retries: 0, omittedFieldNames: [], refusedRecipientCount: 0 };
      return processDelivery(deps, delivery, { requestIdentifier: context.requestIdentifier, attempts: item.attempts });
    },
  };
}
