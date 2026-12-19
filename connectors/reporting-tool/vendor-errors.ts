// What a response of the reporting tool means (contracts/reporting-tool.openapi.yaml; FR-011). The status alone decides: the
// reply's text is never read, so no vendor text can reach a log or a caller. Both operations answer 200; any other success
// status is an answer the hub cannot read.
import { categoryOfResponse, type WiderResponse } from "../shared/wider-backend";
import type { SharedErrorCategory } from "../shared/types";

export interface ReportingFailure {
  category: SharedErrorCategory;
  retryAfterMilliseconds?: number;
}

/** The failure a response stands for, or undefined when it is the success status (200). */
export function reportingFailureOf(response: WiderResponse): ReportingFailure | undefined {
  const failure = categoryOfResponse(response);
  if (failure) return failure;
  return response.kind === "reply" && response.status === 200 ? undefined : { category: "bad_data" };
}
