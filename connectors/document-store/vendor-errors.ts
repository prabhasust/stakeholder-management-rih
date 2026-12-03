// Turns a SharePoint (Graph) reply status into one of the nine shared categories (FR-009; the failure table of
// contracts/document-store-port.md). It reads the status only, never the error text. What a 404 or a 409 means for
// one operation (a folder check, an exactly-once store) is decided by the code that made the call.
import type { SharedErrorCategory } from "../shared/types";
import { makeFailure, type DocumentStoreFailure } from "./failure";

export interface VendorReply {
  status: number;
  /** Header names in lower case. */
  headers: Record<string, string | string[] | undefined>;
}

const CATEGORY_OF_STATUS: Readonly<Record<number, SharedErrorCategory>> = {
  400: "bad_data",
  401: "unauthorised",
  403: "forbidden",
  404: "not_found",
  409: "conflict",
  // A body over the simple-upload limit; the connector checks the size first, so this is a reply it did not expect.
  413: "bad_data",
  429: "throttled",
  502: "unavailable",
  503: "unavailable",
  504: "unavailable",
};

/** The wait SharePoint asked for (`Retry-After`, in seconds), in milliseconds; undefined when it sent none. */
export function retryAfterOf(headers: VendorReply["headers"]): number | undefined {
  const sent = headers["retry-after"];
  const seconds = Number(Array.isArray(sent) ? sent[0] : sent);
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : undefined;
}

/** The failure a reply stands for, or undefined for a success (2xx) or a redirect (3xx), which the caller follows. */
export function failureOfReply(reply: VendorReply): DocumentStoreFailure | undefined {
  if (reply.status >= 200 && reply.status < 400) return undefined;
  // Any other server error is the service being unavailable; any other client error is a request it could not read.
  const category = CATEGORY_OF_STATUS[reply.status] ?? (reply.status >= 500 ? "unavailable" : "bad_data");
  if (category === "throttled") return makeFailure(category, { retryAfterMilliseconds: retryAfterOf(reply.headers) });
  return makeFailure(category);
}
