// The assistant mock's failures, shaped as the real service's replies (AST-09; mock-specification.md "Fault modes";
// SIM-MCK-05). The five F-002 fault modes apply to the next calls of the run: `down` 503, `slow` waits 10,000 ms,
// `throttled` 429 with Retry-After in seconds, `bad_data` a stream that does not parse and has no end event, and
// `duplicate` the message activities twice (server.ts sends them twice).
import type { FaultMode } from "../shared/fault-modes";

/** F-002's `slow` delay and `throttled` Retry-After; a test may shorten both (a run setting may set 1 s). */
export const DEFAULT_SLOW_DELAY_MILLISECONDS = 10_000;
export const DEFAULT_RETRY_AFTER_SECONDS = 30;

/** A stream cut off inside an activity, with no end event: the connector must treat it as bad data. */
export const MALFORMED_STREAM = "event: activity\ndata: {\"type\": \"message\", \"text\": \"SIMULATED DATA\n\n";

export interface MockReply {
  status: number;
  headers?: Record<string, string>;
  contentType: "application/json" | "text/event-stream";
  body: string;
}

/** A vendor error body (contract Error): a code and a message, nothing else. */
export function vendorError(status: number, code: string, message: string, headers?: Record<string, string>): MockReply {
  return { status, headers, contentType: "application/json", body: JSON.stringify({ error: { code, message } }) };
}

/** The reply a fault gives before any work is done; undefined for `none`, `slow` and `duplicate`. */
export function replyForFault(mode: FaultMode, retryAfterSeconds: number): MockReply | undefined {
  if (mode === "down") return vendorError(503, "ServiceUnavailable", "The assistant mock is down.");
  if (mode === "throttled") return vendorError(429, "TooManyRequests", "Too many requests.", { "Retry-After": String(retryAfterSeconds) });
  if (mode === "bad_data") return { status: 200, contentType: "text/event-stream", body: MALFORMED_STREAM };
  return undefined;
}
