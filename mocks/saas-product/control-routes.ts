// The SaaS mock's own controls on the shared mock control server, so a person with the system running can use them:
// the received-fields record, the status view and the `deliver` action (SM-06, SM-09). The server checks the run and
// its credential before it calls this.
import type { IncomingMessage, ServerResponse } from "node:http";
import type { BackendRouter } from "../shared/backend-router";
import { readJsonBody, sendJson } from "../shared/http-helpers";
import type { SaasProductMock } from "./server";
import { DELIVERY_VARIANTS, type DeliveryVariant } from "./webhook-sender";

const MAX_BODY_BYTES = 1024;

const isVariant = (value: unknown): value is DeliveryVariant => (DELIVERY_VARIANTS as readonly unknown[]).includes(value);

async function deliver(mock: SaasProductMock, runId: string, request: IncomingMessage, response: ServerResponse): Promise<void> {
  try {
    const body = await readJsonBody(request, MAX_BODY_BYTES);
    if (!isVariant(body.variant) || typeof body.eventId !== "string") return sendJson(response, 400, { category: "bad_request", retryable: false });
    sendJson(response, 200, await mock.deliver(runId, { variant: body.variant, eventId: body.eventId }));
  } catch {
    sendJson(response, 400, { category: "bad_request", retryable: false });
  }
}

export function mountSaasMockControls(router: BackendRouter, mock: SaasProductMock): void {
  router.register("/saas", async (request, response, { runId, subPath }) => {
    // A run of another seed has no SaaS state, so there is nothing here for it.
    if (!mock.hasRun(runId)) return sendJson(response, 404, { category: "not_found", retryable: false });
    if (request.method === "GET" && subPath === "/received-fields") return sendJson(response, 200, mock.receivedCalls(runId));
    if (request.method === "GET" && subPath === "/status-view") return sendJson(response, 200, mock.statusView(runId));
    if (request.method === "POST" && subPath === "/deliver") return deliver(mock, runId, request, response);
    sendJson(response, 404, { category: "not_found", retryable: false });
  });
}
