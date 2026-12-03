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

// Each role is what the alias's callers do in the F-005 tests (Observed 2026-12-03, T031 (c)): 001 creates and archives,
// 002 edits another user's issue, 004 creates, edits and archives, 003 and 005 only read, 006 reads reference rows.
export const SEEDED_USER_ALIAS_PROFILES: readonly AliasProfile[] = [
  { aliasId: "SEED-USER-001", role: "se_lead", scopes: ["network"], clearance: { network: "sensitive" }, hubWideClearance: "sensitive", holdsColumnProfile: true },
  { aliasId: "SEED-USER-002", role: "se_lead", scopes: ["network"], clearance: { network: "restricted" }, hubWideClearance: "restricted", holdsColumnProfile: true },
  { aliasId: "SEED-USER-003", role: "engager", scopes: ["retail-facing"], clearance: { "retail-facing": "sensitive" }, hubWideClearance: "sensitive", holdsColumnProfile: true },
  { aliasId: "SEED-USER-004", role: "se_lead", scopes: ["network", "retail-facing"], clearance: { network: "restricted", "retail-facing": "restricted" }, hubWideClearance: "restricted", holdsColumnProfile: true },
  // executive is a business-view role outside access.columnProfileRoles that only reads (data-model sections 3, 5).
  { aliasId: "SEED-USER-005", role: "executive", scopes: ["network"], clearance: { network: "sensitive" }, hubWideClearance: "sensitive", holdsColumnProfile: false },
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
