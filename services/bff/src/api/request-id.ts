// Request identifier handling (FR-005, FR-011, FR-017). The identifier is settled first, so every reply carries
// one, 400 and 429 included. A valid one from the caller is reused; an absent one is replaced; an invalid one is
// replaced and never echoed, and the request is refused.
import { createRequestContext } from "../../../../connectors/shared/request-context";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export interface ResolvedRequestId {
  requestId: string;
  /** True when the caller sent a value that is not a UUID v4. */
  invalid: boolean;
}

export function resolveRequestId(header: string | string[] | undefined): ResolvedRequestId {
  if (header === undefined) return { requestId: createRequestContext().requestIdentifier, invalid: false };
  if (typeof header === "string" && UUID_V4.test(header)) return { requestId: header, invalid: false };
  return { requestId: createRequestContext().requestIdentifier, invalid: true };
}
