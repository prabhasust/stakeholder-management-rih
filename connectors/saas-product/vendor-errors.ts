// What the product's replies mean in the shared error categories (CON-23.md "Errors"). A failure carries no body.
import { mapTargetStatusToErrorCategory } from "../shared/errors";
import { parseRetryAfter } from "../shared/retry";
import type { SharedErrorCategory } from "../shared/types";

export interface SaasFailure {
  category: SharedErrorCategory;
  retryAfterMilliseconds?: number;
  /** F-002's `ruleId`, used for this connector's detail codes, for example `too_many_pages`. */
  ruleId?: string;
  /** The field a refusal names, never its value. */
  fieldName?: string;
}

export function saasFailure(category: SharedErrorCategory, detail: Omit<SaasFailure, "category"> = {}): SaasFailure {
  return { category, ...detail };
}

export function failureForStatus(status: number, retryAfterHeader: string | undefined): SaasFailure {
  const category = mapTargetStatusToErrorCategory(status);
  if (category !== "throttled") return saasFailure(category);
  return saasFailure(category, { retryAfterMilliseconds: parseRetryAfter(retryAfterHeader, 0) });
}

export const replyNotContract = (): SaasFailure => saasFailure("bad_data", { ruleId: "reply_not_contract" });

/** Anything thrown that is not one of ours is a fault in reaching the product. */
export function asSaasFailure(error: unknown): SaasFailure {
  const isFailure = typeof error === "object" && error !== null && typeof (error as SaasFailure).category === "string";
  return isFailure ? error as SaasFailure : saasFailure("unavailable");
}
