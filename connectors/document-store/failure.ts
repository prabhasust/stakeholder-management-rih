// How the document store connector's inner steps report a failure. It is a plain object with one of the nine shared
// categories (the shape `connectors/shared/retry.ts` reads); `document-store-connector.ts` turns it into a
// ConnectorResult. It carries no text from SharePoint, so nothing the target sent can reach a log through it.
import type { SharedErrorCategory } from "../shared/types";
import type { DocumentStoreErrorDetails } from "./port";

export interface DocumentStoreFailure {
  category: SharedErrorCategory;
  retryable: boolean;
  retryAfterMilliseconds?: number;
  /** The field a bad_data refusal names; never its value. */
  fieldName?: string;
  /** The reason of a refusal, or the incomplete move (port contract). */
  details?: DocumentStoreErrorDetails;
}

const RETRYABLE: readonly SharedErrorCategory[] = ["timeout", "unavailable", "throttled"];

export function makeFailure(category: SharedErrorCategory, extra: Partial<DocumentStoreFailure> = {}): DocumentStoreFailure {
  return { category, retryable: RETRYABLE.includes(category), ...extra };
}

export function isFailure(value: unknown): value is DocumentStoreFailure {
  return typeof value === "object" && value !== null && typeof (value as DocumentStoreFailure).category === "string";
}

/** Anything thrown that is not a failure is unexpected content: it becomes bad_data, and its message is not kept. */
export function asFailure(error: unknown): DocumentStoreFailure {
  if (isFailure(error)) return makeFailure(error.category, { retryAfterMilliseconds: error.retryAfterMilliseconds, fieldName: error.fieldName, details: error.details });
  return makeFailure("bad_data");
}
