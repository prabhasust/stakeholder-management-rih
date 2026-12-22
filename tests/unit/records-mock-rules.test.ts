// Every rule RS-01 to RS-14 is in the mock's rule list and has a test with its identifier in the test's title
// (T-MCK-03; FR-032).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { describeRecordStoreMock } from "../../mocks/record-store/description";

// RS-01 to RS-14, then F-023's two (CR-F023-01 part B and C). RS-15 to RS-19 are in SPEC.md only (see CR-F006-02).
// F-021 adds RS-22 (a commitment's history, CR-F021-01 part C) and RS-23 (the reminder check persona, part F); F-025
// adds RS-24 (assessments are created and read only, CR-F025-02; F-021 merged first, so it took RS-22 and RS-23).
// F-024 adds RS-25 (a document's parent is fixed), RS-26 (a document link matches its document's access level)
// and RS-27 (document history rows are never changed), CR-F024-01; F-025 merged first, so it took RS-24. F-020 adds
// RS-28 (the AI Suggestion log, CR-F020-01 part E; F-025 and F-024 merged first, so it moved from RS-24). F-033 adds
// RS-29 (a session proposal is decided only by its participant, CR-F033-01 part E; it was RS-25 before the base merge).
// F-035 adds RS-36 (entries and mentions are never changed or archived) and RS-37 (a follow, mention or noted mark is
// seen only by the users it names), CR-F035-01; F-015 holds RS-31 and F-034 RS-32 to RS-35, so F-035 takes the next two.
// F-034 adds RS-32 to RS-35 (reference tables, codes, measure results, usage marks; RS-25 to RS-28 before the base
// merge, and its plan named RS-20 to RS-23). The list is in sorted order, as the test compares it with the sorted rule ids.
// F-015 adds RS-31 (a role suggestion takes the stricter access of its record and its person, CR-F015-03); it was RS-21,
// which F-023 already holds, and F-033 and F-035 took RS-29 and RS-30 at the time.
// F-031 adds RS-46 (the two moments a write stamps: confirmedOn and lastRecertifiedOn, CR-F031-02); its tests are the two "RS-46"
// groups of tests/contract/record-store-f031.test.ts. RS-45 is held for F-031's no-user read, which is not built. F-022 holds RS-38 to
// RS-44 on the base; the merge step renumbered F-031's two rules after them (18 Dec 2026).
const RULE_IDS = [
  ...Array.from({ length: 14 },(_, index) => `RS-${String(index + 1).padStart(2, "0")}`),
  "RS-20", "RS-21", "RS-22", "RS-23", "RS-24", "RS-25", "RS-26", "RS-27", "RS-28", "RS-29", "RS-31",
  "RS-32", "RS-33", "RS-34", "RS-35", "RS-36", "RS-37",
  // F-022 CR-F022-03: the plan named these RS-20 to RS-26, which are taken, so the mock uses RS-38 to RS-44 (T003, T011).
  "RS-38", "RS-39", "RS-40", "RS-41", "RS-42", "RS-43", "RS-44",
  // F-031 CR-F031-02: RS-46 (renumbered after F-022's RS-38 to RS-44; RS-45 is held for F-031's no-user read, not built).
  "RS-46",
  // F-032 CR-F032-01: the notification tables' rules.
  "RS-47", "RS-48", "RS-49", "RS-50", "RS-51",
  // F-045 CR-F045-02: the delta's RS-W1 to RS-W6 take the next free numbers after F-032's, RS-52 to RS-57 (T010, DEC-F045-20;
  // renumbered at merge-step).
  "RS-52", "RS-53", "RS-54", "RS-55", "RS-56", "RS-57",
];

function testFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? testFiles(path) : path.endsWith(".test.ts") ? [path] : [];
  });
}

// Titles are the first string of a describe( or it( call.
const TITLE = /\b(?:describe|it)(?:\.each\([^)]*\))?\(\s*[`"']([^`"']*)/g;
const titles = testFiles("tests").filter((path) => !path.endsWith("/unit/records-mock-rules.test.ts"))
  .flatMap((path) => [...readFileSync(path, "utf8").matchAll(TITLE)].map((match) => match[1]));

describe("T-MCK-03 the rule list is complete and each rule has a named test", () => {
  const listed = describeRecordStoreMock().rules;

  it("lists RS-01 to RS-14, RS-20 to RS-29, RS-31, RS-32 to RS-37, RS-38 to RS-44, RS-47 to RS-51 and RS-52 to RS-57, each once, with a summary", () => {
    expect(listed.map((rule) => rule.ruleId).sort()).toEqual(RULE_IDS);
    for (const rule of listed) expect(rule.summary.length).toBeGreaterThan(20);
  });

  it.each(RULE_IDS)("%s has a test whose title names it", (ruleId) => {
    expect(titles.some((title) => title.includes(ruleId)), `no test title names ${ruleId}`).toBe(true);
  });
});
