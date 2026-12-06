// F-051 (FR-029): the case list of the theme feature and the seeded users who test it. No record is added to the
// records seed: every case is drawn from records the pack already holds, so no earlier item, seed or reviewed identity
// generation changes. The answer key (families-answer-key.ts) and the style-guide sample (theme-sample.ts) read this.
import { readFileSync } from "node:fs";
import type { SeededHubUserEntry } from "./seeded-users";

export const FAMILIES_PLAN_PATH = "data/synthetic/config/families-plan.json";

export type FamiliesProfileKey = "se-lead" | "engager-network" | "engager-retail" | "executive" | "no-register" | "register-no-records";

interface ProfileRule { personaKey: string; scope?: "network" | "retail-facing"; clearance?: string }

export interface ThemeSampleText {
  cards: Array<{ title: string; icon: string; kind?: "interaction" | "commitment" | "issue" | "risk"; body: string }>;
  chips: Array<{ word: string; tone: "good" | "steady" | "risk" | "overdue" }>;
  donut: { title: string; groups: Array<{ name: string; count: number }> };
}

export interface FamiliesPlan {
  referenceDate: string;
  testUserProfiles: Record<FamiliesProfileKey, ProfileRule>;
  /** The profile whose openable records include a restricted one, for the access-log tests. */
  accessLogProfile: FamiliesProfileKey;
  greetingProfile: FamiliesProfileKey;
  greetings: Array<{ caseId: string; clock: "09:00" | "14:00" | "19:00"; words: string }>;
  testsByKind: Record<string, string[]>;
  themeSample: ThemeSampleText;
}

export function loadFamiliesPlan(path: string = FAMILIES_PLAN_PATH): FamiliesPlan {
  return JSON.parse(readFileSync(path, "utf8")) as FamiliesPlan;
}

/** The seeded user of a profile: the lowest hub user id that fits, as the other answer keys choose. */
export function familiesUser(plan: FamiliesPlan, profile: FamiliesProfileKey, users: readonly SeededHubUserEntry[]): SeededHubUserEntry {
  const rule = plan.testUserProfiles[profile];
  const fits = users
    .filter((user) => user.personaKey === rule.personaKey)
    .filter((user) => !rule.scope || (user.scopes.includes(rule.scope) && user.clearance[rule.scope] === rule.clearance))
    .sort((first, second) => first.hubUserId.localeCompare(second.hubUserId));
  if (fits.length === 0) throw new Error(`families-no-seeded-user ${profile}`);
  return fits[0];
}
