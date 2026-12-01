// The call to GET /api/me (FR-005). The user is "signed in" only when this returns a user (FR-003).
import type { BffClient, SignedInUser } from "../../../shared/api/bff-client";

export function getSignedInUser(bff: BffClient): Promise<SignedInUser> {
  return bff.getSignedInUser();
}
