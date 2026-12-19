// The one place every F-042 answer-key test counts what it ran (T039; P10, constitution 1.6.0 L167).
// A test that checks seeded records takes its expected values from the answer key, runs them through
// `runAnswerKeyCases`, and calls `expectRanAtLeastOne` on the count, so a test that found no case fails instead of
// passing on nothing (T-KEY-03). This file reads no answer key itself: the caller passes the cases, and the answer key is
// read only from `tests/`, never from `services/`, `connectors/` or `mocks/`.
import { expect } from "vitest";

/** One answer-key case: the test or record it is for, and the expected value the key holds (undefined when it holds none). */
export interface AnswerKeyCase<Expected> {
  name: string;
  expected: Expected | undefined;
}

/**
 * Runs `check` once for each case and returns how many it ran. A case whose expected value is missing from the key
 * throws, naming the case: a gap in the key is a failure the caller sees, never a skipped test.
 */
export function runAnswerKeyCases<Expected>(
  cases: readonly AnswerKeyCase<Expected>[],
  check: (answerKeyCase: { name: string; expected: Expected }) => void,
): number {
  let ran = 0;
  for (const { name, expected } of cases) {
    if (expected === undefined) throw new Error(`The answer key has no expected value for ${name}.`);
    check({ name, expected });
    ran += 1;
  }
  return ran;
}

/** Fails when no answer-key case was run, naming the test (the one running, unless a name is given). */
export function expectRanAtLeastOne(count: number, testName: string = expect.getState().currentTestName ?? "this test"): void {
  if (count < 1) throw new Error(`${testName} ran 0 answer-key cases; a test that checks seeded records must run at least one (P10).`);
}
