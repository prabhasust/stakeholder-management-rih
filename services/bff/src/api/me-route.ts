// GET /api/me (FR-005, FR-006, NFR-SEC-A11, NFR-SEC-A12): the caller's own identity and groups.
// The reply is built from the validated token's claims only. It reads nothing else, so it cannot hold anything
// about another user, and it makes no directory call (FR-006).
import type { ServerResponse } from "node:http";
import { hubGroupsHeldBy } from "../auth/hub-groups";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { EnvironmentProfile } from "../config/environment-profile";

export interface SignedInUser {
  objectId: string;
  tenantId: string;
  displayName: string;
  userPrincipalName: string;
  groupIds: string[];
  hubGroupIds: string[];
  simulated: boolean;
}

/** `claims` has already passed every check, including holding at least one hub group. */
export function buildSignedInUser(claims: VerifiedClaims, profile: EnvironmentProfile): SignedInUser {
  const groupIds = claims.groups ?? [];
  return {
    objectId: claims.oid,
    tenantId: claims.tid,
    displayName: claims.name,
    userPrincipalName: claims.preferred_username,
    groupIds,
    hubGroupIds: hubGroupsHeldBy(groupIds, profile.identity.hubGroupIds),
    // The web app shows the SIMULATED DATA marker when this is true (FE-30).
    simulated: profile.mode === "simulated",
  };
}

export function sendSignedInUser(response: ServerResponse, user: SignedInUser, requestId: string): void {
  response.statusCode = 200;
  response.setHeader("content-type", "application/json");
  response.setHeader("x-request-id", requestId);
  // Identity is never kept by the browser or a proxy.
  response.setHeader("cache-control", "no-store");
  response.end(JSON.stringify(user));
}
