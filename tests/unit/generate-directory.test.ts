// T106 (FR-024 to FR-026, FR-029, FR-030, FR-034, FR-036, SIM-DAT-04, SIM-DAT-11, SYN-SEED-01, SYN-SEED-02, SYN-SEED-05,
// SYN-CHK-15, SYN-CHK-16, SYN-CHK-19, SYN-PRN-07; SC-004, SC-005): the directory records the generator makes.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { DirectoryStopped } from "../../data/synthetic/directory/directory-labels";
import type { PackItem } from "../../data/synthetic/types";
import { DIRECTORY_CONFIG, buildWithLog, builtDirectoryPack, identitySeedOf, temporaryFolder } from "../helpers/directory-build";

const directoryItems = (): PackItem[] => builtDirectoryPack().pack.items.filter((item) => item.kind === "directory");
const users = () => directoryItems().filter((item) => item.directory?.itemKind === "user");
const graph = (item: PackItem) => item.realInterfaceForm as { id: string; displayName: string; givenName: string; surname: string; userPrincipalName: string; mail: string };
const config = JSON.parse(readFileSync(DIRECTORY_CONFIG, "utf8")) as {
  personas: Array<{ personaKey: string; accounts: number }>;
  storylineAccounts: Array<{ roleKey: string }>;
};

