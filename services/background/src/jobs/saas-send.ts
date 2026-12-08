// The `saas-send` job (contracts/saas-ports.md; FR-012, FR-013): delivers the sends users asked for. It creates no
// send of its own: its items are the requests already pending. The held fields stay in the send request store.
import { deliverPendingSend, type DeliverDeps } from "../../../../packages/saas-domain/send-requests";
import type { SendRequest } from "../../../../packages/saas-domain/types";
import type { DataClass, Job, Schedule, WorkItem } from "../domain/job";

export const SAAS_SEND_JOB_ID = "saas-send";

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

export function createSaasSendJob(deps: DeliverDeps, schedule: Schedule): Job {
  return {
    jobId: SAAS_SEND_JOB_ID,
    schedule,
    connectors: ["CON-23"],
    identityByConnector: { "CON-23": "service" },
    collectItems: async () => (await deps.requests.listPending()).map(workItemOf),
    async handleItem(item) {
      const request = await deps.requests.get(sendRequestIdOf(item.itemRef));
      // An item whose request is no longer pending has already had its one result.
      if (!request || request.state !== "pending") {
        return { status: "done", result: { state: request?.state }, retries: 0, omittedFieldNames: [], refusedRecipientCount: 0 };
      }
      return deliverPendingSend(deps, request, item.attempts);
    },
  };
}
