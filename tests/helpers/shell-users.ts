// T042 (F-010 FR-027, SYN-KEY-06): picks seeded accounts for the end-to-end tests from the reviewed identity seed and
// the shell answer key, so a test signs in as "an Engager" or "the board reader" without typing a name or an address.
// Test material only: nothing under apps/ or services/ may import this file or the answer key (FR-027, NFR-SEC-D07).
import { readFileSync } from "node:fs";
import type { HubRoleId, NavigationItemKey } from "../../packages/navigation-catalogue";

const SHELL_ANSWER_KEY = "data/synthetic/answer-key/shell-answer-key.json";
const IDENTITY_SEED = "data/synthetic/seeds/sys-001.json";

/** One shell answer-key entry with the account name to type on the identity mock's sign-in page. */
export interface ShellUser {
  itemId: string;
  accountKind: "hub_user_active" | "no_hub_group" | "disabled_leaver" | "gov_sim_mailbox";
  expectedOutcome: "shell_shown" | "not_allowed" | "not_signed_in";
  /** What the shell shows; null when the account never reaches the shell. */
  displayName: string | null;
  roleIds: HubRoleId[];
  roleLabels: string[];
  navigationItems: NavigationItemKey[];
  userPrincipalName: string;
}

type AnswerKeyEntry = Omit<ShellUser, "userPrincipalName">;
type SeedRecord = { itemId: string; itemKind: string; mockSeedForm: { userPrincipalName?: string } };

let cached: ShellUser[] | undefined;

/** Every account in the shell answer key, in answer-key order, with its account name from the seed. */
export function shellUsers(): ShellUser[] {
  if (cached) return cached;
  const key = JSON.parse(readFileSync(SHELL_ANSWER_KEY, "utf8")) as { entries: AnswerKeyEntry[] };
  const seed = JSON.parse(readFileSync(IDENTITY_SEED, "utf8")) as { records: SeedRecord[] };
  const accountNames = new Map(seed.records.filter((record) => record.itemKind === "user").map((record) => [record.itemId, record.mockSeedForm.userPrincipalName]));
  cached = key.entries.map((entry) => {
    const userPrincipalName = accountNames.get(entry.itemId);
    if (!userPrincipalName) throw new Error(`The identity seed has no account for ${entry.itemId}; regenerate with npm run generate.`);
    return { ...entry, userPrincipalName };
  });
  return cached;
}

/** The accounts the shell shows (one sign-in each in T045). */
export function shellShownUsers(): ShellUser[] {
  return shellUsers().filter((user) => user.expectedOutcome === "shell_shown");
}

/** The nth account (0 = first) that holds exactly this one role. Fails if there is none, so a seed change is seen. */
export function singleRoleUser(role: HubRoleId, nth = 0): ShellUser & { displayName: string } {
  const found = shellShownUsers().filter((user) => user.roleIds.length === 1 && user.roleIds[0] === role)[nth];
  if (!found) throw new Error(`The shell answer key has no account number ${nth + 1} holding only the role ${role}.`);
  return found as ShellUser & { displayName: string };
}

/** An account that holds two or more roles. */
export function multiRoleUser(): ShellUser & { displayName: string } {
  const found = shellShownUsers().find((user) => user.roleIds.length >= 2);
  if (!found) throw new Error("The shell answer key has no account with more than one role.");
  return found as ShellUser & { displayName: string };
}

/** The board reader: an active hub account whose groups grant no sign-in role (F-010 FR-025, D1). */
export function boardReader(): ShellUser {
  const found = shellUsers().find((user) => user.accountKind === "hub_user_active" && user.expectedOutcome === "not_allowed");
  if (!found) throw new Error("The shell answer key has no board reader.");
  return found;
}

/** An account in no hub group (F-004 FR-034). */
export function noHubGroupUser(): ShellUser {
  const found = shellUsers().find((user) => user.accountKind === "no_hub_group");
  if (!found) throw new Error("The shell answer key has no account without a hub group.");
  return found;
}

/** The disabled leaver (F-004 FR-005): the identity mock issues no token. */
export function disabledLeaver(): ShellUser {
  const found = shellUsers().find((user) => user.accountKind === "disabled_leaver");
  if (!found) throw new Error("The shell answer key has no disabled leaver.");
  return found;
}

/** The shown account with the longest display name (FR-004, NFR-UX-06). */
export function longestNameUser(): ShellUser & { displayName: string } {
  const [longest] = [...shellShownUsers()].sort((a, b) => (b.displayName ?? "").length - (a.displayName ?? "").length || a.itemId.localeCompare(b.itemId));
  return longest as ShellUser & { displayName: string };
}