describe("the directory records", () => {
  it("is the same on two builds from the same pack and configuration", () => {
    const again = buildWithLog({});
    expect(canonicalJson(again.pack.items.filter((item) => item.kind === "directory"))).toBe(canonicalJson(directoryItems()));
    expect(canonicalJson(identitySeedOf(again))).toBe(canonicalJson(identitySeedOf(builtDirectoryPack())));
  });

  it("holds 45 users in evo-sim and 25 in gov-sim", () => {
    expect(users().filter((item) => item.directory?.tenantKey === "evo-sim")).toHaveLength(45);
    expect(users().filter((item) => item.directory?.tenantKey === "gov-sim")).toHaveLength(25);
  });

  it("holds at least one no_hub_group account and exactly one disabled_leaver", () => {
    const kinds = users().map((item) => item.directory?.accountKind);
    expect(kinds.filter((kind) => kind === "no_hub_group").length).toBeGreaterThanOrEqual(1);
    expect(kinds.filter((kind) => kind === "disabled_leaver")).toHaveLength(1);
    expect(kinds.filter((kind) => kind === "gov_sim_mailbox")).toHaveLength(25);
  });

  it("gives every SIM 6.2 persona a hub_user_active account, and 39 persona accounts in all", () => {
    const personaAccounts = users().filter((item) => item.directory?.personaKey);
    expect(personaAccounts).toHaveLength(config.personas.reduce((sum, persona) => sum + persona.accounts, 0));
    expect(personaAccounts).toHaveLength(39);
    for (const persona of config.personas.filter((candidate) => candidate.accounts > 0)) {
      const active = personaAccounts.filter((item) => item.directory?.personaKey === persona.personaKey && item.directory.accountKind === "hub_user_active");
      expect(active.length, persona.personaKey).toBeGreaterThanOrEqual(1);
    }
  });

  it("makes the six storyline accounts the SYN 5.3 characters that are not personas", () => {
    const storyline = users().filter((item) => item.directory?.storylineRole);
    expect(storyline.map((item) => item.directory?.storylineRole)).toEqual(config.storylineAccounts.map((account) => account.roleKey));
    expect(storyline.map((item) => item.directory?.storylineRole)).toHaveLength(6);
  });

  it("makes the new starter active with a hub group, and gives the leave and join dates as offsets of -45 and -30 days", () => {
    const starter = users().find((item) => item.directory?.storylineRole === "new-starter");
    const leaver = users().find((item) => item.directory?.storylineRole === "major-projects-lead");
    expect(starter?.directory).toMatchObject({ accountKind: "hub_user_active", joinedOffsetDays: -30 });
    expect(leaver?.directory).toMatchObject({ accountKind: "disabled_leaver", leftOffsetDays: -45 });
    expect((starter?.realInterfaceForm as { accountEnabled: boolean }).accountEnabled).toBe(true);
    expect((leaver?.realInterfaceForm as { accountEnabled: boolean }).accountEnabled).toBe(false);
    const memberships = directoryItems().filter((item) => item.directory?.itemKind === "membership").map((item) => item.realInterfaceForm as { memberObjectId: string; groupObjectId: string });
    const hubGroups = new Set(directoryItems().filter((item) => item.directory?.itemKind === "group" && !String(graph(item).displayName).endsWith("Others")).map((item) => graph(item).id));
    expect(memberships.some((link) => link.memberObjectId === graph(starter as PackItem).id && hubGroups.has(link.groupObjectId))).toBe(true);
  });

  it("puts every Evo-Sim account in the non-hub group, the eight relationship owners in their own hub group too, and no Gov-Sim account in any group", () => {
    const memberships = directoryItems().filter((item) => item.directory?.itemKind === "membership").map((item) => item.realInterfaceForm as { groupObjectId: string; memberObjectId: string });
    const groupNamed = (name: string) => graph(directoryItems().find((item) => item.directory?.itemKind === "group" && graph(item).displayName === name) as PackItem).id;
    const holders = (groupId: string) => memberships.filter((link) => link.groupObjectId === groupId).map((link) => link.memberObjectId);
    const evoIds = users().filter((item) => item.directory?.tenantKey === "evo-sim").map((item) => graph(item).id);
    const govIds = users().filter((item) => item.directory?.tenantKey === "gov-sim").map((item) => graph(item).id);
    expect(holders(groupNamed("SIM Others")).sort()).toEqual(evoIds.slice().sort());
    // F-010 (DG-04): the storyline regulatory manager moves from the engager group to this one, so this group holds one more and the engager group one fewer.
    expect(holders(groupNamed("SIM Relationship owner (also engagers)"))).toHaveLength(8 + 1);
    expect(holders(groupNamed("SIM Engager"))).toHaveLength(20 + 5 - 1);
    expect(memberships.filter((link) => govIds.includes(link.memberObjectId))).toEqual([]);
  });

  it("gives every item its scope, sensitivity, responsible person and permitted viewers, and refuses an item that lacks one", () => {
    for (const item of directoryItems()) {
      expect(item.scope).toMatch(/^directory:(evo|gov)-sim$/);
      expect(["general", "sensitive", "restricted"]).toContain(item.sensitivity);
      expect(item.permittedViewers.length).toBeGreaterThan(0);
    }
    for (const record of identitySeedOf(builtDirectoryPack()).records) {
      expect(record.responsiblePersonId, record.itemId).toBeTruthy();
      expect(record.permittedViewers.length, record.itemId).toBeGreaterThan(0);
    }
    // A configuration that would leave an item without a viewer cannot be built: the check stops the generator.
    const folder = temporaryFolder();
    const broken = join(folder, "directory.json");
    writeFileSync(broken, JSON.stringify({ ...JSON.parse(readFileSync(DIRECTORY_CONFIG, "utf8")), responsiblePersonId: "", permittedViewers: [] }));
    expect(() => buildWithLog({ configPath: broken })).toThrow(DirectoryStopped);
  });

  it("puts no item in the seed that is not in the pack, except the two fault fixtures and no more", () => {
    const seed = identitySeedOf(builtDirectoryPack());
    const packIds = new Set(builtDirectoryPack().pack.items.filter((item) => item.seedTargets.includes("SYS-001")).map((item) => item.itemId));
    const outside = seed.records.filter((record) => !packIds.has(record.itemId)).map((record) => record.itemId);
    expect(outside.sort()).toEqual(["FAULT-SYS-001-DUPLICATE", "FAULT-SYS-001-MALFORMED"]);
    expect(seed.records.length).toBe(packIds.size + 2);
  });

  it("gives the real-interface form and the seed form the same values", () => {
    for (const record of identitySeedOf(builtDirectoryPack()).records.filter((candidate) => String(candidate.itemId).startsWith("DIR-"))) {
      expect(record.realInterfaceForm, record.itemId).toEqual(record.mockSeedForm);
    }
  });

  it("uses each user principal name and mail address once across both tenants, and each given and family name pair once", () => {
    const forms = users().map(graph);
    expect(new Set(forms.map((form) => form.userPrincipalName)).size).toBe(70);
    expect(new Set(forms.map((form) => form.mail)).size).toBe(70);
    expect(new Set(forms.map((form) => `${form.givenName} ${form.surname}`)).size).toBe(70);
    expect(new Set(forms.map((form) => form.id)).size).toBe(70);
  });

  it("stops when a count would be wrong, and names the failed check", () => {
    const broken = join(temporaryFolder(), "directory.json");
    const original = JSON.parse(readFileSync(DIRECTORY_CONFIG, "utf8")) as { personas: Array<{ personaKey: string; accounts: number }> };
    original.personas[0].accounts = 19;
    writeFileSync(broken, JSON.stringify(original));
    expect(() => buildWithLog({ configPath: broken })).toThrow(/DIR-CHK-01/);
  });
});

