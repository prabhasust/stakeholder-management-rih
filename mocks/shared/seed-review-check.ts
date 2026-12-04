// The control that makes "reviewed before used" true for a generated seed (FR-033; threat T-30).
// A seed that carries a `generationId` is used only when the generation log names a review record that exists, whose
// hash is the logged hash, whose outcome is `approved` and which names this very seed by its hash.
// A person writes the review record; this check refuses the seed without it. It is the control itself and runs
// wherever a generated seed is loaded, not only in tests.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

export const DEFAULT_GENERATION_LOG = "data/synthetic/directory/generation-log.json";

/** A refusal with a plain message. It never holds a name from the record. */
export class SeedReviewRefused extends Error {}

interface LogEntry {
  generationId: string;
  review: { recordPath: string; recordSha256: string | null; outcome: "pending" | "approved" | "rejected" };
}

const sha256 = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

/** Which list of the log names the seed: the directory's generations, or F-009's change-record generations. */
export type GenerationLogSection = "entries" | "changeRecordGenerations";

/** Throws SeedReviewRefused unless the seed file has an approved review record that matches it exactly. */
export function assertSeedReviewed(
  seedPath: string,
  generationId: string,
  logPath: string = DEFAULT_GENERATION_LOG,
  section: GenerationLogSection = "entries",
): void {
  const entry = existsSync(logPath)
    ? ((JSON.parse(readFileSync(logPath, "utf8")) as Partial<Record<GenerationLogSection, LogEntry[]>>)[section] ?? [])
      .find((candidate) => candidate.generationId === generationId)
    : undefined;
  if (!entry) {
    throw new SeedReviewRefused(`The seed ${generationId} is not in the generation log, so it has no review. Run npm run generate and have the seed reviewed.`);
  }
  const { recordPath, recordSha256, outcome } = entry.review;
  if (!existsSync(recordPath)) {
    throw new SeedReviewRefused(`The seed ${generationId} has no review record yet. A person must review it and write the record at ${recordPath}.`);
  }
  const record = readFileSync(recordPath);
  if (recordSha256 === null || sha256(record) !== recordSha256) {
    throw new SeedReviewRefused(`The review record for ${generationId} has changed since the generation log was written. Run npm run generate again.`);
  }
  if (outcome !== "approved") {
    throw new SeedReviewRefused(`The review of the seed ${generationId} is not approved (it is ${outcome}).`);
  }
  const reviewed = /^seedSha256:\s*([0-9a-f]{64})\s*$/m.exec(record.toString("utf8"))?.[1];
  if (reviewed !== sha256(readFileSync(seedPath))) {
    throw new SeedReviewRefused(`The review record for ${generationId} is for a seed that is not the seed in the file (it was edited after review, or another seed was reviewed).`);
  }
}
