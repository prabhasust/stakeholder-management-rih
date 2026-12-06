// T024 (T-GEN-01; FR-019, FR-020, FS-DM-09, SIM-DAT-04, SYN-SEED-02, NFR-SEC-A10): the seeded hub users come from
// the identity seed. After generation sys-001 holds the eight team groups and their memberships, and
// seeded-hub-users.json holds one entry per hub_user_active account plus the no_hub_group account, with the SIM 6.2
// numbers present and each alias profile matched by a seeded user. Every expected value is read from the seed.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildDirectory } from "../../data/synthetic/directory/generate-directory";
import {
  AliasNotMatched, accountCountsProblems, deriveSeededHubUsers, directoryRecordsOfItems, directoryRecordsOfSeed,
  hubWideClearanceOf, resolveSeededUserAliases, seededUserSetProblems, type SeededHubUserEntry,
} from "../../data/synthetic/derive-seeded-hub-users";
import { createAccessSettingValues, readSeededAccessSettings } from "../../data/synthetic/access-settings-seed";
import { SEEDED_USER_ALIAS_PROFILES, matchesAliasProfile } from "../../data/synthetic/seeded-user-aliases";
import type { MockSeed } from "../../data/synthetic/seed-access";
import { calendarOptInOf } from "../../data/synthetic/mail-calendar-forms";

const SEED_PATH = "data/synthetic/seeds/sys-001.json";
const RECORDS_SEED_PATH = "data/synthetic/seeds/sys-006.json";
const USERS_PATH = "data/synthetic/generated/seeded-hub-users.json";
const DIRECTORY_CONFIG = "data/synthetic/config/directory.json";

const identitySeed = (): MockSeed => JSON.parse(readFileSync(SEED_PATH, "utf8")) as MockSeed;
/** The seven access setting rows as the records seed holds them (T030). */
const seededSettings = () => readSeededAccessSettings(JSON.parse(readFileSync(RECORDS_SEED_PATH, "utf8")) as MockSeed);
const usersFile = () => JSON.parse(readFileSync(USERS_PATH, "utf8")) as { packVersion: string; accountCounts: { sim62: number; syn53: number; seeded: number }; seededHubUsers: SeededHubUserEntry[] };

const recordsOf = (kind: string) => identitySeed().records.filter((record) => record.itemKind === kind);
const accountsOfKind = (accountKind: string) => recordsOf("user").filter((record) => record.accountKind === accountKind);
const objectIdOf = (record: { realInterfaceForm: Record<string, unknown> }) => String(record.realInterfaceForm.id);
const groupIdsOf = (userId: string) => recordsOf("membership")
  .map((record) => record.realInterfaceForm as { groupObjectId: string; memberObjectId: string })
  .filter((link) => link.memberObjectId === userId).map((link) => link.groupObjectId);

interface AccessConfig {
  access: {
    scopeTeams: Array<{ groupKey: string; scope: string }>;
    owningTeams: Array<{ groupKey: string; scope: string; level: string }>;
  };
}
const accessConfig = () => (JSON.parse(readFileSync(DIRECTORY_CONFIG, "utf8")) as AccessConfig).access;

describe("T-GEN-01 sys-001 holds the eight team groups and their memberships", () => {
  it("holds two scope-team groups and six owning-team groups, one per (scope, level), each a hub group", () => {
    const settings = seededSettings();
    const scopeGroups = settings["identity.hubGroupScopes"];
    const owningGroups = settings["identity.hubGroupClearances"];
    expect(scopeGroups).toHaveLength(2);
    expect(owningGroups).toHaveLength(6);
    expect(new Set(scopeGroups.map((entry) => entry.scope))).toEqual(new Set(["network", "retail-facing"]));
    for (const scope of ["network", "retail-facing"]) for (const level of ["general", "sensitive", "restricted"]) {
      expect(owningGroups.filter((entry) => entry.scope === scope && entry.level === level), `${scope} ${level}`).toHaveLength(1);
    }
    const seededGroupIds = new Set(recordsOf("group").map(objectIdOf));
    for (const entry of [...scopeGroups, ...owningGroups]) expect(seededGroupIds.has(entry.groupId), entry.groupId).toBe(true);
    expect(new Set([...scopeGroups, ...owningGroups].map((entry) => entry.groupId)).size).toBe(8);
    expect(accessConfig().scopeTeams).toHaveLength(2);
    expect(accessConfig().owningTeams).toHaveLength(6);
  });

  it("gives every member of a team group a membership, and no Gov-Sim, leaver or no_hub_group account any", () => {
    const settings = seededSettings();
    const teamGroupIds = new Set([...settings["identity.hubGroupScopes"], ...settings["identity.hubGroupClearances"]].map((entry) => entry.groupId));
    const members = new Set(recordsOf("membership").map((record) => record.realInterfaceForm as { groupObjectId: string; memberObjectId: string })
      .filter((link) => teamGroupIds.has(link.groupObjectId)).map((link) => link.memberObjectId));
    expect(members.size).toBeGreaterThan(0);
    for (const kind of ["gov_sim_mailbox", "disabled_leaver", "no_hub_group"]) {
      for (const account of accountsOfKind(kind)) expect(members.has(objectIdOf(account)), `${kind} ${account.itemId}`).toBe(false);
    }
  });
});

