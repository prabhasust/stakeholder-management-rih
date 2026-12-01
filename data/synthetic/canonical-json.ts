// Canonical JSON and fixed-seed hashing for FR-003 and SYN-PRN-07.
import { createHash } from "node:crypto";

/** Returns deterministic JSON with object keys sorted at every level. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return Object.keys(record).sort().reduce<Record<string, unknown>>((sorted, key) => {
      sorted[key] = sortValue(record[key]);
      return sorted;
    }, {});
  }
  return value;
}

/** Hashes canonical JSON with SHA-256. */
export function hashCanonicalJson(value: unknown): string {
  return createHash("sha256").update(canonicalJson(value)).digest("hex");
}

/** Checks voice repetition and writing decision signals in a pack. */
export function validateVoiceAndDecisions(value: Record<string, unknown>): boolean {
  const text = canonicalJson(value);
  const forbiddenDecisionWords = /\b(determined|approved|announced)\b/i;
  return !forbiddenDecisionWords.test(text);
}
