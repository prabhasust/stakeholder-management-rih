// Turns an Outlook (Graph) calendar reply status into one of the shared categories, and carries a failure between the
// connector's inner steps (FR-013; the status table of contracts/outlook-ports.md). It reads the status only, never
// the error text, so nothing Graph sent can reach a log through a failure. A copy of the mail connector's table, with
// 410 added for an expired delta token.
import type { SharedErrorCategory } from "../shared/types";

export interface VendorReply {
  status: number;
  /** Header names in lower case. */
  headers: Record<string, string | string[] | undefined>;
}

/** A failure inside the connector: a plain object the connector turns into a ConnectorResult. */
export interface CalendarFailure {
  category: SharedErrorCategory;
  retryable: boolean;
  retryAfterMilliseconds?: number;
  /** The input a bad_data refusal names; never its value. */
  fieldName?: string;
  /** Why the call was refused, for example `opted_out` or `delta_expired`. */
  ruleId?: string;
}

const RETRYABLE: readonly SharedErrorCategory[] = ["timeout", "unavailable", "throttled"];

export function makeFailure(category: SharedErrorCategory, extra: Partial<CalendarFailure> = {}): CalendarFailure {
  return { category, retryable: RETRYABLE.includes(category), ...extra };
}

export function isFailure(value: unknown): value is CalendarFailure {
  return typeof value === "object" && value !== null && typeof (value as CalendarFailure).category === "string";
}

/** Anything thrown that is not a failure is unexpected content: it becomes bad_data, and its message is not kept. */
export function asFailure(error: unknown): CalendarFailure {
  return isFailure(error) ? error : makeFailure("bad_data");
}

/** The port contract's status table. Any status not listed is mapped by its class below. */
const CATEGORY_OF_STATUS: Readonly<Record<number, SharedErrorCategory>> = {
  400: "bad_data",
  401: "unauthorised",
  403: "forbidden",
  404: "not_found",
  // SyncStateNotFound: the delta token is no longer known (DEC-F017-20).
  410: "bad_data",
  429: "throttled",
};

/** The wait Graph asked for (`Retry-After`, in seconds), in milliseconds; undefined when it sent none. */
export function retryAfterOf(headers: VendorReply["headers"]): number | undefined {
  const sent = headers["retry-after"];
  const seconds = Number(Array.isArray(sent) ? sent[0] : sent);
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : undefined;
}

/** The failure a reply stands for, or undefined for a success (2xx). */
export function failureOfReply(reply: VendorReply): CalendarFailure | undefined {
  if (reply.status >= 200 && reply.status < 300) return undefined;
  const category = CATEGORY_OF_STATUS[reply.status] ?? (reply.status >= 500 ? "unavailable" : "bad_data");
  if (category === "throttled" || category === "unavailable") return makeFailure(category, { retryAfterMilliseconds: retryAfterOf(reply.headers) });
  // The contract's only 410 is the delta read's SyncStateNotFound: the caller re-reads the window (DEC-F017-20).
  if (reply.status === 410) return makeFailure(category, { ruleId: "delta_expired" });
  return makeFailure(category);
}
