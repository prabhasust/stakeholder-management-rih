// The F-013 framework answer key, read by tests only (FR-040, FR-042, SYN-KEY-04). Nothing under services/, apps/,
// mocks/ or connectors/ may import this file (tests/security/answer-key-not-loaded.test.ts).
import { readFileSync } from "node:fs";
import type { FrameworkAnswerKey, FrameworkListEntry, FrameworkListUser } from "../../data/synthetic/framework-answer-key";

const KEY_PATH = "data/synthetic/answer-key/framework-answer-key.json";

let cached: FrameworkAnswerKey | undefined;

/** The generated key, read once per test process. */
export function frameworkKey(): FrameworkAnswerKey {
  cached ??= JSON.parse(readFileSync(KEY_PATH, "utf8")) as FrameworkAnswerKey;
  return cached;
}

/** One proving list by its table name (`issue` or `commitment`). */
export function provingList(table: string): FrameworkListEntry {
  const found = frameworkKey().lists.find((list) => list.table === table);
  if (!found) throw new Error(`The framework answer key has no proving list for ${table}.`);
  return found;
}

/** One user's entry in a proving list. */
export function listUser(table: string, user: string): FrameworkListUser {
  const found = provingList(table).users.find((entry) => entry.user === user);
  if (!found) throw new Error(`The ${table} list has no entry for ${user}.`);
  return found;
}

/** The ids a user sees on one page of a proving list in its default order. */
export function pageIds(entry: FrameworkListUser, page: number): string[] {
  return entry.visible.filter((row) => row.page === page).map((row) => row.id);
}

/** The user who sees the most records of a list: the paging cases need more than one page. */
export function userWithMostRecords(table: string): FrameworkListUser {
  return [...provingList(table).users].sort((first, second) => second.visible.length - first.visible.length)[0];
}

/**
 * The key's user with at least one masked field in the list (no column profile). The generator refuses a key without
 * one (`framework-no-masked-field`), so a missing user is a broken key and fails the test.
 */
export function userWithMaskedFields(table: string): FrameworkListUser {
  const found = provingList(table).users.find((entry) => entry.maskedFields.length > 0);
  if (!found) throw new Error(`The ${table} list has no user with a masked field.`);
  return found;
}
