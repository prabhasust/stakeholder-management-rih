// Reads what the SYS-020 answer key says a test must see for one seed item (F-040 FR-028, T048). Test code only:
// the connector and the mock never read the key (T-KEY-02).
import { readFileSync } from "node:fs";

export const ANSWER_KEY_PATH = "data/synthetic/answer-key/answer-key.json";

interface KeyEntry {
  itemId: string;
  expectedConnectorResults?: Array<{ test: string; expected: string }>;
}

const readKey = (keyPath: string) => JSON.parse(readFileSync(keyPath, "utf8")) as KeyEntry[];

/** The result the key gives for one item and one test; fails with both names when the key has none. */
export function expectedResult(itemId: string, testId: string, keyPath: string = ANSWER_KEY_PATH): string {
  const result = readKey(keyPath).find((entry) => entry.itemId === itemId)?.expectedConnectorResults?.find((row) => row.test === testId);
  if (!result) throw new Error(`The answer key has no result for ${itemId} under ${testId}`);
  return result.expected;
}

/** Every item the key names for one test, so the key, not the test, decides which items are checked. */
export function itemsFor(testId: string, keyPath: string = ANSWER_KEY_PATH): string[] {
  return readKey(keyPath)
    .filter((entry) => entry.expectedConnectorResults?.some((row) => row.test === testId))
    .map((entry) => entry.itemId);
}
