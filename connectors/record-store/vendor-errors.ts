// Turns the store's replies into the shared failure categories (FR-004, FR-043; connector specification §7).
// It reads the status first. Only a 400 or 403 whose message starts `SRIH:<rule>:<column>` names a rule and a field.
import type { SharedErrorCategory } from "../shared/types";
import { refusalReasons } from "./contract";

export interface VendorReply {
  status: number;
  /** The parsed body, or undefined when the reply had none. */
  body: unknown;
  /** Header names in lower case. */
  headers: Record<string, string | string[] | undefined>;
}

export interface InterpretedFailure {
  category: SharedErrorCategory;
  ruleId?: string;
  fieldName?: string;
  retryAfterMilliseconds?: number;
  /** F-022: why a 409 refused the change; set only with category `refused`. */
  reason?: string;
}

const RULE_MARKER = /^SRIH:(RS-\d{2}):(\S+)/;
/** The column a 503 names when the store could not write the access log entry of its own step (F-006 RS-14). */
const ACCESS_LOG_ENTRY_COLUMN = "srih_accesslogentryid";
const CATEGORY_OF_STATUS: Record<number, SharedErrorCategory> = {
  400: "bad_data", 401: "unauthorised", 403: "forbidden", 404: "not_found", 412: "conflict", 429: "throttled",
};

function messageOf(body: unknown): string {
  const message = (body as { error?: { message?: unknown } } | undefined)?.error?.message;
  return typeof message === "string" ? message : "";
}

function retryAfterOf(headers: VendorReply["headers"]): number | undefined {
  const sent = headers["retry-after"];
  const seconds = Number(Array.isArray(sent) ? sent[0] : sent);
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : undefined;
}

/**
 * The failure a reply stands for, or nothing for a success. `fieldOfColumn` turns the store's column in a
 * refusal into the canonical field name; without it the refusal names the rule only.
 */
export function interpretVendorReply(
  reply: VendorReply,
  fieldOfColumn: (column: string) => string | undefined = () => undefined,
): InterpretedFailure | undefined {
  if (reply.status >= 200 && reply.status < 300) return undefined;
  // F-022: a 409 whose message is "SRIH:<rule>:<reason>" is a decision of a business rule, not a fault. A 409 without a
  // known reason is read as before (a conflict), so an unexpected message never becomes a refusal by accident.
  if (reply.status === 409) {
    const rule = RULE_MARKER.exec(messageOf(reply.body));
    const reason = rule?.[2];
    return rule && reason && refusalReasons().includes(reason) ? { category: "refused", ruleId: rule[1], reason } : { category: "conflict" };
  }
  const category = CATEGORY_OF_STATUS[reply.status] ?? "unavailable";
  if (category === "bad_data") {
    const rule = RULE_MARKER.exec(messageOf(reply.body));
    return rule ? { category, ruleId: rule[1], fieldName: fieldOfColumn(rule[2]) } : { category };
  }
  if (category === "forbidden") {
    // F-006: a 403 that names a hub rule (RS-14 scope change, RS-15 access log) is the hub's access rule refusing,
    // not a missing store privilege, so the caller gets not_allowed with the rule. A plain 403 stays forbidden.
    const rule = RULE_MARKER.exec(messageOf(reply.body));
    return rule ? { category: "not_allowed", ruleId: rule[1], fieldName: fieldOfColumn(rule[2]) } : { category };
  }
  if (category === "throttled") return { category, retryAfterMilliseconds: retryAfterOf(reply.headers) };
  // F-006: the scope-change action writes its access log entry inside its own step. A 503 that names the entry means
  // that write failed and the whole step was undone, so the hub tells the caller the log is down (FR-017).
  const rule = reply.status === 503 ? RULE_MARKER.exec(messageOf(reply.body)) : null;
  if (rule && rule[2] === ACCESS_LOG_ENTRY_COLUMN) return { category: "log_unavailable", ruleId: rule[1] };
  return { category };
}
