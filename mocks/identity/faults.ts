// F-002 fault modes applied to every identity-mock operation except the status page (FR-008, FR-021, SIM-MCK-05).
// The fault mode is set per run through mock-control; this file turns it into the reply each kind of caller expects.
import type { FaultMode } from "../shared/fault-modes";
import type { RequestContext } from "./request-context";

/** Which error body an operation answers with: the OAuth one, the Graph one or the mock-control one. */
export type OperationFamily = "oauth" | "graph" | "control";

export const THROTTLE_RETRY_AFTER_SECONDS = 30;
/** Longer than the sign-in time limit (8 s) and CON-01's call time limit (5 s) on purpose (plan.md, R-11, R-12). */
export const SLOW_DELAY_MILLISECONDS = 10_000;

/** Replies for the fault when there is one. Returns true when the request has been answered. */
export async function applyFault(context: RequestContext, family: OperationFamily, mode: FaultMode): Promise<boolean> {
  if (mode === "down") {
    if (family === "oauth") context.oauthError(503, "temporarily_unavailable", "The service is not available. Try again later.");
    else if (family === "graph") context.graphError(503, "ServiceUnavailable", "The service is not available. Try again later.");
    else context.controlError(503, "unavailable", true);
    return true;
  }
  if (mode === "slow") {
    // The normal answer follows the delay, so a caller with a shorter time limit has given up before it comes.
    await new Promise((resolve) => setTimeout(resolve, context.settings.slowDelayMilliseconds ?? SLOW_DELAY_MILLISECONDS));
    return false;
  }
  if (mode === "bad_data") {
    // 502, and a body that is none of the 200 bodies, so a caller that checks the shape refuses it.
    context.record("bad_data", 502);
    context.json(502, { unexpected: "malformed" });
    return true;
  }
  if (mode === "duplicate") {
    context.duplicateReplies = true;
    return false;
  }
  if (mode === "throttled") {
    const seconds = context.settings.throttleRetryAfterSeconds ?? THROTTLE_RETRY_AFTER_SECONDS;
    const retryAfter = { "retry-after": String(seconds) };
    if (family === "oauth") context.oauthError(429, "temporarily_unavailable", "Too many requests. Try again later.", undefined, retryAfter);
    else if (family === "graph") context.graphError(429, "TooManyRequests", "Too many requests. Try again later.", retryAfter);
    else context.controlError(429, "throttled", true, seconds);
    return true;
  }
  return false;
}
