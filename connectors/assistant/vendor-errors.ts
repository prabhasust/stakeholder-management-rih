// Turns what the assistant answered into one of the port's failure categories (connector specification §7;
// contracts/assistant-port.md). It reads the status only, never the vendor's error text, which may hold anything.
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
