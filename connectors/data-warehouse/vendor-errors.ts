// What a response of the warehouse means (contracts/data-warehouse.openapi.yaml; FR-011). The status alone decides: the
// reply's text is never read, so no vendor text can reach a log or a caller. A load is accepted with 202 and a status read
// answers 200; any other success status is an answer the hub cannot read.
import { categoryOfResponse, type WiderResponse } from "../shared/wider-backend";
import type { SharedErrorCategory } from "../shared/types";

export interface WarehouseFailure {
  category: SharedErrorCategory;
  retryAfterMilliseconds?: number;
}

/** The failure a response stands for, or undefined when it is the success status expected for this operation. */
export function warehouseFailureOf(response: WiderResponse, expectedStatus: 200 | 202): WarehouseFailure | undefined {
  const failure = categoryOfResponse(response);
  if (failure) return failure;
  return response.kind === "reply" && response.status === expectedStatus ? undefined : { category: "bad_data" };
}
