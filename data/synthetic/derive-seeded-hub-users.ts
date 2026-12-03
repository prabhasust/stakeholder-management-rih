// The seeded hub users (T031; FR-019, FR-020, FS-DM-09; data-model.md sections 6 and 11): one entry per account of the
// identity seed that is a hub user (every hub_user_active account) plus the no_hub_group account, each with its groups
// and the roles, scopes, clearances and column profile those groups give under the seeded access settings. Derived
// from sys-001 and the settings rows, never written by hand. Also: the account counts of decision D4 and the six alias
// ids of tasks feedback 5 item 1.
import type { MockSeed, MockSeedItem } from "./seed-access";
import type { AccessSettingValues } from "./access-settings-seed";
import { SEEDED_USER_ALIAS_PROFILES, hubWideClearanceOfFacts, matchesAliasProfile, type AliasProfile } from "./seeded-user-aliases";
import type { PackItem, Sensitivity } from "./types";

import type { SeededHubUserEntry } from "./seeded-users";

// The entry type lives with the loader that reads the file, so the loader imports nothing from here (no import cycle).
export type { SeededHubUserEntry };

type TeamScope = "network" | "retail-facing";

/** The counts of decision D4: SIM 6.2's 39, SYN 5.3's 45, and the hub_user_active accounts the seed holds. */
export interface AccountCounts { sim62: number; syn53: number; seeded: number }

export const SIM_62_ACCOUNTS = 39;
export const SYN_53_ACCOUNTS = 45;

/** A directory record in the one shape the derivation reads, from the seed file or from the in-memory directory. */
export interface DirectoryRecord {
  itemId: string;
  itemKind: "user" | "group" | "membership" | string;
  accountKind?: string;
  personaKey?: string | null;
  storylineRole?: string | null;
  form: Record<string, unknown>;
}

export function directoryRecordsOfSeed(seed: MockSeed): DirectoryRecord[] {
  return seed.records.filter((record: MockSeedItem) => record.itemKind === "user" || record.itemKind === "group" || record.itemKind === "membership")
    .map((record) => ({ itemId: record.itemId, itemKind: record.itemKind as string, accountKind: record.accountKind, personaKey: record.personaKey, storylineRole: record.storylineRole, form: record.realInterfaceForm }));
}

export function directoryRecordsOfItems(items: readonly PackItem[]): DirectoryRecord[] {
  return items.filter((item) => item.directory !== undefined)
    .map((item) => ({ itemId: item.itemId, itemKind: item.directory!.itemKind, accountKind: item.directory!.accountKind, personaKey: item.directory!.personaKey, storylineRole: item.directory!.storylineRole, form: item.realInterfaceForm }));
}

const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const ROLE_ORDER = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive", "hub_administrator", "compliance_reviewer", "support_admin"];
const HUB_ACCOUNT_KINDS = ["hub_user_active", "no_hub_group"];

const objectIdOf = (record: DirectoryRecord) => String(record.form.id);

/** The group ids each user is a member of, by user object id. */
function membershipsByUser(records: readonly DirectoryRecord[]): Map<string, string[]> {
  const byUser = new Map<string, string[]>();
  for (const record of records.filter((candidate) => candidate.itemKind === "membership")) {
    const link = record.form as { groupObjectId: string; memberObjectId: string };
    byUser.set(link.memberObjectId, [...(byUser.get(link.memberObjectId) ?? []), link.groupObjectId]);
  }
  return byUser;
}

/** What a set of token groups gives under the settings (data-model section 6), worked out by the generator's own code. */
export function accessOfGroups(groupIds: readonly string[], settings: AccessSettingValues): Pick<SeededHubUserEntry, "roles" | "scopes" | "clearance" | "holdsColumnProfile"> {
  const held = new Set(groupIds);
  const roleSet = new Set(settings["identity.hubGroupRoles"].filter((entry) => held.has(entry.groupId)).flatMap((entry) => entry.roles));
  const roles = ROLE_ORDER.filter((role) => roleSet.has(role));
  const scopeSet = new Set(settings["identity.hubGroupScopes"].filter((entry) => held.has(entry.groupId)).map((entry) => entry.scope));
  const scopes = (["network", "retail-facing"] as const).filter((scope) => scopeSet.has(scope));
  const clearance: Partial<Record<TeamScope, Sensitivity>> = {};
  for (const scope of scopes) {
    const levels = settings["identity.hubGroupClearances"].filter((entry) => held.has(entry.groupId) && entry.scope === scope).map((entry) => entry.level);
    // A scope with no clearance group gives no clearance; the scope is then kept out of the entry, as it opens nothing.
    if (levels.length > 0) clearance[scope] = levels.reduce((highest, level) => (LEVELS.indexOf(level) > LEVELS.indexOf(highest) ? level : highest));
  }
  return {
    roles,
    scopes: scopes.filter((scope) => clearance[scope] !== undefined),
    clearance,
    holdsColumnProfile: roles.some((role) => settings["access.columnProfileRoles"].includes(role)),
  };
}

