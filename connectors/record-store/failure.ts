// The failure the connector's inner steps throw. It is a plain object with a shared category, the same
// shape `connectors/shared/retry.ts` reads, and `record-store-connector.ts` turns it into a ConnectorResult.
import type { SharedErrorCategory } from "../shared/types";

export interface ConnectorFailure {
  category: SharedErrorCategory;
  retryable: boolean;
  retryAfterMilliseconds?: number;
  /** The canonical field a bad_data refusal names; never its value. */
  fieldName?: string;
  /** The rule that refused the call, for example RS-04. */
  ruleId?: string;
  /** F-022: the refusal reason of a 409; set only when the category is `refused`. */
  reason?: string;
}

export function isConnectorFailure(value: unknown): value is ConnectorFailure {
  return typeof value === "object" && value !== null && typeof (value as ConnectorFailure).category === "string";
}

const RETRYABLE: readonly SharedErrorCategory[] = ["timeout", "unavailable", "throttled"];

export function makeFailure(category: SharedErrorCategory, extra: Partial<ConnectorFailure> = {}): ConnectorFailure {
  const { reason, ...rest } = extra;
  // A reason means something only for a refusal; for any other category it is dropped.
  return { category, retryable: RETRYABLE.includes(category), ...rest, ...(category === "refused" && reason ? { reason } : {}) };
}
