// The entries F-029 adds to the assistant's answer keys (pack 2.38.0), listed one by one: its five questions, CON-18's 20 items and
// two fault fixtures, and the five CON-18 tests each of the 50 permission questions gains. An earlier feature's "only the new rows
// are new" check leaves out exactly these and nothing else, as it does for F-045 (tests/support/f045-added-rows.ts).

const numbered = (prefix: string, count: number): string[] => Array.from({ length: count }, (_, index) => `${prefix}${index + 1}`);

const F029_QUESTION_IDS: readonly string[] = numbered("AQ-F029-0", 5);
const F029_CON18_ITEM_IDS: readonly string[] = [...numbered("C18-00", 9), ...numbered("C18-0", 20).slice(9)];
const F029_FAULT_IDS: readonly string[] = ["FAULT-SYS-018-DUPLICATE", "FAULT-SYS-018-MALFORMED"];
const F029_CONNECTOR_TEST_IDS: readonly string[] = ["T-C18-IT119", "T-C18-IT16", "T-C18-REFUSE", "T-C18-FLT", "T-C18-PERM"];

const F029_ENTRY_IDS: ReadonlySet<string> = new Set([...F029_QUESTION_IDS, ...F029_CON18_ITEM_IDS, ...F029_FAULT_IDS]);

/** The one new top-level part of the assistant answer key: the seeds CON-18's name check reads (F-029 T011). */
export const F029_KEY_PART_PATH = "/nameCheckSeeds";

/** Whether an answer-key element is one F-029 adds: judged by the element's own id field, never by an id mentioned inside it. */
export function isF029Entry(element: { [field: string]: unknown }): boolean {
  const ownId = element.seedItemId ?? element.questionId;
  if (typeof ownId === "string") return F029_ENTRY_IDS.has(ownId);
  return typeof element.testId === "string" && F029_CONNECTOR_TEST_IDS.includes(element.testId);
}
