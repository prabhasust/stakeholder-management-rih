// F-010 FR-025, SYN-KEY-04, SYN-KEY-06, SYN-PRN-04, SYN-PRN-07, SYN-SEED-01, SC-008, threat T-07:
// the shell answer key says what the shell must show for each seeded account, and is made by the generator only.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { allowedItemKeys, HUB_ROLE_IDS, type NavigationSettingRow } from "../../../packages/navigation-catalogue";
import { canonicalJson } from "../../../data/synthetic/canonical-json";
import { DirectoryStopped } from "../../../data/synthetic/directory/directory-labels";
import { buildWithLog, builtDirectoryPack, currentPackVersion, identitySeedOf, temporaryFolder } from "../../helpers/directory-build";
import { compileJsonSchema, F010_CONTRACT_FOLDER } from "../../helpers/contract-validator";

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- the test reads and changes nested JSON

const SHELL_CONFIG = "data/synthetic/config/shell.json";
const profilePath = (): string => (JSON.parse(readFileSync(SHELL_CONFIG, "utf8")) as { profilePath: string }).profilePath;
const profile = (): Json => JSON.parse(readFileSync(profilePath(), "utf8")) as Json;
const navigation = (): NavigationSettingRow[] => profile().shell.navigation as NavigationSettingRow[];

const built = () => builtDirectoryPack();
const key = () => built().shellAnswerKey;
const seedUsers = () => identitySeedOf(built()).records.filter((record) => record.itemKind === "user");

describe("the shell answer key", () => {
  it("has one entry for each seeded user of the identity seed, and the counts of each kind match the seed", () => {
    expect(key().entries).toHaveLength(seedUsers().length);
    expect(key().entries.map((entry) => entry.itemId).sort()).toEqual(seedUsers().map((record) => record.itemId).sort());
    const kindsInSeed = (kind: string) => seedUsers().filter((record) => (record as unknown as { accountKind: string }).accountKind === kind).length;
    for (const kind of ["hub_user_active", "no_hub_group", "disabled_leaver", "gov_sim_mailbox"]) {
      expect(key().entries.filter((entry) => entry.accountKind === kind).length, kind).toBe(kindsInSeed(kind));
    }
  });

  it("names the pack, its version from the pack configuration, the seed and the profile", () => {
    expect(key().packVersion).toBe(currentPackVersion());
    expect(key().seedName).toBe("sys-001");
    expect(key().profileId).toBe(profile().profileId);
  });

  it("gives a shown shell its name, its roles in role order, their FS §2.2 labels and the items those roles allow", () => {
    const shown = key().entries.filter((entry) => entry.expectedOutcome === "shell_shown");
    expect(shown.length).toBeGreaterThan(0);
    for (const entry of shown) {
      expect(entry.displayName, entry.itemId).toBeTruthy();
      expect(entry.roleIds.length, entry.itemId).toBeGreaterThanOrEqual(1);
      expect(entry.roleIds, entry.itemId).toEqual(HUB_ROLE_IDS.filter((role) => entry.roleIds.includes(role)));
      expect(entry.roleLabels, entry.itemId).toHaveLength(entry.roleIds.length);
      expect(entry.navigationItems, entry.itemId).toEqual(allowedItemKeys(entry.roleIds, navigation()));
    }
  });

  it("gives a board-reader, no-hub-group, disabled and Gov-Sim account no shell: no name, no role, no item", () => {
    const notShown = key().entries.filter((entry) => entry.expectedOutcome !== "shell_shown");
    expect(notShown.length).toBeGreaterThan(0);
    for (const entry of notShown) {
      expect(["not_allowed", "not_signed_in"], entry.itemId).toContain(entry.expectedOutcome);
      expect(entry.displayName, entry.itemId).toBeNull();
      expect([entry.roleIds, entry.roleLabels, entry.navigationItems], entry.itemId).toEqual([[], [], []]);
    }
    expect(key().entries.filter((entry) => entry.accountKind === "no_hub_group").every((entry) => entry.expectedOutcome === "not_allowed")).toBe(true);
    expect(key().entries.filter((entry) => entry.accountKind === "disabled_leaver").every((entry) => entry.expectedOutcome === "not_signed_in")).toBe(true);
    expect(key().entries.filter((entry) => entry.accountKind === "gov_sim_mailbox").every((entry) => entry.expectedOutcome === "not_signed_in")).toBe(true);
  });

  it("gives the board-report readers the outcome not_allowed, as the identity answer key does", () => {
    const refusedActive = key().entries.filter((entry) => entry.accountKind === "hub_user_active" && entry.expectedOutcome === "not_allowed");
    expect(refusedActive).toHaveLength(2);
    const identity = built().directory.answerKey.entries;
    for (const entry of refusedActive) expect(identity.find((other) => other.itemId === entry.itemId)?.expectedOutcome).toBe("not_allowed");
  });

  it("names the seeded backend SYS-001 and a SHELL-SIGN-IN test for every entry", () => {
    for (const entry of key().entries) {
      expect(entry.seededBackends, entry.itemId).toEqual(["SYS-001"]);
      expect(entry.tests.map((test) => test.testId), entry.itemId).toContain(`SHELL-SIGN-IN-${entry.itemId}`);
    }
  });

  it("is byte for byte the same on two builds from the same configuration and seed", () => {
    expect(canonicalJson(buildWithLog({}).shellAnswerKey)).toBe(canonicalJson(key()));
  });

  it("validates against shell-answer-key.schema.json", () => {
    const validate = compileJsonSchema("shell-answer-key.schema.json", F010_CONTRACT_FOLDER);
    expect(validate(JSON.parse(canonicalJson(key())))).toBe(true);
  });

  it("stops generation when the profile's group-to-role mapping disagrees with the persona rows (T-07)", () => {
    const changed = profile();
    // The SIM Engager group of the identity seed (the fixture lists its identifier); give it another role.
    const engagerGroup = changed.identity.hubGroupRoles.find((row: Json) => row.groupId === "0e5a1000-0000-5000-8000-a954ece7383c");
    engagerGroup.roles = ["approver"];
    const folder = temporaryFolder();
    writeFileSync(join(folder, "profile.json"), JSON.stringify(changed));
    writeFileSync(join(folder, "shell.json"), JSON.stringify({ profilePath: join(folder, "profile.json") }));
    expect(() => buildWithLog({ shellConfigPath: join(folder, "shell.json") })).toThrow(DirectoryStopped);
  });
});
