// The fault modes the two public-source mocks (SYS-013, SYS-023) share: `down`, `slow` and `throttled` (SIM-MCK-05).
// F-002's `applyMockFaultToResponse` is not used: its `Retry-After: 30`, 502 and doubled body do not match these
// contracts. `bad_data` and `duplicate` change a reply's content, so each mock does those itself (its `faults.ts`).
import type { FaultMode } from "./fault-modes";
import { problemReply, type SourceReply } from "./public-source-http";

export const DEFAULT_SLOW_DELAY_MILLISECONDS = 10_000;
export const DEFAULT_RETRY_AFTER_SECONDS = 2;

export interface FaultSettings {
  /** A test shortens the 10,000 ms of the `slow` mode. */
  slowDelayMilliseconds: number;
  /** A test sets another `Retry-After` for the `throttled` mode. */
  retryAfterSeconds: number;
}

export function faultSettingsFrom(options: Partial<FaultSettings>): FaultSettings {
  return {
    slowDelayMilliseconds: options.slowDelayMilliseconds ?? DEFAULT_SLOW_DELAY_MILLISECONDS,
    retryAfterSeconds: options.retryAfterSeconds ?? DEFAULT_RETRY_AFTER_SECONDS,
  };
}

const sleep = (milliseconds: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, milliseconds));

/**
 * `down` and `throttled` answer at once with the reply to send. `slow` waits and returns nothing, so the normal
 * reply follows. Any other mode returns nothing.
 */
export async function replyForCommonFault(mode: FaultMode, settings: FaultSettings, requestIdentifier: string): Promise<SourceReply | undefined> {
  if (mode === "down") return problemReply(503, "unavailable", "The source is unavailable", requestIdentifier);
  if (mode === "throttled") {
    return problemReply(429, "throttled", "Too many requests", requestIdentifier, { "retry-after": String(settings.retryAfterSeconds) });
  }
  if (mode === "slow") await sleep(settings.slowDelayMilliseconds);
  return undefined;
}
