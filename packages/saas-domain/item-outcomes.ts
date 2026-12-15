// What a job tells F-012 about one item, and the one retry rule both SaaS jobs share (data-model §4.3, §5.4).
import type { ConnectorFailureResult } from "../../connectors/shared/result";
import type { SharedErrorCategory } from "../../connectors/shared/types";

/** F-012's `ItemOutcome`, declared here so this module imports no service. */
export type SaasItemOutcome =
  | { status: "done"; result: unknown; retries: number; omittedFieldNames: string[]; refusedRecipientCount: number }
  | { status: "waiting"; retries: number; omittedFieldNames: string[]; refusedRecipientCount: number }
  | { status: "failed"; category: SharedErrorCategory; retries: number; omittedFieldNames: string[]; refusedRecipientCount: number };

export const NOTHING_TO_REPORT = { omittedFieldNames: [], refusedRecipientCount: 0 };

/**
 * A failure worth another try waits for a later run until `retryLimit` runs have gone by; after that, and for any
 * other failure at once, the item is held aside for a person.
 */
export function outcomeOfFailure(failed: ConnectorFailureResult, attempts: number, retryLimit: number): SaasItemOutcome {
  const retries = failed.retryCount;
  if (failed.error.retryable && attempts < retryLimit) return { status: "waiting", retries, ...NOTHING_TO_REPORT };
  return { status: "failed", category: failed.error.category, retries, ...NOTHING_TO_REPORT };
}
