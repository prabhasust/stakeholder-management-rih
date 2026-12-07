// The shell answer key (F-010 FR-025, SYN-KEY-04, SYN-KEY-06): what the web app shell should show for each seeded account.
// It is made here, from the directory step's accounts, the FS §2.2 role rows and a fixture profile's navigation setting,
// and never written by hand. Test material only: product code must never load it (FR-027, NFR-SEC-D07).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { allowedItemKeys, HUB_ROLE_IDS, type HubRoleId, type NavigationSettingRow } from "../../../packages/navigation-catalogue";
import { canonicalJson } from "../canonical-json";
import type { Directory } from "../directory/generate-directory";
import { DirectoryStopped } from "../directory/directory-labels";

export const DEFAULT_SHELL_CONFIG = "data/synthetic/config/shell.json";

export interface ShellAnswerKeyEntry {
  itemId: string;
  accountKind: "hub_user_active" | "no_hub_group" | "disabled_leaver" | "gov_sim_mailbox";
  expectedOutcome: "shell_shown" | "not_allowed" | "not_signed_in";
  displayName: string | null;
  roleIds: HubRoleId[];
  roleLabels: string[];
  navigationItems: string[];
  seededBackends: ["SYS-001"];
  tests: Array<{ testId: string; expectedResult: string }>;
}

export interface ShellAnswerKey {
  packId: string;
  packVersion: string;
  seedName: "sys-001";
  profileId: string;
  navigationSettingSha256: string;
  entries: ShellAnswerKeyEntry[];
}

interface FixtureProfile {
  profileId: string;
  identity: { hubGroupRoles: Array<{ groupId: string; roles: string[] }> };
  shell: { navigation: NavigationSettingRow[] };
}

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const sha256 = (value: string): string => createHash("sha256").update(value).digest("hex");

/**
 * The profile says which roles each group grants; the seed says which persona each group is. They must agree, or the
 * answer key would be made from a mapping the seed does not have (threat T-07). Stops with nothing written if not.
 */
function checkProfileAgreesWithSeed(profile: FixtureProfile, directory: Directory): void {
  for (const persona of directory.config.personas) {
    const groupId = directory.groupIds[persona.personaKey];
    const wanted = typeof persona.fsRoleRow === "number" ? [HUB_ROLE_IDS[persona.fsRoleRow - 1]] : [];
    const granted = profile.identity.hubGroupRoles.find((row) => row.groupId === groupId)?.roles ?? [];
    if (granted.slice().sort().join(",") !== wanted.join(",")) {
      throw new DirectoryStopped("shell-answer-key-profile-mismatch: the profile's group-to-role mapping disagrees with the persona rows. Nothing was written.");
    }
  }
}

/** The navigation setting of the fixture profile the shell config names. */
export function shellNavigationSetting(shellConfigPath: string = DEFAULT_SHELL_CONFIG): NavigationSettingRow[] {
  return readJson<FixtureProfile>(readJson<{ profilePath: string }>(shellConfigPath).profilePath).shell.navigation;
}

/** Builds the answer key. `shellConfigPath` names the file that points at the fixture profile. */
export function buildShellAnswerKey(directory: Directory, pack: { packId: string; packVersion: string }, shellConfigPath: string = DEFAULT_SHELL_CONFIG): ShellAnswerKey {
  const profile = readJson<FixtureProfile>(readJson<{ profilePath: string }>(shellConfigPath).profilePath);
  checkProfileAgreesWithSeed(profile, directory);
  const navigation = profile.shell.navigation;

  const entries: ShellAnswerKeyEntry[] = directory.accounts
    .map((account) => {
      const shown = account.accountKind === "hub_user_active" && account.roles.length > 0;
      const expectedOutcome = shown ? "shell_shown" : account.accountKind === "disabled_leaver" || account.accountKind === "gov_sim_mailbox" ? "not_signed_in" : "not_allowed";
      return {
        itemId: account.itemId,
        accountKind: account.accountKind,
        expectedOutcome,
        displayName: shown ? account.displayName : null,
        roleIds: shown ? account.roles : [],
        roleLabels: shown ? account.roles.map((role) => directory.labels.roleCells[HUB_ROLE_IDS.indexOf(role)]) : [],
        navigationItems: shown ? allowedItemKeys(account.roles, navigation) : [],
        seededBackends: ["SYS-001"],
        tests: [{ testId: `SHELL-SIGN-IN-${account.itemId}`, expectedResult: shown ? "The shell shows the name, the roles and exactly these navigation items" : `The shell shows nothing of the hub; outcome ${expectedOutcome}` }],
      } satisfies ShellAnswerKeyEntry;
    });

  return {
    packId: pack.packId,
    packVersion: pack.packVersion,
    seedName: "sys-001",
    profileId: profile.profileId,
    navigationSettingSha256: sha256(canonicalJson(navigation)),
    entries,
  };
}
