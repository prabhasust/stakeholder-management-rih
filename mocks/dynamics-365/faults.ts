// The Dynamics 365 mock's error replies and the fault modes (spec §5, SIM-MCK-05). Error bodies are the OData error
// format of the contract; a message never names an id or a value.
import { ERROR_CODES, errorReply, type Reply } from "../record-store/reply";
import type { FaultMode } from "../shared/fault-modes";

export const DEFAULT_SLOW_DELAY_MILLISECONDS = 10_000;
export const DEFAULT_RETRY_AFTER_SECONDS = 1;

/** A reply that is raw bytes, not JSON: the malformed fixture. */
export interface DynamicsReply extends Reply {
  bytes?: Buffer;
}

export const unauthorised = (): DynamicsReply => errorReply(401, ERROR_CODES.unauthorised, "The caller is not signed in.");
export const badRequest = (message: string): DynamicsReply => errorReply(400, ERROR_CODES.badRequest, message);
export const unavailable = (): DynamicsReply => errorReply(503, ERROR_CODES.unavailable, "The service is unavailable.");
export const methodNotAllowed = (): DynamicsReply => errorReply(405, ERROR_CODES.badRequest, "The method is not allowed.", { Allow: "GET" });
export const noSuchResource = (): DynamicsReply => errorReply(404, ERROR_CODES.notFound, "The resource does not exist.");

/** The reply a fault gives before any work is done. `slow`, `bad_data` and `duplicate` change the operation's own reply. */
export function replyBeforeWork(mode: FaultMode, retryAfterSeconds: number): DynamicsReply | undefined {
  if (mode === "down") return unavailable();
  if (mode === "throttled") {
    return errorReply(429, ERROR_CODES.throttled, "Too many requests.", { "Retry-After": String(retryAfterSeconds) });
  }
  return undefined;
}