// F-010 FR-026, DG-03, DG-04, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06: the seed gives every role its own account and the shell its answers.
describe("the directory for the shell (F-010)", () => {
  const identity = () => builtDirectoryPack().directory.answerKey.entries;
  const userRecords = () => identitySeedOf(builtDirectoryPack()).records.filter((record) => record.itemKind === "user");
  const outcomeOf = (itemId: string) => identity().find((entry) => entry.itemId === itemId)?.expectedOutcome;

  it("gives both board-report-reader accounts the outcome not_allowed, as the account that holds no hub group", () => {
    const readers = users().filter((item) => item.directory?.personaKey === "board-report-reader");
    expect(readers).toHaveLength(2);
    for (const reader of readers) expect(outcomeOf(reader.itemId), reader.itemId).toBe("not_allowed");
    const noGroup = users().filter((item) => item.directory?.accountKind === "no_hub_group");
    for (const account of noGroup) expect(outcomeOf(account.itemId), account.itemId).toBe("not_allowed");
  });

  it("gives every other active hub account the outcome signed_in", () => {
    const others = users().filter((item) => item.directory?.accountKind === "hub_user_active" && item.directory.personaKey !== "board-report-reader");
    expect(others.length).toBeGreaterThan(0);
    for (const account of others) expect(outcomeOf(account.itemId), account.itemId).toBe("signed_in");
  });

  it("holds the storyline regulatory manager in the relationship-owner group only, so it holds one role", () => {
    const memberships = directoryItems().filter((item) => item.directory?.itemKind === "membership").map((item) => item.realInterfaceForm as { groupObjectId: string; memberObjectId: string });
    const groupNamed = (name: string) => graph(directoryItems().find((item) => item.directory?.itemKind === "group" && graph(item).displayName === name) as PackItem).id;
    const manager = users().find((item) => item.directory?.storylineRole === "regulatory-manager") as PackItem;
    const held = memberships.filter((link) => link.memberObjectId === graph(manager).id).map((link) => link.groupObjectId).sort();
    expect(held).toEqual([groupNamed("SIM Relationship owner (also engagers)"), groupNamed("SIM Others")].sort());
  });

  it("has as many accounts in the identity answer key as in the seed and the pack, every address on a simulation domain", () => {
    expect(identity().filter((entry) => entry.accountKind !== undefined)).toHaveLength(userRecords().length);
    expect(users()).toHaveLength(userRecords().length);
    for (const form of users().map(graph)) expect(form.mail).toMatch(/@(evo-sim|gov-sim)\.example$/);
  });
});
