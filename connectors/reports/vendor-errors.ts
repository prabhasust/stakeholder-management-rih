// What a response of the reporting service means (connector specification §7; contracts/reports-port.md "Result"). The
// vendor's error code and message are never read: the status alone decides, so no vendor text can reach a log or a
// viewer (DEC-F027-11).
import type { SharedErrorCategory } from "../shared/types";
import type { PowerBiResponse } from "./powerbi-client";

export interface VendorFailure {
  category: SharedErrorCategory;
  /** Whether one more attempt may help. */
  retried: boolean;
  /** The service's Retry-After text, in seconds or as an HTTP date. */
  retryAfter?: string;
}

const BY_STATUS: Readonly<Record<number, Omit<VendorFailure, "retryAfter">>> = {
  400: { category: "bad_data", retried: false },
  401: { category: "unauthorised", retried: false },
  403: { category: "forbidden", retried: false },
  404: { category: "not_found", retried: false },
  429: { category: "throttled", retried: true },
  500: { category: "unavailable", retried: false },
  502: { category: "unavailable", retried: true },
  503: { category: "unavailable", retried: true },
  504: { category: "unavailable", retried: true },
};

/** The failure a response stands for, or undefined for a 200, whose body is then checked against the contract. */
export function vendorFailureOf(response: PowerBiResponse): VendorFailure | undefined {
  if (response.kind === "timeout") return { category: "timeout", retried: true };
  // ASSUMPTION of the connector specification: a refused or reset connection is not retried.
  if (response.kind === "connection_failed") return { category: "unavailable", retried: false };
  // A reply over the size limit is refused whole; asking again would bring the same one.
  if (response.kind === "too_large") return { category: "bad_data", retried: false };
  if (response.status === 200) return undefined;
  // A status the specification does not name is a reply the hub cannot read.
  const failure = BY_STATUS[response.status] ?? { category: "bad_data" as const, retried: false };
  return failure.category === "throttled" ? { ...failure, retryAfter: response.headers["retry-after"] } : failure;
}
