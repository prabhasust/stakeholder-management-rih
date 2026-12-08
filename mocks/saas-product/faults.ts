// The SaaS mock's replies and the five fault modes (SM-08, SIM-MCK-05). Error bodies are the contract's ProductError.
import type { FaultMode } from "../shared/fault-modes";

export const DEFAULT_SLOW_DELAY_MILLISECONDS = 10_000;
export const DEFAULT_RETRY_AFTER_SECONDS = 1;

export type ProductErrorCode = "invalid_request" | "not_signed_in" | "not_allowed" | "too_large" | "throttled" | "unavailable";

export interface SaasReply {
  status: number;
  headers?: Record<string, string>;
  body?: unknown;
  /** Raw bytes instead of JSON: the malformed fixture. */
  bytes?: Buffer;
}

export function productError(status: number, code: ProductErrorCode, headers?: Record<string, string>): SaasReply {
  return { status, headers, body: { code } };
}

/** The reply a fault gives before any work is done. The other modes change the operation's own reply. */
export function replyBeforeWork(mode: FaultMode, retryAfterSeconds: number): SaasReply | undefined {
  if (mode === "down") return productError(503, "unavailable");
  if (mode === "throttled") return productError(429, "throttled", { "Retry-After": String(retryAfterSeconds) });
  return undefined;
}
