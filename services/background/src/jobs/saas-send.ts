// The `saas-send` job (contracts/saas-ports.md; FR-012, FR-013): delivers the sends users asked for. It creates no
// send of its own: its items are the requests already pending. The held fields stay in the send request store.
import { randomUUID } from "node:crypto";
import { deliverPendingSend, moveHeldRequest, type DeliverDeps } from "../../../../packages/saas-domain/send-requests";
import type { SendRequest } from "../../../../packages/saas-domain/types";
import type { DataClass, Job, Schedule, WorkItem } from "../domain/job";
import type { SupportAlertSink } from "../domain/ports/support-alert-sink";

export const SAAS_SEND_JOB_ID = "saas-send";

export interface SaasSendJobDeps extends DeliverDeps {
  alerts: SupportAlertSink;
}

const itemRefOf = (sendRequestId: string): string => `${SAAS_SEND_JOB_ID}:${sendRequestId}`;
const sendRequestIdOf = (itemRef: string): string => itemRef.slice(SAAS_SEND_JOB_ID.length + 1);

function workItemOf(request: SendRequest): WorkItem {
  return {
    itemRef: itemRefOf(request.sendRequestId),
    jobId: SAAS_SEND_JOB_ID,
    state: "pending",
    scope: request.source.scope ?? "hub-wide",
    sensitivity: request.source.sensitivity ?? "restricted",
    // A held field is never `prohibited`; the unknown case takes the most protected class an item can carry.
    dataClass: request.heldDataClass === undefined || request.heldDataClass === "prohibited"
      ? "restricted"
      : request.heldDataClass satisfies DataClass,
    attempts: 0,
  };
}

export function createSaasSendJob(deps: SaasSendJobDeps, schedule: Schedule): Job {
  return {
    jobId: SAAS_SEND_JOB_ID,
    schedule,
    connectors: ["CON-23"],
    identityByConnector: { "CON-23": "service" },
    alertNamesItem: true,
    collectItems: async () => (await deps.requests.listPending()).map(workItemOf),
    async handleItem(item, context) {
      const request = await deps.requests.get(sendRequestIdOf(item.itemRef));
      // An item whose request is no longer pending has already had its one result.
      if (!request || request.state !== "pending") {
        return { status: "done", result: { state: request?.state }, retries: 0, omittedFieldNames: [], refusedRecipientCount: 0 };
      }
      const { notSent, ...outcome } = await deliverPendingSend(deps, request, item.attempts);
      // Nothing is held aside for a refusal to send, so the job tells support itself (data-model §4.3).
      if (notSent) {
        await deps.alerts.raise({
          alertId: randomUUID(), jobId: SAAS_SEND_JOB_ID, runId: context.runId, occurredAt: new Date().toISOString(),
          failureCategory: "forbidden", itemRef: item.itemRef,
        });
      }
      return outcome;
    },
    onSentBack: (item) => moveHeldRequest(deps.requests, sendRequestIdOf(item.itemRef), "pending"),
    onDiscarded: (item) => moveHeldRequest(deps.requests, sendRequestIdOf(item.itemRef), "discarded"),
  };
}
