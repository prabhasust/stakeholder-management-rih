// The documents mock's failures, as Graph-shaped replies (FR-020, FR-014, SIM-MCK-05; mock-specification.md "Fault
// modes"): the five F-002 fault modes, plus two test-only run settings, the move delay and the fail step.
import type { FaultMode } from "../shared/fault-modes";

/** F-002's `slow` delay and `throttled` Retry-After; a test may shorten both. */
export const DEFAULT_SLOW_DELAY_MILLISECONDS = 10_000;
export const DEFAULT_RETRY_AFTER_SECONDS = 30;

export type GraphErrorCode =
  | "invalidRequest" | "unauthenticated" | "accessDenied" | "itemNotFound"
  | "nameAlreadyExists" | "activityLimitReached" | "serviceNotAvailable" | "generalException";

export interface MockReply {
  status: number;
  headers?: Record<string, string>;
  /** JSON body; sent as is. */
  body?: unknown;
  /** Raw bytes instead of JSON (file content, or the malformed `bad_data` body). */
  bytes?: Buffer;
  contentType?: string;
}

/** A Graph error body (contract GraphError). */
export function graphError(status: number, code: GraphErrorCode, message: string, headers?: Record<string, string>): MockReply {
  return { status, headers, body: { error: { code, message } } };
}

/** The reply a fault mode gives before any work is done, or undefined for `none`, `slow` and `duplicate`. */
export function replyForFault(mode: FaultMode, retryAfterSeconds: number, malformedPayload: string): MockReply | undefined {
  if (mode === "down") return graphError(503, "serviceNotAvailable", "The documents mock is down.");
  if (mode === "throttled") {
    return graphError(429, "activityLimitReached", "Too many requests.", { "Retry-After": String(retryAfterSeconds) });
  }
  // A 200 whose body is not JSON: the connector must report bad data and keep nothing (FAULT-SYS-004-MALFORMED).
  if (mode === "bad_data") return { status: 200, bytes: Buffer.from(malformedPayload, "utf8"), contentType: "application/json" };
  return undefined;
}

/** The steps of a move across scopes the fail-step setting can fail (`apply_label` is failed on the CON-12 side). */
export type FailStepName = "copy" | "remove_old_item" | "promote";

export interface FailStepSetting {
  step: FailStepName;
  /** Fail the step this many times, then let it work; no count means every time. */
  count?: number;
}

/** Counts down a fail-step setting for one run; a reset starts it again from the setting. */
export class FailStep {
  private remaining: number | undefined;

  public constructor(private readonly setting: FailStepSetting | undefined) {
    this.remaining = setting?.count;
  }

  /** True when this call of `step` must fail. Each failure uses one of the count. */
  public shouldFail(step: FailStepName): boolean {
    if (!this.setting || this.setting.step !== step) return false;
    if (this.remaining === undefined) return true;
    if (this.remaining <= 0) return false;
    this.remaining -= 1;
    return true;
  }
}

/** The reply of a step the fail-step setting fails: a transient Graph failure, as a real outage would give. */
export function failedStepReply(step: FailStepName): MockReply {
  return graphError(503, "serviceNotAvailable", `The ${step} step failed (test setting).`);
}

/**
 * The move delay (test-only, simulated minutes): a copy stays `inProgress`, and a same-drive move answers 503, until that
 * many minutes of the run's clock have passed since the copy, or since the first try of that move (SC-004, T-MOV-08).
 */
export class MoveDelay {
  private readonly firstTries = new Map<string, number>();

  public constructor(private readonly minutes: number) {}

  public get milliseconds(): number {
    return this.minutes * 60_000;
  }

  public hasPassedSince(startedAt: number, now: number): boolean {
    return now - startedAt >= this.milliseconds;
  }

  /** True while a move of this item must still wait; the first try starts its wait. */
  public holdsMove(itemId: string, now: number): boolean {
    if (this.minutes <= 0) return false;
    const firstTry = this.firstTries.get(itemId) ?? now;
    this.firstTries.set(itemId, firstTry);
    return !this.hasPassedSince(firstTry, now);
  }
}
