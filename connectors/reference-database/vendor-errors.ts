// What a response of the reference database means (contracts/reference-database.openapi.yaml; FR-011). The status decides. The one
// piece of a reply that is read is the Problem `type` of a 400, and only to tell `cursor_unknown` from any other 400: the type is a
// fixed name from the contract, so no vendor text can reach a log or a caller.
import { categoryOfResponse, jsonOf, type WiderResponse } from "../shared/wider-backend";
import type { SharedErrorCategory } from "../shared/types";

export const CURSOR_UNKNOWN_RULE = "CURSOR-UNKNOWN";
const CURSOR_UNKNOWN_TYPE = "urn:srih:mock:database:cursor_unknown";

export interface DatabaseFailure {
  category: SharedErrorCategory;
  ruleId?: string;
  retryAfterMilliseconds?: number;
}

/** The failure a response stands for, or undefined when it is the success status (200). */
export function databaseFailureOf(response: WiderResponse): DatabaseFailure | undefined {
  const failure = categoryOfResponse(response);
  if (failure) {
    if (response.kind === "reply" && response.status === 400 && (jsonOf(response) as { type?: unknown } | undefined)?.type === CURSOR_UNKNOWN_TYPE) {
      return { category: "bad_data", ruleId: CURSOR_UNKNOWN_RULE };
    }
    return failure;
  }
  return response.kind === "reply" && response.status === 200 ? undefined : { category: "bad_data" };
}
