// Shared success and failure results for FR-001 and FR-009.
import type { SharedErrorCategory } from "./types";

export const SHARED_ERROR_CATEGORIES: readonly SharedErrorCategory[] = [
  "unauthorised",
  "forbidden",
  "not_found",
  "conflict",
  "throttled",
  "unavailable",
  "timeout",
  "bad_data",
  "duplicate",
];

export interface ConnectorError {
  category: SharedErrorCategory;
  retryable: boolean;
  retryAfterMilliseconds?: number;
  omittedFieldNames?: string[];
  /** The field a bad_data refusal names, never its value. */
  fieldName?: string;
  /** The rule that refused the call, for example RS-01. */
  ruleId?: string;
  /** F-022: why a `refused` call was refused, one of the store's refusal reasons; set only with `refused`. */
  reason?: string;
}

export interface ConnectorSuccessResult<T> {
  status: "success";
  operation: string;
  value: T;
  durationMilliseconds: number;
  retryCount: number;
}

export interface ConnectorFailureResult {
  status: "failure";
  operation: string;
  error: ConnectorError;
  durationMilliseconds: number;
  retryCount: number;
}

export type ConnectorResult<T> = ConnectorSuccessResult<T> | ConnectorFailureResult;

/** Builds a successful caller-facing result. */
export function createSuccessResult<T>(input: {
  operation: string;
  value: T;
  durationMilliseconds?: number;
  retryCount?: number;
}): ConnectorSuccessResult<T> {
  return {
    status: "success",
    operation: input.operation,
    value: input.value,
    durationMilliseconds: input.durationMilliseconds ?? 0,
    retryCount: input.retryCount ?? 0,
  };
}

/** Builds a payload-free failure with a shared category. */
export function createFailureResult(input: {
  operation: string;
  category: SharedErrorCategory;
  durationMilliseconds: number;
  retryCount: number;
  retryAfterMilliseconds?: number;
  omittedFieldNames?: string[];
  fieldName?: string;
  ruleId?: string;
  reason?: string;
}): ConnectorFailureResult {
  return {
    status: "failure",
    operation: input.operation,
    error: {
      category: input.category,
      retryable: input.category === "timeout" || input.category === "unavailable" || input.category === "throttled",
      retryAfterMilliseconds: input.retryAfterMilliseconds,
      omittedFieldNames: input.omittedFieldNames,
      fieldName: input.fieldName,
      ruleId: input.ruleId,
      // The key is left out unless a reason is carried, so every earlier failure keeps its exact shape.
      ...(input.category === "refused" && input.reason ? { reason: input.reason } : {}),
    },
    durationMilliseconds: input.durationMilliseconds,
    retryCount: input.retryCount,
  };
}

/** Prevents the same replayed delivery from being processed twice. */
export function isDuplicateDelivery<T>(
  delivery: T,
  processedDeliveries: ReadonlySet<string>,
  deliveryIdentifier: string,
): boolean {
  void delivery;
  return processedDeliveries.has(deliveryIdentifier);
}
