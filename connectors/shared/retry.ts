// Retry and timeout behavior for FR-002 and CHK033.
import type { SharedErrorCategory } from "./types";

/** Returns whether a shared category is eligible for retry. */
export function isEligibleRetryCategory(category: SharedErrorCategory): boolean {
  return category === "timeout" || category === "unavailable" || category === "throttled";
}

/**
 * Calculates bounded exponential back-off. With `jitterRatio` (0 to 1) the delay moves by up to that share
 * either way, so many callers do not retry at the same moment (IA-09). Without it the delay is exact.
 */
export function calculateRetryDelay(
  baseMilliseconds: number,
  attempt: number,
  jitterRatio?: number,
  random: () => number = Math.random,
): number {
  if (!Number.isFinite(baseMilliseconds) || baseMilliseconds <= 0) {
    throw new Error("Back-off must be greater than zero");
  }
  if (!Number.isInteger(attempt) || attempt < 1) {
    throw new Error("Retry attempt must be a positive integer");
  }
  const exact = baseMilliseconds * 2 ** attempt;
  if (jitterRatio === undefined) return exact;
  if (!Number.isFinite(jitterRatio) || jitterRatio < 0 || jitterRatio > 1) {
    throw new Error("Jitter ratio must be between 0 and 1");
  }
  // random() is 0 to 1; map it to -ratio to +ratio around the exact delay.
  return Math.round(exact * (1 + jitterRatio * (random() * 2 - 1)));
}

/** Parses Retry-After seconds or HTTP-date against the bounded back-off. */
export function parseRetryAfter(value: string | undefined, backOffMilliseconds: number): number {
  if (!value) return backOffMilliseconds;
  const seconds = Number(value);
  if (Number.isInteger(seconds) && seconds > 0) {
    return Math.max(seconds * 1000, backOffMilliseconds);
  }

  const retryTime = Date.parse(value);
  if (!Number.isFinite(retryTime)) return backOffMilliseconds;
  return Math.max(retryTime - Date.now(), backOffMilliseconds);
}

export interface RetryOptions {
  retryLimit: number;
  backOffMilliseconds: number;
  timeoutMilliseconds: number;
  isEligible?: (category: SharedErrorCategory) => boolean;
  retryAfterMilliseconds?: number;
  /** Optional random spread on the back-off, 0 to 1 (FR-023, SIM-CON-05). */
  jitterRatio?: number;
  /** Cuts one attempt off before the whole-call budget does (F-005, connector specification §6). */
  attemptTimeoutMilliseconds?: number;
  /** Adds up to half the wait on top of it, so callers do not retry in step. Off by default. */
  jitter?: boolean;
  /**
   * When on, a Retry-After longer than the time left ends the call as `throttled`
   * with the retry time, instead of waiting and timing out. Off by default (F-002).
   */
  throttledWhenRetryAfterExceedsBudget?: boolean;
}

/** Runs one operation repeatedly only for eligible shared failures. */
export async function retryConnectorCall<T>(
  operation: () => Promise<T>,
  options: RetryOptions,
): Promise<T> {
  let attempt = 0;
  const startedAt = Date.now();
  while (true) {
    try {
      const elapsed = Date.now() - startedAt;
      const remaining = options.timeoutMilliseconds - elapsed;
      if (remaining <= 0) throw createTimeoutFailure();
      const attemptLimit = Math.min(remaining, options.attemptTimeoutMilliseconds ?? remaining);
      return await withTimeout(operation, Math.max(1, Math.floor(attemptLimit)));
    } catch (error) {
      const category = getThrownErrorCategory(error);
      const isEligible = options.isEligible ?? isEligibleRetryCategory;
      if (!category || !isEligible(category)) throw error;
      attempt += 1;
      if (attempt > options.retryLimit) {
        throw category === "timeout" ? createTimeoutFailure() : error;
      }
      const retryAfter = getRetryAfterMilliseconds(error, options.retryAfterMilliseconds);
      const elapsed = Date.now() - startedAt;
      const remaining = options.timeoutMilliseconds - elapsed;
      if (remaining <= 0) {
        throw category === "timeout" ? createTimeoutFailure() : createOperationTimeoutFailure(error);
      }
      // Equal counts too: a wait that uses up all the time left can never reach a retry (F-013, T030).
      if (category === "throttled" && options.throttledWhenRetryAfterExceedsBudget && retryAfter >= remaining) {
        throw { category: "throttled", retryable: true, retryAfterMilliseconds: retryAfter };
      }
      const plainWait = Math.max(calculateRetryDelay(options.backOffMilliseconds, attempt, options.jitterRatio), retryAfter);
      const wait = options.jitter ? plainWait + Math.random() * plainWait * 0.5 : plainWait;
      const delay = Math.min(wait, remaining);
      await new Promise((resolve) => setTimeout(resolve, delay));
      if (Date.now() - startedAt >= options.timeoutMilliseconds) {
        throw category === "timeout" ? createTimeoutFailure() : createOperationTimeoutFailure(error);
      }
    }
  }
}

function createTimeoutFailure(): { category: "timeout"; retryable: true } {
  return { category: "timeout", retryable: true };
}

function createOperationTimeoutFailure(error: unknown): unknown {
  const category = getThrownErrorCategory(error);
  if (category === "timeout") return createTimeoutFailure();
  return createTimeoutFailure();
}

function getThrownErrorCategory(error: unknown): SharedErrorCategory | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const category = (error as { category?: unknown }).category;
  return typeof category === "string" && ["timeout", "unavailable", "throttled", "unauthorised", "forbidden", "not_found", "conflict", "bad_data", "duplicate"].includes(category)
    ? category as SharedErrorCategory
    : undefined;
}

function getRetryAfterMilliseconds(error: unknown, fallback?: number): number {
  if (typeof error === "object" && error !== null) {
    const value = error as {
      retryAfterMilliseconds?: unknown;
      retryAfterSeconds?: unknown;
      retryAfter?: unknown;
      headers?: { get?: (name: string) => string | null };
    };
    if (typeof value.retryAfterMilliseconds === "number") return value.retryAfterMilliseconds;
    if (typeof value.retryAfterSeconds === "number") return value.retryAfterSeconds * 1000;
    if (typeof value.retryAfter === "string") return parseRetryAfter(value.retryAfter, fallback ?? 0);
    if (typeof value.headers?.get === "function") {
      return parseRetryAfter(value.headers.get("Retry-After") ?? undefined, fallback ?? 0);
    }
  }
  return fallback ?? 0;
}

/** Applies a fixed timeout to one connector operation. */
export async function withTimeout<T>(
  operation: () => Promise<T>,
  timeoutMilliseconds: number,
): Promise<T> {
  if (!Number.isInteger(timeoutMilliseconds) || timeoutMilliseconds <= 0) {
    throw new Error("Connector timeout must be a positive integer");
  }
  let timeoutIdentifier: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timeoutIdentifier = setTimeout(() => reject(createTimeoutFailure()), timeoutMilliseconds);
  });
  try {
    return await Promise.race([operation(), timeout]);
  } catch (error) {
    const category = getThrownErrorCategory(error);
    if (category === "timeout") throw createTimeoutFailure();
    if (error instanceof Error && /timed?\s*out|timeout/i.test(error.message)) {
      throw createTimeoutFailure();
    }
    throw error;
  } finally {
    if (timeoutIdentifier) clearTimeout(timeoutIdentifier);
  }
}
