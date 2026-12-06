// The Outlook mocks' Graph-shaped replies and the five F-002 fault modes (SIM-MCK-05; mail-mock.md and calendar-mock.md
// "Fault modes"). Both Outlook mocks use this file; the calendar mock re-exports it.
import type { ServerResponse } from "node:http";
import type { FaultMode } from "../shared/fault-modes";

/** F-002's `slow` delay and `throttled` Retry-After; a test may shorten both. */
export const DEFAULT_SLOW_DELAY_MILLISECONDS = 10_000;
export const DEFAULT_RETRY_AFTER_SECONDS = 30;

/** The error codes the two Graph slices declare (GraphError.error.code). */
export type GraphErrorCode =
  | "ErrorInvalidRequest" | "InvalidAuthenticationToken" | "ErrorAccessDenied" | "ErrorItemNotFound"
  | "ApplicationThrottled" | "ServiceUnavailable" | "SyncStateNotFound" | "ValidationError";

export interface MockReply {
  status: number;
  headers?: Record<string, string>;
  /** JSON body; sent as is. */
  body?: unknown;
  /** Raw bytes instead of JSON (the malformed `bad_data` body). */
  bytes?: Buffer;
}

/** A Graph error body (contract GraphError). The message is fixed text: it never repeats anything the caller sent. */
export function graphError(status: number, code: GraphErrorCode, message: string, headers?: Record<string, string>): MockReply {
  return { status, headers, body: { error: { code, message } } };
}

/** The one 404 body: a missing id and another user's id get exactly this, so neither can be told apart (OM-01). */
export function notFound(): MockReply {
  return graphError(404, "ErrorItemNotFound", "The specified object was not found in the store.");
}

/**
 * The reply a fault mode gives before any work is done, or undefined for `none`, `slow`, `bad_data` and `duplicate`
 * (those change the reply of the operation itself). `down` is a 503 rather than a refused connection, so each mode
 * gives a Graph-shaped reply on the routes the connectors use (T013; ASSUMPTION D-9 in the notes).
 */
export function replyForFault(mode: FaultMode, retryAfterSeconds: number): MockReply | undefined {
  if (mode === "down") return graphError(503, "ServiceUnavailable", "The service is temporarily unavailable.");
  if (mode === "throttled") {
    return graphError(429, "ApplicationThrottled", "Too many requests.", { "Retry-After": String(retryAfterSeconds) });
  }
  return undefined;
}

export function sendReply(response: ServerResponse, reply: MockReply): void {
  if (reply.bytes) {
    response.writeHead(reply.status, { "Content-Type": "application/json", ...reply.headers });
    response.end(reply.bytes);
    return;
  }
  if (reply.body === undefined) {
    response.writeHead(reply.status, reply.headers);
    response.end();
    return;
  }
  response.writeHead(reply.status, { "Content-Type": "application/json", ...reply.headers });
  response.end(JSON.stringify(reply.body));
}

export function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
