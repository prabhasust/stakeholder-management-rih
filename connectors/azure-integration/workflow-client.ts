// Starting a workflow by its trigger (F-040 FR-001, FR-005, FR-017; connector specification §3). The tracking id is
// the message's own id on every attempt, so a workflow can tell a retry from a new event. Only a 202 with a run
// reference is an accepted start.
import { failed, succeeded, type Outcome } from "./outcome";
import type { HubEventMessage, WorkflowAccepted } from "./port";
import type { HttpAttempt } from "./service-bus-client";
import { sendWithRetries, type RetryTally, type VendorCallParts } from "./vendor-call";

export const LOGIC_APPS_AUDIENCE = "https://logic.azure.com";
const WORKFLOW_API_VERSION = "2016-10-01";
const RUN_REFERENCE = /^[A-Za-z0-9]{1,64}$/;

export async function startWorkflowRun(
  service: VendorCallParts, requestId: string, tally: RetryTally, workflowName: string, message: HubEventMessage,
): Promise<Outcome<WorkflowAccepted>> {
  const token = await service.tokens.tokenFor(LOGIC_APPS_AUDIENCE);
  if (!token.ok) return token;
  const url = new URL(`/workflows/${encodeURIComponent(workflowName)}/triggers/manual/paths/invoke`, service.settings.workflowUrl);
  url.searchParams.set("api-version", WORKFLOW_API_VERSION);
  const attempt: HttpAttempt = {
    method: "POST",
    url,
    headers: {
      authorization: `Bearer ${token.value}`,
      "content-type": "application/json",
      "x-ms-client-request-id": requestId,
      "x-ms-client-tracking-id": message.messageId,
    },
    body: Buffer.from(JSON.stringify(message)),
  };
  const reply = await sendWithRetries(service, attempt, [202], tally);
  if (!reply.ok) return reply;
  const runReference = String(reply.value.headers["x-ms-workflow-run-id"] ?? "");
  if (!RUN_REFERENCE.test(runReference)) return failed("bad_data");
  // Only the mock says it has seen this id before; the real trigger may simply start again (ADR-F040-03).
  return succeeded({ runReference, duplicate: reply.value.headers["x-srih-duplicate"] === "true" });
}
