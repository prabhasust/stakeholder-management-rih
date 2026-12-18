// The replies of the messaging mock's refusals and fault modes (F-040 mock specification, "Fault modes"). `slow` and
// `duplicate` still do the work, so server.ts applies them; the three here answer in place of the operation.
import type { FaultMode } from "../shared/fault-modes";

export interface MockReply {
  status: number;
  headers?: Record<string, string>;
  body?: Buffer | string;
}

export const THROTTLE_RETRY_AFTER_SECONDS = 30;
export const SLOW_DELAY_MILLISECONDS = 10_000;

/** The two interfaces word an error differently; the connector reads the status only (CF-08). */
export function errorReply(status: number, isWorkflow: boolean): MockReply {
  const headers: Record<string, string> = { "content-type": isWorkflow ? "application/json" : "application/xml" };
  if (status === 429) headers["Retry-After"] = String(THROTTLE_RETRY_AFTER_SECONDS);
  const body = isWorkflow
    ? JSON.stringify({ error: { code: status === 404 ? "WorkflowNotFound" : `Simulated${status}`, message: "Simulated refusal." } })
    : `<Error><Code>${status}</Code><Detail>Simulated refusal.</Detail></Error>`;
  return { status, headers, body };
}

/** The reply a fault mode gives instead of doing the operation; undefined when the operation goes ahead. */
export function faultReply(mode: FaultMode, operationId: string): MockReply | undefined {
  const isWorkflow = operationId === "invokeWorkflowTrigger";
  if (mode === "down") return errorReply(503, isWorkflow);
  if (mode === "throttled") return errorReply(429, isWorkflow);
  if (mode !== "bad_data") return undefined;
  // A workflow accepted with no run reference, or a lock whose properties cannot be read. Nothing is locked.
  if (isWorkflow) return { status: 202 };
  if (!operationId.startsWith("peekLock")) return undefined;
  return { status: 201, headers: { BrokerProperties: "{not-json", "content-type": "application/json" }, body: "{" };
}
