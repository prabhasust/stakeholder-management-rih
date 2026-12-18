// Builds everything F-045 adds to the pack in the order SYN-KEY-01 asks: the plan, then the answer key, then the items
// (FR-018, FR-019, FR-022). The generator calls this once and writes the results (generate-pack.ts).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { canonicalJson, hashCanonicalJson } from "./canonical-json";
import { createPolicyWatchAnswerKey, type PolicyWatchAnswerKey } from "./policy-watch-answer-key";
import { createPolicyWatchItems } from "./policy-watch-items";
import { planPolicyWatch, type PolicyWatchInputs, type PolicyWatchTemplates } from "./policy-watch-plan";
import type { PackItem } from "./types";

/** The fixed texts of the new items; no model writes any content (DEC-F045-12). */
export const POLICY_WATCH_TEMPLATES_PATH = "data/synthetic/content/policy-watch-templates.json";

/** data/synthetic/generated/policy-watch-generation-log.json: the answer key is step 1, the items step 2 (SYN-GEN-03). */
export interface PolicyWatchGenerationLog {
  packVersion: string;
  entries: Array<{ step: "policy-watch-answer-key" | "policy-watch-items"; order: number; sha256: string }>;
}

export interface PolicyWatchBuild { items: PackItem[]; answerKey: PolicyWatchAnswerKey; generationLog: PolicyWatchGenerationLog }

export type PolicyWatchRequest = Omit<PolicyWatchInputs, "templates"> & {
  packVersion: string;
  /** The seeds an item goes to, by the routing table. */
  routeTo: (item: Pick<PackItem, "kind" | "sensitivity">) => string[];
};

const sha256Of = (text: string): string => createHash("sha256").update(text, "utf8").digest("hex");

/** Reads the templates, plans the cases, writes the key from the plan, then builds the items from the same plan. */
export function buildPolicyWatch(request: PolicyWatchRequest): PolicyWatchBuild {
  const templates = JSON.parse(readFileSync(POLICY_WATCH_TEMPLATES_PATH, "utf8")) as PolicyWatchTemplates;
  const plan = planPolicyWatch({ ...request, templates });
  const answerKey = createPolicyWatchAnswerKey(request.packVersion, plan, templates);
  const items = createPolicyWatchItems(plan).map((item) => ({ ...item, seedTargets: request.routeTo(item) }));
  const generationLog: PolicyWatchGenerationLog = {
    packVersion: request.packVersion,
    entries: [
      { step: "policy-watch-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(answerKey)}\n`) },
      { step: "policy-watch-items", order: 2, sha256: hashCanonicalJson(items) },
    ],
  };
  return { items, answerKey, generationLog };
}
