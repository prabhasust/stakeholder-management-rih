// The order of the backend's checks, in one place (FR-005, FR-007, FR-034, FR-037, NFR-SEC-A12, NFR-INT-10).
// The first failure ends the request, so a request is only ever judged by the earliest rule it breaks:
//   1 token present and well formed
//   2 mock-token guard, on the UNVERIFIED header and claim; it only ever refuses
//   3 signature, issuer and tenant, audience, times        (the verifier)
//   4 scope access_as_user
//   5 guest account
//   5a F-009: membership confirmed by the last directory read (confirmMembership); from here on the token's groups
//      are replaced by the confirmed groups, so every later step, and every route, sees what the directory says
//   6 hub group
//   9 hub role: the hub groups must grant at least one role (F-010, a board-reader account has none)
// (The F-004 plan numbers the steps above 1 to 8, with the verifier's checks counted separately.)
// The plan calls this function pure. It is async because step 3 is the verifier port, passed in; the steps
// around it are plain functions with no network, which is what the unit tests rely on.
import type { EnvironmentProfile } from "../config/environment-profile";
import type { HubRoleId } from "../../../../packages/navigation-catalogue";
import { confirmMembership, type MembershipDecision } from "../directory-access/confirm-membership";
import type { HubClock, MembershipRecord } from "../directory-access/membership-record";
import { checkHubGroups, hubGroupsHeldBy } from "./hub-groups";
import { rolesHeldBy } from "./hub-roles";
import {
  IdentityUnavailable,
  TokenRefused,
  type RefusalReason,
  type TokenVerifier,
  type UnverifiedToken,
  type VerifiedClaims,
} from "./token-verifier";

export type AuthOutcome =
  | { kind: "allowed"; claims: VerifiedClaims; roles: HubRoleId[] }
  // 503 is F-009's: membership that cannot be confirmed is "we can't confirm your access", never access (FR-010).
  | { kind: "refused"; reason: RefusalReason; status: 401 | 403 | 503 }
  | { kind: "unavailable" };

/**
 * F-009 (port §3): where the decision reads the membership record and the time. Required, so no caller can leave the
 * directory out of the decision: a backend with no membership confirms nobody.
 */
export interface MembershipSource {
  /** The record the pick-up holds now. */
  record: () => MembershipRecord;
  clock: HubClock;
  /** The profile's `directoryPickup.membershipMaxAgeMinutes`. */
  maxAgeMinutes: number;
}

/**
 * The outcome and, when the token was verified, the caller's object id (F-006, AM-13: a refusal after verification is
 * logged naming the user). Kept beside the outcome, not in it, so F-004's and F-010's outcome shape is unchanged.
 */
export interface AuthOutcomeWithCaller {
  outcome: AuthOutcome;
  verifiedObjectId?: string;
}

const REQUIRED_SCOPE = "access_as_user";
const MOCK_KEY_PREFIX = "MOCK-KEY-";

const refuse = (reason: RefusalReason, status: 401 | 403 | 503): AuthOutcome => ({ kind: "refused", reason, status });

/** A membership refusal as the backend's outcome: data-model §3 names the reason and the problem. */
function refusalOf(decision: Exclude<MembershipDecision, { kind: "confirmed" }>): AuthOutcome {
  return refuse(decision.reason, decision.problem === "identity_unavailable" ? 503 : 401);
}

/** Reads the token from `Authorization: Bearer <token>`. Undefined when there is none. */
function bearerToken(authorization: string | undefined): string | undefined {
  if (!authorization?.startsWith("Bearer ")) return undefined;
  const jwt = authorization.slice("Bearer ".length).trim();
  return jwt === "" ? undefined : jwt;
}

/**
 * Outside simulated mode a token that says it is a mock token is refused, whatever else is true of it.
 * It reads only what the token claims about itself, so it needs no key and gives the same answer whether
 * or not the issuer is reachable. It never accepts anything: a token it does not refuse is checked in full.
 */
export function looksLikeMockToken(unverified: UnverifiedToken): boolean {
  return (typeof unverified.header.kid === "string" && unverified.header.kid.startsWith(MOCK_KEY_PREFIX))
    || unverified.claims.simulated === true;
}

