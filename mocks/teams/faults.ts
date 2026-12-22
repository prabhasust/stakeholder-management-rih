// The Teams mock's Graph-shaped replies and its five F-002 fault modes (SIM-MCK-05; teams-mock.md section 5).
// The error body and its codes are the contract's `GraphError`. Sending a reply and waiting are the Outlook mocks' one copy,
// so every Graph mock writes a reply the same way.
import type { FaultMode } from "../shared/fault-modes";
import { sendReply, sleep, DEFAULT_SLOW_DELAY_MILLISECONDS, type MockReply } from "../outlook-mail/faults";

export { sendReply, sleep, DEFAULT_SLOW_DELAY_MILLISECONDS, type MockReply };

/** What `throttled` tells the caller to wait; the same default as the Outlook mocks' F-002 value. A test may shorten it. */
export const DEFAULT_RETRY_AFTER_SECONDS = 30;

/** The error codes of `GraphError.error.code` in contracts/teams-activity-graph.openapi.yaml. */
export type TeamsErrorCode = "BadRequest" | "InvalidAuthenticationToken" | "Forbidden" | "NotFound" | "TooManyRequests" | "ServiceUnavailable";

/** A Graph error body. The message is fixed text: it never repeats anything the caller sent. */
export function graphError(status: number, code: TeamsErrorCode, message: string, headers?: Record<string, string>): MockReply {
  return { status, headers, body: { error: { code, message } } };
}

export function notFound(): MockReply {
  return graphError(404, "NotFound", "The requested resource was not found.");
}

/** The reply a fault mode gives before any work is done, or undefined for `none`, `slow`, `bad_data` and `duplicate`. */
export function replyForFault(mode: FaultMode, retryAfterSeconds: number): MockReply | undefined {
  if (mode === "down") return graphError(503, "ServiceUnavailable", "The service is temporarily unavailable.");
  if (mode === "throttled") return graphError(429, "TooManyRequests", "Too many requests.", { "Retry-After": String(retryAfterSeconds) });
  return undefined;
}
