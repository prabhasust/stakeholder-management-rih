// The F-015 role lens answer key, read by tests only (FR-019, SYN-KEY-04). Nothing under services/, apps/, mocks/ or
// connectors/ may import this file (tests/security/answer-key-not-loaded.test.ts).
//
// A test that reads the key asks for its cases with `entriesFor`, and ends with `expectEntriesRun`: the number of entries
// the test ran must equal the number the key holds for those cases, and may not be 0. A key that is empty, or a test that
// quietly skipped its cases, then fails instead of passing on nothing.
import { readFileSync } from "node:fs";
import { expect } from "vitest";
import type { KeyEntry, RoleLensAnswerKey } from "../../data/synthetic/role-lens-answer-key";

const KEY_PATH = "data/synthetic/answer-key/role-lens-answer-key.json";

let cached: RoleLensAnswerKey | undefined;
export const roleLensKey = (): RoleLensAnswerKey => (cached ??= JSON.parse(readFileSync(KEY_PATH, "utf8")) as RoleLensAnswerKey);

/** Every entry of the given cases, in the key's order. A case the key does not hold is an error, never an empty list. */
export function entriesFor(caseKeys: readonly string[]): KeyEntry[] {
  const found = roleLensKey().entries.filter((entry) => caseKeys.includes(entry.caseKey));
  const missing = caseKeys.filter((caseKey) => !found.some((entry) => entry.caseKey === caseKey));
  if (missing.length > 0) throw new Error(`role-lens-key-missing-cases ${missing.join(", ")}`);
  return found;
}

let ran = 0;
/** Call once for each entry a test works through. */
export const countEntryRun = (): void => { ran += 1; };
/** Forget the count: call at the start of a test. */
export const resetEntryCount = (): void => { ran = 0; };

/** Fails when the test ran no entry, or a different number from the key's for these cases. */
export function expectEntriesRun(caseKeys: readonly string[]): void {
  const held = entriesFor(caseKeys).length;
  expect(ran, "entries run").toBeGreaterThan(0);
  expect(ran, `entries run against the ${held} the key holds for ${caseKeys.join(", ")}`).toBe(held);
}