/** Steps 4 to 6 and 9, for a token the verifier has already accepted. */
export function decideAfterVerification(verified: VerifiedClaims, profile: EnvironmentProfile, membership: MembershipSource): AuthOutcome {
  // A token for a different service has the wrong audience, or the wrong scope for this one.
  if (!(verified.scp ?? "").split(" ").includes(REQUIRED_SCOPE)) return refuse("token_wrong_audience", 401);
  // A guest is refused before groups are read, so a guest is never judged by its groups (FR-037).
  if (verified.acct === 1) return refuse("guest_account", 403);

  // Step 5a (F-009): the groups the token claims count only where the last directory read agrees.
  const decision = confirmMembership(
    { oid: verified.oid, groups: verified.groups, iat: verified.iat },
    membership.record(),
    membership.clock.now(),
    { membershipMaxAgeMinutes: membership.maxAgeMinutes },
  );
  if (decision.kind === "refused") return refusalOf(decision);
  // With no groups claim F-004's own refusal applies below, so the absence is kept rather than made an empty list.
  const claims: VerifiedClaims = verified.groups === undefined ? verified : { ...verified, groups: [...decision.groups] };

  const hubGroups = checkHubGroups(claims.groups, profile.identity.hubGroupIds);
  if (hubGroups === "group_claim_missing") return refuse("group_claim_missing", 403);
  if (hubGroups === "no_hub_group") return refuse("no_hub_group", 403);
  // The caller holds a hub group (checked above), but a group such as the board-reader group grants no role.
  const roles = rolesHeldBy(hubGroupsHeldBy(claims.groups ?? [], profile.identity.hubGroupIds), profile.identity.hubGroupRoles);
  if (roles.length === 0) return refuse("no_hub_role", 403);
  return { kind: "allowed", claims, roles };
}

/** Decides one request from its Authorization header. */
export async function decideAuthOutcome(
  authorization: string | undefined,
  verifier: TokenVerifier,
  profile: EnvironmentProfile,
  membership: MembershipSource,
): Promise<AuthOutcome> {
  return (await decideAuthOutcomeWithCaller(authorization, verifier, profile, membership)).outcome;
}

/**
 * The same decision, also giving the object id of a caller whose token was verified, so F-006 can name a refused user
 * in the access log (AM-13). A caller whose token was never verified gets no object id: nothing it claims is trusted.
 */
export async function decideAuthOutcomeWithCaller(
  authorization: string | undefined,
  verifier: TokenVerifier,
  profile: EnvironmentProfile,
  membership: MembershipSource,
): Promise<AuthOutcomeWithCaller> {
  const steps = await verifiedClaimsOrOutcome(authorization, verifier, profile);
  if (steps.ended) return { outcome: steps.outcome };
  // The token is verified here, so its object id can name the refused user in F-006's access log.
  return { outcome: decideAfterVerification(steps.claims, profile, membership), verifiedObjectId: steps.claims.oid };
}

/**
 * Steps 1 to 3: the verified claims, or the outcome that ended the request before them. The two are kept apart by
 * `ended`, never by looking inside the claims, so no claim a token carries can be mistaken for an outcome.
 */
type EarlySteps = { ended: true; outcome: AuthOutcome } | { ended: false; claims: VerifiedClaims };

async function verifiedClaimsOrOutcome(
  authorization: string | undefined,
  verifier: TokenVerifier,
  profile: EnvironmentProfile,
): Promise<EarlySteps> {
  const end = (outcome: AuthOutcome): EarlySteps => ({ ended: true, outcome });
  const jwt = bearerToken(authorization);
  if (!jwt) return end(refuse("token_missing", 401));
  if (jwt.split(".").length !== 3) return end(refuse("token_malformed", 401));

  let unverified: UnverifiedToken;
  try {
    unverified = verifier.inspect(jwt);
  } catch {
    return end(refuse("token_malformed", 401));
  }
  if (profile.mode !== "simulated" && looksLikeMockToken(unverified)) return end(refuse("mock_token_refused", 401));

  try {
    return { ended: false, claims: await verifier.verify(jwt) };
  } catch (error) {
    if (error instanceof TokenRefused) return end(refuse(error.reason, 401));
    if (error instanceof IdentityUnavailable) return end({ kind: "unavailable" });
    throw error;
  }
}
