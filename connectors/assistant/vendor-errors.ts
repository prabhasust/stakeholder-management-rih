// Turns what the assistant answered into one of the port's failure categories (connector specification §7;
// contracts/assistant-port.md). It reads the status and Retry-After only, never the vendor's error text, which may
// hold anything. T032 adds the retry flag: which failures are worth one more try.
import type { ConversationResponse } from "./conversation-client";
import type { AssistantFailureCategory } from "./port";

const CATEGORY_OF_STATUS: Readonly<Record<number, AssistantFailureCategory>> = {
  400: "bad_data",
  401: "unauthorised",
  403: "forbidden",
  // A missing agent or conversation: asking again does not help (IA-09).
  404: "unavailable",
  429: "throttled",
  500: "unavailable",
  502: "unavailable",
  503: "unavailable",
  504: "unavailable",
};

/**
 * The statuses asking again may help (connector specification §7; DEC-F019-15). A 404 or 500 is not among them:
 * a missing agent or a server fault comes back the same, and only adds load (IA-09).
 */
const RETRIED_STATUSES: ReadonlySet<number> = new Set([429, 502, 503, 504]);

/** A failed response: its category, whether one retry in a new conversation is allowed, and any Retry-After text. */
export interface VendorFailure {
  category: AssistantFailureCategory;
  retried: boolean;
  /** The Retry-After header as sent (seconds or an HTTP date); read by F-002's `parseRetryAfter`. */
  retryAfter?: string;
}

/** The failure a response stands for, with the retry flag; undefined for a 2xx reply, which the caller reads. */
export function vendorFailureOf(response: ConversationResponse): VendorFailure | undefined {
  const category = failureCategoryOf(response);
  if (!category) return undefined;
  // Only time-outs and the four statuses above are retried; a refused connection is not (Assumption, T021).
  if (response.kind === "timeout") return { category, retried: true };
  if (response.kind === "connection_failed") return { category, retried: false };
  return { category, retried: RETRIED_STATUSES.has(response.status), retryAfter: response.headers["retry-after"] };
}

/** The failure a response stands for, or undefined for a 2xx reply, which the caller reads. */
export function failureCategoryOf(response: ConversationResponse): AssistantFailureCategory | undefined {
  if (response.kind === "timeout") return "timeout";
  // Connection refused or reset (Assumption, most restrictive: not retried).
  if (response.kind === "connection_failed") return "unavailable";
  if (response.status >= 200 && response.status < 300) return undefined;
  // Any other server error is the assistant being unavailable; anything else (a redirect included) is a reply the
  // hub cannot read.
  return CATEGORY_OF_STATUS[response.status] ?? (response.status >= 500 ? "unavailable" : "bad_data");
}
