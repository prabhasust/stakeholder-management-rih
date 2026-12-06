// The membership confirmation (FR-001 to FR-007, FR-010; data-model §3; ADR-001). Asked on every request after the
// token is verified, before any group is used. It turns the token's groups into the confirmed groups: the token's
// groups that the last directory read also holds. This is the only place that does so, so every decision after it
// (hub group, roles, F-006 access, documents, job control) sees the same groups (constitution P7).
// Pure: the record, the claims and the time come in; nothing is read or written.
import type { DirectoryPickupSettings } from "./pickup-settings";
import type { MembershipEntry, MembershipRecord } from "./membership-record";

export type MembershipDecision =
  | { kind: "confirmed"; groups: readonly string[] }
  | { kind: "refused"; problem: "identity_unavailable"; reason: "membership_unconfirmed" }
  | { kind: "refused"; problem: "not_signed_in"; reason: "account_disabled" }
  | { kind: "refused"; problem: "not_signed_in"; reason: "token_predates_change" };

/** The token claims the rule reads. `iat` is in seconds since 1970, as JWT writes it. */
export interface MembershipClaims {
  oid: string;
  groups: readonly string[] | undefined;
  iat: number | undefined;
}

const MILLISECONDS_PER_MINUTE = 60_000;

/** Rule 1: membership read this long ago, or never, confirms nothing (FR-010: "within the last hour"). */
function isTooOld(record: MembershipRecord, now: Date, maxAgeMinutes: number): boolean {
  if (record.readAt === undefined) return true;
  return now.getTime() - record.readAt.getTime() >= maxAgeMinutes * MILLISECONDS_PER_MINUTE;
}

/**
 * Rule 4: the record holds a group the token lacks, and that membership was read after the token was issued. The
 * token is older than the gain, so it is asked to refresh once and the new token carries the group (FR-004).
 */
function hasGainAfterToken(entry: MembershipEntry, tokenGroups: readonly string[], issuedAtSeconds: number): boolean {
  const issuedAt = issuedAtSeconds * 1000;
  return [...entry.groupIds].some((groupId) =>
    !tokenGroups.includes(groupId) && (entry.groupSeenAt.get(groupId)?.getTime() ?? 0) > issuedAt);
}

/** data-model §3, rules 1 to 5, in that order. The first rule that applies decides. */
export function confirmMembership(
  claims: MembershipClaims,
  record: MembershipRecord,
  now: Date,
  settings: Pick<DirectoryPickupSettings, "membershipMaxAgeMinutes">,
): MembershipDecision {
  if (isTooOld(record, now, settings.membershipMaxAgeMinutes)) {
    return { kind: "refused", problem: "identity_unavailable", reason: "membership_unconfirmed" };
  }

  const entry = record.entries.get(claims.oid);
  // Rule 2: a disabled account is not signed in, even with a valid token (FR-003), and even with no group left.
  if (entry && !entry.accountEnabled) return { kind: "refused", problem: "not_signed_in", reason: "account_disabled" };

  // Rule 3: only groups both the token and the directory hold. No entry means no confirmed group (FR-002).
  const tokenGroups = claims.groups ?? [];
  const confirmedGroups = entry ? tokenGroups.filter((groupId) => entry.groupIds.has(groupId)) : [];

  // Rule 4 needs both times. With no `iat` the gain simply waits for a new token: nothing is widened. With no groups
  // claim F-004's own refusal (group_claim_missing) applies, so it is not turned into a refresh request.
  if (entry && claims.iat !== undefined && claims.groups !== undefined && hasGainAfterToken(entry, tokenGroups, claims.iat)) {
    return { kind: "refused", problem: "not_signed_in", reason: "token_predates_change" };
  }
  return { kind: "confirmed", groups: confirmedGroups };
}

/**
 * F-014 (FR-015): the groups of another hub user, for the check that a named owner may open a stakeholder. They are
 * the groups the last directory read saw, while the account is enabled; for anyone the read did not see, or whose
 * account is disabled, nothing (fail closed). Only this folder reads the record, so the register asks here and never
 * holds the record itself (privacy threat P-01).
 */
export function groupsOfNamedUser(record: MembershipRecord, hubUserId: string): readonly string[] | undefined {
  const entry = record.entries.get(hubUserId);
  return entry !== undefined && entry.accountEnabled ? [...entry.groupIds] : undefined;
}
