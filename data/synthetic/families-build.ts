// F-051 (FR-029 to FR-031): one step of the pack build. It adds no record: the theme cases are worked out from the
// records and hub users the pack already holds, so no earlier item, seed or reviewed identity generation changes.
// It writes test material (the answer key), the style guide's theme sample and the log of the order they were made.
import { createHash } from "node:crypto";
import { canonicalJson } from "./canonical-json";
import { createFamiliesAnswerKey, type FamiliesAnswerKey } from "./families-answer-key";
import { familiesUser, loadFamiliesPlan } from "./families-items";
import type { MockSeed } from "./seed-access";
import type { SeededHubUserEntry } from "./seeded-users";
import { shellNavigationSetting } from "./shell/generate-shell-answer-key";
import { createThemeSample, type ThemeSample } from "./theme-sample";

export interface FamiliesGenerationLog {
  packVersion: string;
  writtenBy: string;
  entries: Array<{ step: "families-answer-key" | "theme-sample"; order: number; sha256: string }>;
}

export interface FamiliesBuild {
  answerKey: FamiliesAnswerKey;
  sample: { simulated: true; theme: ThemeSample };
  generationLog: FamiliesGenerationLog;
}

export interface FamiliesBuildInputs {
  packVersion: string;
  users: readonly SeededHubUserEntry[];
  hubAccounts: ReadonlyArray<{ id: string; givenName: string; surname: string }>;
  recordsSeed: MockSeed;
  shellConfigPath?: string;
}

const hashOf = (value: unknown): string => createHash("sha256").update(`${canonicalJson(value)}\n`).digest("hex");

export function buildFamilies(inputs: FamiliesBuildInputs): FamiliesBuild {
  const plan = loadFamiliesPlan();
  const greeted = familiesUser(plan, plan.greetingProfile, inputs.users);
  const account = inputs.hubAccounts.find((candidate) => candidate.id === greeted.hubUserId);
  if (!account) throw new Error("families-greeting-user-has-no-account");

  const answerKey = createFamiliesAnswerKey({
    packVersion: inputs.packVersion,
    plan,
    users: inputs.users,
    givenNames: new Map(inputs.hubAccounts.map((hubAccount) => [hubAccount.id, hubAccount.givenName])),
    navigation: shellNavigationSetting(inputs.shellConfigPath),
    records: inputs.recordsSeed.records,
  });
  const sample = { simulated: true as const, theme: createThemeSample(plan.themeSample, `${account.givenName} ${account.surname}`) };
  const generationLog: FamiliesGenerationLog = {
    packVersion: inputs.packVersion,
    writtenBy: "build-time coding agent (WVR-002); the generator calls no AI service",
    entries: [
      { step: "families-answer-key", order: 1, sha256: hashOf(answerKey) },
      { step: "theme-sample", order: 2, sha256: hashOf(sample) },
    ],
  };
  return { answerKey, sample, generationLog };
}
