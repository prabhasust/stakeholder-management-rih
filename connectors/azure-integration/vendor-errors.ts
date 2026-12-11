// What each status of the service means to a caller (F-040 FR-006; port contract "Case table"). A status the
// contract does not declare, a redirect included, is `unavailable`.
import { parseRetryAfter } from "../shared/retry";
import type { SharedErrorCategory } from "../shared/types";
import { failed, type Failure } from "./outcome";

const CATEGORY_OF_STATUS: Record<number, SharedErrorCategory> = {
  400: "bad_data",
  401: "unauthorised",
  403: "forbidden",
  404: "not_found",
  410: "conflict",
  413: "bad_data",
  429: "throttled",
};

export function failureOfStatus(status: number, retryAfterHeader?: string): Failure {
  const category = CATEGORY_OF_STATUS[status] ?? "unavailable";
  return failed(category, {
    // The service answers 410 when the lock on a message is no longer the caller's.
    reason: status === 410 ? "lock_lost" : undefined,
    retryAfterMilliseconds: status === 429 && retryAfterHeader ? parseRetryAfter(retryAfterHeader, 0) : undefined,
  });
}