describe("T-GEN-01 seeded-hub-users.json is one entry per hub account of sys-001", () => {
  it("holds exactly 44 entries: the 43 hub_user_active accounts and the 1 no_hub_group account", () => {
    const users = usersFile().seededHubUsers;
    const active = accountsOfKind("hub_user_active");
    const noGroup = accountsOfKind("no_hub_group");
    expect(active).toHaveLength(43);
    expect(noGroup).toHaveLength(1);
    expect(users).toHaveLength(44);
    expect(new Set(users.map((user) => user.hubUserId))).toEqual(new Set([...active, ...noGroup].map(objectIdOf)));
  });

  it("counts the 2 board report readers once: they are hub_user_active accounts, and a fixture listing them twice fails", () => {
    const users = usersFile().seededHubUsers;
    const readers = users.filter((user) => user.personaKey === "board-report-reader");
    expect(readers).toHaveLength(2);
    expect(seededUserSetProblems(users, identitySeed())).toEqual([]);
    const doubled = [...users, ...readers];
    expect(seededUserSetProblems(doubled, identitySeed())).toEqual(expect.arrayContaining([expect.stringContaining(readers[0].hubUserId)]));
  });

  it("holds no disabled_leaver and no Gov-Sim mailbox account", () => {
    const ids = new Set(usersFile().seededHubUsers.map((user) => user.hubUserId));
    for (const account of [...accountsOfKind("disabled_leaver"), ...accountsOfKind("gov_sim_mailbox")]) expect(ids.has(objectIdOf(account)), account.itemId).toBe(false);
    expect(accountsOfKind("gov_sim_mailbox")).toHaveLength(25);
  });

  it("gives each entry its sys-001 account id, its groups from the seed, team scopes only, per-scope clearance and simulated: true", () => {
    for (const user of usersFile().seededHubUsers) {
      expect(user.simulated, user.hubUserId).toBe(true);
      expect(user.groupIds.slice().sort(), user.hubUserId).toEqual(groupIdsOf(user.hubUserId).sort());
      for (const scope of user.scopes) expect(["network", "retail-facing"], user.hubUserId).toContain(scope);
      expect(Object.keys(user.clearance).sort(), user.hubUserId).toEqual(user.scopes.slice().sort());
      expect(typeof user.holdsColumnProfile, user.hubUserId).toBe("boolean");
      expect(typeof user.outsideSim62, user.hubUserId).toBe("boolean");
    }
  });

  it("is what the generator derives from sys-001 and the seeded settings, so nothing is written by hand", () => {
    const seed = identitySeed();
    // F-017 (DEC-F017-13) marks each engager's calendar opt-in in the written file, by its fixed rule; nothing else
    // is added, so the file is the derived users with that mark.
    const derived = deriveSeededHubUsers(directoryRecordsOfSeed(seed), seededSettings());
    const optIn = calendarOptInOf(derived);
    const marked = derived.map((user) => (optIn.has(user.hubUserId) ? { ...user, calendarOptIn: optIn.get(user.hubUserId) } : user));
    expect(usersFile().seededHubUsers).toEqual(marked);
  });
});

