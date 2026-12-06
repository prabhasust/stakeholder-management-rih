// T099 (NFR-002, FR-003; T-REF-01, SC-015): every refusal reason is covered. For each of the 11 refusal reasons
// (the spec's 10 of Story 1 scenario 16, plus `not_found` from R-13, which gives the same receipt `scope` as
// `out_of_scope`) the generator-built answer key holds at least one refusal case, and at least one F-006 test file
// names the reason as an expected refusal. A reason with no case or no test is a gap, named by the check.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { receiptFor, type RefusalReason } from "../../packages/access-model/vocabulary";

/** The 11 reasons of data-model §1. `receiptFor` is typed on the same union, so a renamed reason fails to compile here. */
const REFUSAL_REASONS: readonly RefusalReason[] = [
  "no_role", "action_not_allowed", "own_draft", "out_of_scope", "below_clearance", "not_found",
  "hidden_field", "settings_unusable", "log_not_writable", "scope_change_refused", "self_grant_refused",
];

interface RefusalCase { caseId: string; reason: string }

const ANSWER_KEY_PATH = "data/synthetic/answer-key/access-answer-key.json";
const TEST_FOLDERS = ["tests/unit", "tests/integration", "tests/security"];
const THIS_FILE = "access-refusal-coverage.test.ts";

/** The text of every test file that could name a reason, this file left out (it names them all). */
function testFileTexts(): Array<{ path: string; text: string }> {
  return TEST_FOLDERS.flatMap((folder) => readdirSync(folder)
    .filter((name) => name.endsWith(".test.ts") && name !== THIS_FILE)
    .map((name) => ({ path: join(folder, name), text: readFileSync(join(folder, name), "utf8") })));
}

/** The reasons with no answer-key case, and the reasons no test file names as a quoted literal. */
function coverageGaps(cases: readonly RefusalCase[], tests: ReadonlyArray<{ text: string }>): { noCase: string[]; noTest: string[] } {
  const casedReasons = new Set(cases.map((refusal) => refusal.reason));
  return {
    noCase: REFUSAL_REASONS.filter((reason) => !casedReasons.has(reason)),
    noTest: REFUSAL_REASONS.filter((reason) => !tests.some((file) => file.text.includes(`"${reason}"`))),
  };
}

const answerKey = JSON.parse(readFileSync(ANSWER_KEY_PATH, "utf8")) as { accessExpectations: { refusalCases: RefusalCase[] } };
const realCases = answerKey.accessExpectations.refusalCases;

describe("T-REF-01 every refusal reason has a case and a test (SC-015)", () => {
  it("there are 11 reasons, each with its receipt or none (hidden_field and log_not_writable have their own reply)", () => {
    expect(REFUSAL_REASONS).toHaveLength(11);
    expect(receiptFor("not_found")).toBe(receiptFor("out_of_scope"));
  });

  it("refusal: a fixture key that drops one reason's case is reported as a gap naming that reason", () => {
    const fixture = realCases.filter((refusal) => refusal.reason !== "own_draft");
    expect(coverageGaps(fixture, testFileTexts()).noCase).toEqual(["own_draft"]);
  });

  it("refusal: a fixture with no test naming a reason is reported as a gap naming it", () => {
    const fixtureTests = [{ text: REFUSAL_REASONS.filter((reason) => reason !== "hidden_field").map((reason) => `"${reason}"`).join(" ") }];
    expect(coverageGaps(realCases, fixtureTests).noTest).toEqual(["hidden_field"]);
  });

  it("grant: the real answer key has a case for every reason, and only known reasons", () => {
    const gaps = coverageGaps(realCases, testFileTexts());
    expect(gaps.noCase).toEqual([]);
    expect(realCases.filter((refusal) => !(REFUSAL_REASONS as readonly string[]).includes(refusal.reason))).toEqual([]);
  });

  it("grant: every reason is named by at least one test file", () => {
    expect(coverageGaps(realCases, testFileTexts()).noTest).toEqual([]);
  });
});
