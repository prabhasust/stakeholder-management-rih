// The F-050 design-system answer key, read by tests only (FR-050, SYN-KEY-04). Nothing under services/, apps/, mocks/ or
// connectors/ may import this file (tests/security/answer-key-not-loaded.test.ts).
import { readFileSync } from "node:fs";

const KEY_PATH = "data/synthetic/answer-key/design-system-answer-key.json";

/** One key entry; only the fields a test reads are typed, the rest of the entry is left as the file has it. */
export interface KeyEntry {
  caseId: string;
  group: string;
  record: string;
  seededUser: string;
  tests: string[];
  [field: string]: unknown;
}

/** A trust case: what the strip must show for one record and one seeded user (data-model.md section 6). */
export interface TrustEntry extends KeyEntry {
  trustStrip: {
    whoCanSee: string;
    source: "hub" | "directory" | "email" | "calendar" | "imported";
    checked: "ai-suggested" | "confirmed" | "entered" | "not-checked";
    sensitivity: "general" | "sensitive" | "restricted";
    unverified: boolean;
    aiSuggestedFields: string[];
  };
}

let cached: KeyEntry[] | undefined;

function entries(): KeyEntry[] {
  cached ??= (JSON.parse(readFileSync(KEY_PATH, "utf8")) as { entries: KeyEntry[] }).entries;
  return cached;
}

/** The generated key, grouped as the tests read it. */
export function designSystemKey(): { trust: TrustEntry[]; all: KeyEntry[] } {
  const all = entries();
  return { trust: all.filter((entry) => entry.group === "trust") as TrustEntry[], all };
}