describe("T-GEN-01 the SIM 6.2 numbers are present (Story 5 scenario 1, decision D4)", () => {
  const sim = () => usersFile().seededHubUsers.filter((user) => !user.outsideSim62);
  const ofPersona = (personaKey: string) => sim().filter((user) => user.personaKey === personaKey);
  const only = (user: SeededHubUserEntry, scope: string) => user.scopes.length === 1 && user.scopes[0] === scope;
  const both = (user: SeededHubUserEntry) => user.scopes.includes("network") && user.scopes.includes("retail-facing");

  it("holds 39 accounts inside SIM 6.2, each persona at its count with its scopes", () => {
    expect(sim()).toHaveLength(39);
    const engagers = ofPersona("engager");
    expect(engagers).toHaveLength(20);
    expect(engagers.filter((user) => only(user, "network"))).toHaveLength(14);
    expect(engagers.filter((user) => only(user, "retail-facing"))).toHaveLength(6);
    expect(engagers.filter((user) => user.roles.includes("relationship_owner"))).toHaveLength(8);
    expect(ofPersona("strategy-and-engagement-lead").filter(both)).toHaveLength(2);
    expect(ofPersona("approver").filter((user) => only(user, "network"))).toHaveLength(2);
    const stewards = ofPersona("data-steward");
    expect(stewards.filter((user) => only(user, "network"))).toHaveLength(1);
    expect(stewards.filter((user) => only(user, "retail-facing"))).toHaveLength(1);
    expect(ofPersona("executive").filter(both)).toHaveLength(4);
    expect(ofPersona("board-report-reader")).toHaveLength(2);
    expect(ofPersona("hub-administrator")).toHaveLength(1);
    expect(ofPersona("compliance-reviewer")).toHaveLength(1);
    expect(ofPersona("ust-support-administrator").filter((user) => user.scopes.length === 0)).toHaveLength(2);
    expect(ofPersona("retail-side-probe-user").filter((user) => only(user, "retail-facing"))).toHaveLength(3);
  });

  it("marks every account beyond the SIM 6.2 numbers outsideSim62: true", () => {
    const outside = usersFile().seededHubUsers.filter((user) => user.outsideSim62);
    expect(outside).toHaveLength(44 - 39);
    const personaAccounts = recordsOf("user").filter((record) => record.personaKey);
    for (const user of outside) expect(personaAccounts.some((record) => objectIdOf(record) === user.hubUserId), user.hubUserId).toBe(false);
  });
});

describe("T-GEN-01 accountCounts (SC-017)", () => {
  it("is { sim62: 39, syn53: 45, seeded: 43 }: seeded counts the hub_user_active accounts only", () => {
    expect(usersFile().accountCounts).toEqual({ sim62: 39, syn53: 45, seeded: 43 });
    expect(accountCountsProblems(usersFile().accountCounts, identitySeed())).toEqual([]);
  });

  it("refuses a fixture whose seeded is 44 (the no_hub_group account is not counted)", () => {
    expect(accountCountsProblems({ sim62: 39, syn53: 45, seeded: 44 }, identitySeed())).toEqual(expect.arrayContaining([expect.stringContaining("seeded")]));
  });
});

describe("T-GEN-01 each owning-team group holds only users cleared to its level (Story 2 scenario 4)", () => {
  it("has as members only users whose clearance for the group's scope is the group's level", () => {
    const settings = seededSettings();
    const users = usersFile().seededHubUsers;
    for (const team of settings["identity.hubGroupClearances"]) {
      const members = users.filter((user) => user.groupIds.includes(team.groupId));
      expect(members.length, `${team.scope} ${team.level}`).toBeGreaterThan(0);
      for (const member of members) expect(member.clearance[team.scope], member.hubUserId).toBe(team.level);
    }
  });
});

describe("T-GEN-01 alias profiles (tasks feedback 6 item 3)", () => {
  it("has, for each of the six alias profiles, at least one seeded user that matches it", () => {
    const users = usersFile().seededHubUsers;
    for (const profile of SEEDED_USER_ALIAS_PROFILES) {
      const matching = users.filter((user) => matchesAliasProfile(user, profile));
      expect(matching.length, profile.aliasId).toBeGreaterThan(0);
      for (const user of matching) {
        expect(user.roles, profile.aliasId).toContain(profile.role);
        expect(hubWideClearanceOf(user), profile.aliasId).toBe(profile.hubWideClearance);
      }
    }
  });

  it("fails naming SEED-USER-005 for a fixture directory with no account for its profile (approver, network, sensitive, no column profile)", () => {
    const folder = mkdtempSync(join(tmpdir(), "srih-access-users-"));
    const config = JSON.parse(readFileSync(DIRECTORY_CONFIG, "utf8")) as { access: { placements: Array<{ personaKey?: string; accounts?: Array<{ clearance: Record<string, string> }> }> } };
    // The fixture clears the network approver to restricted, so no approver is cleared to network sensitive alone.
    const approvers = config.access.placements.find((placement) => placement.personaKey === "approver")!;
    for (const account of approvers.accounts ?? []) account.clearance = { network: "restricted" };
    const configPath = join(folder, "directory.json");
    writeFileSync(configPath, JSON.stringify(config));
    const directory = buildDirectory({
      fixedSeed: "2026-12-01", packId: "fixture", packVersion: "2.3.0", calendarAnchorT: "2026-12-01T00:00:00+11:00",
      excludedFullNames: new Set(), options: { configPath },
    });
    const settings = createAccessSettingValues(directory.groupIds, config.access as never);
    const users = deriveSeededHubUsers(directoryRecordsOfItems(directory.items), settings);
    expect(() => resolveSeededUserAliases(users)).toThrow(AliasNotMatched);
    expect(() => resolveSeededUserAliases(users)).toThrow(/SEED-USER-005/);
  });
});
