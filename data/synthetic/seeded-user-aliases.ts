// The six alias ids SEED-USER-001 to -006 (T031 (c); Decision, tasks feedback 5 item 1 and feedback 6 item 1). F-005's
// tests and scripts name these ids; each is kept as an alias, not a user. A profile here is a set of criteria: the
// generator resolves each alias to the lowest hub user id of a seeded user that matches it, so the user an alias names
// always comes from the identity seed (FR-019) and nothing here is a hand-written user.
import type { Sensitivity } from "./types";

type TeamScope = "network" | "retail-facing";

export interface AliasProfile {
  aliasId: string;
  /** The role the user's role set must include. */
  role: string;
  scopes: TeamScope[];
  clearance: Partial<Record<TeamScope, Sensitivity>>;
  hubWideClearance: Sensitivity;
  holdsColumnProfile: boolean;
}

/** What a seeded user must carry for a profile to match it (data-model section 11). */
export interface ProfileFacts {
  roles: readonly string[];
  scopes: readonly string[];
  clearance: Partial<Record<TeamScope, Sensitivity>>;
  holdsColumnProfile: boolean;
}

// What the alias's callers do in the F-005 tests (Observed 2026-12-03, T031 (c)): 001 creates and archives, 002 edits
// another user's issue, 004 creates, edits and archives, 003 and 005 only read, 006 reads reference rows. Those tests
// run against the records mock, which judges a role's `view` only (T046), so the role here needs `view` on business
// records and the column profile the alias's scopes and clearance call for.
// pr feedback 1 item A: the role is one that a SIM 6.2 account holds alone with exactly these scopes, so no account
// needs an extra role group (which would break F-010's shell-coverage test). SIM 6.2 places the two leads and the four
// executives in both scopes (T024), so 001 and 002 are network engagers and 005 is the network approver cleared to
// sensitive. The F-005 tests that write as 001 and 002 are judged by the mock, not by the role's write rights.
export const SEEDED_USER_ALIAS_PROFILES: readonly AliasProfile[] = [
  { aliasId: "SEED-USER-001", role: "engager", scopes: ["network"], clearance: { network: "sensitive" }, hubWideClearance: "sensitive", holdsColumnProfile: true },
  { aliasId: "SEED-USER-002", role: "engager", scopes: ["network"], clearance: { network: "restricted" }, hubWideClearance: "restricted", holdsColumnProfile: true },
  { aliasId: "SEED-USER-003", role: "engager", scopes: ["retail-facing"], clearance: { "retail-facing": "sensitive" }, hubWideClearance: "sensitive", holdsColumnProfile: true },
  { aliasId: "SEED-USER-004", role: "se_lead", scopes: ["network", "retail-facing"], clearance: { network: "restricted", "retail-facing": "restricted" }, hubWideClearance: "restricted", holdsColumnProfile: true },
  // approver is a business-view role outside access.columnProfileRoles that this alias uses only to read (data-model sections 3, 5).
  { aliasId: "SEED-USER-005", role: "approver", scopes: ["network"], clearance: { network: "sensitive" }, hubWideClearance: "sensitive", holdsColumnProfile: false },
  // support_admin is outside access.columnProfileRoles, so this alias holds no column profile (tasks feedback 6 item 1).
  { aliasId: "SEED-USER-006", role: "support_admin", scopes: [], clearance: {}, hubWideClearance: "general", holdsColumnProfile: false },
];

const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];

/** The highest per-scope clearance; `general` for a user with no team scope (data-model section 6). */
export function hubWideClearanceOfFacts(user: Pick<ProfileFacts, "clearance">): Sensitivity {
  const held = Object.values(user.clearance).filter((level): level is Sensitivity => level !== undefined);
  return held.reduce<Sensitivity>((highest, level) => (LEVELS.indexOf(level) > LEVELS.indexOf(highest) ? level : highest), "general");
}

const sameScopes = (first: readonly string[], second: readonly string[]) =>
  first.length === second.length && first.every((scope) => second.includes(scope));

/** A user matches a profile when its roles include the profile's role and the other four values are equal. */
export function matchesAliasProfile(user: ProfileFacts, profile: AliasProfile): boolean {
  return user.roles.includes(profile.role)
    && sameScopes(user.scopes, profile.scopes)
    && profile.scopes.every((scope) => user.clearance[scope] === profile.clearance[scope])
    && hubWideClearanceOfFacts(user) === profile.hubWideClearance
    && user.holdsColumnProfile === profile.holdsColumnProfile;
}
