// How a step inside CON-22 says what happened, before it becomes the port's result (F-040 FR-006; data-model §1).
// A failure carries a shared category and, where the port defines one, a reason from the fixed list.
import type { SharedErrorCategory } from "../shared/types";

export interface Failure {
  ok: false;
  category: SharedErrorCategory;
  reason?: string;
  /** The field a bad_data refusal names, never its value. */
  fieldName?: string;
  retryAfterMilliseconds?: number;
  /** An earlier attempt of the same call got no reply, so it may already have acted. */
  afterNoReply?: boolean;
}

export type Outcome<T> = { ok: true; value: T } | Failure;

export const succeeded = <T>(value: T): Outcome<T> => ({ ok: true, value });

export const failed = (category: SharedErrorCategory, details: Omit<Failure, "ok" | "category"> = {}): Failure =>
  ({ ok: false, category, ...details });
