// Shared error mapping for FR-001 and FR-002.
import type { SharedErrorCategory } from "./types";

/** Maps HTTP-style target status to one shared category. */
export function mapTargetStatusToErrorCategory(status: number): SharedErrorCategory {
  if (status === 401) return "unauthorised";
  if (status === 403) return "forbidden";
  if (status === 404) return "not_found";
  if (status === 409) return "conflict";
  if (status === 429) return "throttled";
  if (status === 408) return "timeout";
  if (status >= 500) return "unavailable";
  return "bad_data";
}
