// Turns a Teams (Graph) reply status into one of the shared categories (contracts/teams-ports.md, status map). It reads
// the status only, never the error text, so nothing Teams sent can reach a log through a failure.
import type { SharedErrorCategory } from "../shared/types";

export interface VendorReply {
  status: number;
  /** Header names in lower case. */
  headers: Record<string, string | string[] | undefined>;
}

/** A failure inside the connector: a plain object the connector turns into a ConnectorResult. */
export interface TeamsFailure {
  category: SharedErrorCategory;
  retryable: boolean;
  retryAfterMilliseconds?: number;
  /** The input a bad_data refusal names; never its value. */
  fieldName?: string;
}

const RETRYABLE: readonly SharedErrorCategory[] = ["timeout", "unavailable", "throttled"];

export function makeFailure(category: SharedErrorCategory, extra: Partial<TeamsFailure> = {}): TeamsFailure {
  return { category, retryable: RETRYABLE.includes(category), ...extra };
}

export function isFailure(value: unknown): value is TeamsFailure {
  return typeof value === "object" && value !== null && typeof (value as TeamsFailure).category === "string";
}

/** Anything thrown that is not a failure is unexpected: it becomes bad_data and its message is not kept. */
export function asFailure(error: unknown): TeamsFailure {
  return isFailure(error) ? error : makeFailure("bad_data");
}

const CATEGORY_OF_STATUS: Readonly<Record<number, SharedErrorCategory>> = {
  400: "bad_data",
  401: "unauthorised",
  403: "forbidden",
  404: "not_found",
  429: "throttled",
};

/** The wait Teams asked for (`Retry-After`, in seconds), in milliseconds; undefined when it sent none. */
export function retryAfterOf(headers: VendorReply["headers"]): number | undefined {
  const sent = headers["retry-after"];
  const seconds = Number(Array.isArray(sent) ? sent[0] : sent);
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : undefined;
}

/**
 * The failure a reply stands for, or undefined for the one success: 204. Any other 2xx is not what the contract says
 * Teams sends, so it is bad data and the send is not reported as sent.
 */
export function failureOfReply(reply: VendorReply): TeamsFailure | undefined {
  if (reply.status === 204) return undefined;
  const category = CATEGORY_OF_STATUS[reply.status] ?? (reply.status >= 500 ? "unavailable" : "bad_data");
  if (category === "throttled" || category === "unavailable") return makeFailure(category, { retryAfterMilliseconds: retryAfterOf(reply.headers) });
  return makeFailure(category);
}
