// The reports mock's replies, errors and five fault modes, shaped as the real service's (F-027 mock specification
// "Routes" and "Fault modes"; RPT-11; SIM-MCK-05, SIM-M365-02). An error body is the vendor's: a code and a message,
// nothing else.
import type { FaultMode } from "../shared/fault-modes";

/** F-002's `slow` delay and `throttled` Retry-After; a test may shorten both. */
export const DEFAULT_SLOW_DELAY_MILLISECONDS = 10_000;
export const DEFAULT_RETRY_AFTER_SECONDS = 30;

export interface MockReply {
  status: number;
  headers?: Record<string, string>;
  body: unknown;
  /** How many dataset rows the body holds, for the request log. */
  rowCount?: number;
}

export function vendorError(status: number, code: string, message: string, headers?: Record<string, string>): MockReply {
  return { status, headers, body: { error: { code, message } } };
}

interface FaultedCall {
  mode: FaultMode;
  operationId: "getReportInGroup" | "executeQueries" | "getRefreshHistory";
  /** The table an executeQueries call asked for. */
  table: string | undefined;
  retryAfterSeconds: number;
}

/** `bad_data`: a body that fails the contract, with an unlisted row key and values of the wrong type. */
function malformedReply(call: FaultedCall): MockReply {
  if (call.operationId === "getReportInGroup") return { status: 200, body: { id: 7, name: null } };
  if (call.operationId === "getRefreshHistory") return { status: 200, body: { value: [{ status: 7 }] } };
  const table = call.table ?? "Organisations";
  const rows = [{ [`${table}[unlisted]`]: "SIMULATED DATA", [`${table}[scope]`]: 7 }];
  return { status: 200, body: { results: [{ tables: [{ rows }] }] }, rowCount: rows.length };
}

/** The reply a fault gives instead of the operation's own; undefined for `none`, `slow` and `duplicate`. */
export function replyForFault(call: FaultedCall): MockReply | undefined {
  if (call.mode === "down") return vendorError(503, "ServiceUnavailable", "The reports mock is down.");
  if (call.mode === "throttled") return vendorError(429, "TooManyRequests", "Too many requests.", { "Retry-After": String(call.retryAfterSeconds) });
  if (call.mode === "bad_data") return malformedReply(call);
  return undefined;
}

/** `duplicate`: the first row of an executeQueries reply is sent twice. Any other reply is left as it is. */
export function withDuplicatedRow(reply: MockReply): MockReply {
  const rows = (reply.body as { results?: Array<{ tables: Array<{ rows: unknown[] }> }> }).results?.[0].tables[0].rows;
  if (!rows || rows.length === 0) return reply;
  const doubled = [...rows, rows[0]];
  return { ...reply, body: { results: [{ tables: [{ rows: doubled }] }] }, rowCount: doubled.length };
}