/** The seeded hub users, in the seed's account order. */
export function deriveSeededHubUsers(records: readonly DirectoryRecord[], settings: AccessSettingValues): SeededHubUserEntry[] {
  const groupsOf = membershipsByUser(records);
  return records.filter((record) => record.itemKind === "user" && HUB_ACCOUNT_KINDS.includes(record.accountKind ?? ""))
    .map((record) => {
      const groupIds = [...(groupsOf.get(objectIdOf(record)) ?? [])];
      return {
        hubUserId: objectIdOf(record),
        personaKey: record.personaKey ?? record.storylineRole ?? "",
        groupIds,
        ...accessOfGroups(groupIds, settings),
        // An account of a SIM 6.2 persona is one of its 39; a storyline account is beyond them (decision D4).
        outsideSim62: !record.personaKey,
        simulated: true as const,
      };
    });
}

/** The highest per-scope clearance, or `general` with no team scope (data-model section 6). Not a field of the file. */
export function hubWideClearanceOf(user: Pick<SeededHubUserEntry, "clearance">): Sensitivity {
  return hubWideClearanceOfFacts(user);
}

export function accountCountsOf(identitySeed: MockSeed): AccountCounts {
  const active = identitySeed.records.filter((record) => record.itemKind === "user" && record.accountKind === "hub_user_active");
  return { sim62: SIM_62_ACCOUNTS, syn53: SYN_53_ACCOUNTS, seeded: active.length };
}

/** What is wrong with a set of counts, each problem named; empty when it is right (SC-017). */
export function accountCountsProblems(counts: AccountCounts, identitySeed: MockSeed): string[] {
  const expected = accountCountsOf(identitySeed);
  return (Object.keys(expected) as Array<keyof AccountCounts>)
    .filter((key) => counts[key] !== expected[key])
    .map((key) => `accountCounts.${key} is ${counts[key]}, the seed gives ${expected[key]}`);
}

/** What is wrong with a seeded user set against the identity seed: a user listed twice, missing or not a hub account. */
export function seededUserSetProblems(users: readonly SeededHubUserEntry[], identitySeed: MockSeed): string[] {
  const hubAccounts = identitySeed.records.filter((record) => record.itemKind === "user" && HUB_ACCOUNT_KINDS.includes(record.accountKind ?? ""));
  const expectedIds = new Set(hubAccounts.map((record) => String(record.realInterfaceForm.id)));
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const user of users) {
    if (seen.has(user.hubUserId)) problems.push(`listed twice ${user.hubUserId}`);
    seen.add(user.hubUserId);
    if (!expectedIds.has(user.hubUserId)) problems.push(`not a hub account of sys-001 ${user.hubUserId}`);
  }
  for (const id of expectedIds) if (!seen.has(id)) problems.push(`missing ${id}`);
  return problems;
}

/** Raised when no seeded user matches an alias profile; the profile is not relaxed and the seed is not changed. */
export class AliasNotMatched extends Error {
  constructor(public readonly aliasId: string) {
    super(`No seeded hub user matches the profile of ${aliasId}`);
    this.name = "AliasNotMatched";
  }
}

/** Each alias's hub user: the lowest hub user id of a seeded user that matches its profile (data-model section 11). */
export function resolveSeededUserAliases(users: readonly SeededHubUserEntry[], profiles: readonly AliasProfile[] = SEEDED_USER_ALIAS_PROFILES): Array<{ aliasId: string; hubUserId: string }> {
  return profiles.map((profile) => {
    const matching = users.filter((user) => matchesAliasProfile(user, profile)).map((user) => user.hubUserId).sort();
    if (matching.length === 0) throw new AliasNotMatched(profile.aliasId);
    return { aliasId: profile.aliasId, hubUserId: matching[0] };
  });
}
