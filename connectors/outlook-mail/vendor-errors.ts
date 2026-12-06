// Turns an Outlook (Graph) reply status into one of the shared categories, and carries a failure between the
// connector's inner steps (FR-013; the status table of contracts/outlook-ports.md). It reads the status only, never
// the error text, so nothing Graph sent can reach a log through a failure.
import type { SharedErrorCategory } from "../shared/types";

export interface VendorReply {
  status: number;
  /** Header names in lower case. */
  headers: Record<string, string | string[] | undefined>;
}

/** A failure inside the connector: a plain object the connector turns into a ConnectorResult. */
export interface MailFailure {
  category: SharedErrorCategory;
  retryable: boolean;
  retryAfterMilliseconds?: number;
  /** The input a bad_data refusal names; never its value. */
  fieldName?: string;
  /** Why the call was refused, for example `not_read` or `attachment_too_large`. */
  ruleId?: string;
}

const RETRYABLE: readonly SharedErrorCategory[] = ["timeout", "unavailable", "throttled"];

export function makeFailure(category: SharedErrorCategory, extra: Partial<MailFailure> = {}): MailFailure {
  return { category, retryable: RETRYABLE.includes(category), ...extra };
}

export function isFailure(value: unknown): value is MailFailure {
  return typeof value === "object" && value !== null && typeof (value as MailFailure).category === "string";
}

/** Anything thrown that is not a failure is unexpected content: it becomes bad_data, and its message is not kept. */
export function asFailure(error: unknown): MailFailure {
  return isFailure(error) ? error : makeFailure("bad_data");
}

/** The port contract's status table. Any status not listed is mapped by its class below. */
const CATEGORY_OF_STATUS: Readonly<Record<number, SharedErrorCategory>> = {
  400: "bad_data",
  401: "unauthorised",
  403: "forbidden",
  404: "not_found",
  429: "throttled",
};

/** The wait Graph asked for (`Retry-After`, in seconds), in milliseconds; undefined when it sent none. */
export function retryAfterOf(headers: VendorReply["headers"]): number | undefined {
  const sent = headers["retry-after"];
  const seconds = Number(Array.isArray(sent) ? sent[0] : sent);
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : undefined;
}

/** The failure a reply stands for, or undefined for a success (2xx). */
export function failureOfReply(reply: VendorReply): MailFailure | undefined {
  if (reply.status >= 200 && reply.status < 300) return undefined;
  // Any server error is the service being unavailable; any other status the connector did not ask for is bad data.
  const category = CATEGORY_OF_STATUS[reply.status] ?? (reply.status >= 500 ? "unavailable" : "bad_data");
  if (category === "throttled" || category === "unavailable") return makeFailure(category, { retryAfterMilliseconds: retryAfterOf(reply.headers) });
  return makeFailure(category);
}
