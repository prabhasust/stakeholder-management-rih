// Builds everything F-037 adds to the pack in the order SYN-KEY-01 asks: the plan, then the answer key, then the items
// (FR-024 to FR-027). The generator calls this once and writes the three results (generate-pack.ts).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { canonicalJson, hashCanonicalJson } from "./canonical-json";
import { createPublicSourcesAnswerKey, type PublicSourcesAnswerKey } from "./public-sources-answer-key";
import { createPublicSourcesItems } from "./public-sources-items";
import { planPublicSources, type PublicSourcesInputs } from "./public-sources-plan";
import type { PackItem } from "./types";

/** The fixed texts of the new items; no model writes any content (Decision Q5, DEC-F037-15). */
export const PUBLIC_SOURCES_TEMPLATES_PATH = "data/synthetic/content/public-sources-templates.json";

/** data/synthetic/generated/public-sources-generation-log.json: the answer key is step 1, the items step 2 (SYN-GEN-03). */
export interface PublicSourcesGenerationLog {
  packVersion: string;
  entries: Array<{ step: "public-sources-answer-key" | "public-sources-items"; order: number; sha256: string }>;
}

export interface PublicSourcesBuild {
  items: PackItem[];
  answerKey: PublicSourcesAnswerKey;
  generationLog: PublicSourcesGenerationLog;
}

export type PublicSourcesRequest = Omit<PublicSourcesInputs, "templates"> & {
  packVersion: string;
  /** The seeds an item goes to, by the routing table. */
  routeTo: (item: Pick<PackItem, "kind" | "sensitivity">) => string[];
};

const sha256Of = (text: string): string => createHash("sha256").update(text, "utf8").digest("hex");

/** Reads the templates, plans the items, writes the key from the plan, then builds the items from the same plan. */
export function buildPublicSources(request: PublicSourcesRequest): PublicSourcesBuild {
  const templates = JSON.parse(readFileSync(PUBLIC_SOURCES_TEMPLATES_PATH, "utf8")) as PublicSourcesInputs["templates"];
  const plan = planPublicSources({ ...request, templates });
  const answerKey = createPublicSourcesAnswerKey(request.packVersion, plan.items);
  const items = createPublicSourcesItems(plan).map((item) => ({ ...item, seedTargets: request.routeTo(item) }));
  const generationLog: PublicSourcesGenerationLog = {
    packVersion: request.packVersion,
    entries: [
      { step: "public-sources-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(answerKey)}\n`) },
      { step: "public-sources-items", order: 2, sha256: hashCanonicalJson(items) },
    ],
  };
  return { items, answerKey, generationLog };
}
