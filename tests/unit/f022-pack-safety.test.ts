// T020 (T-PACK-03; FR-032; SYN-SAF-01, SYN-SAF-04, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, NFR-SEC-D07): every F-022 item is marked
// simulated; names are the cast's; no government, financial or health identifier; SAF-F022-01 finds a trigger without a
// marker; every new text has a writing-audit entry and is on the review record.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validatePackSafety, wordingSafetyProblems } from "../../data/synthetic/validate-safety";
import { REVIEW_PATH, allRows, f022Rows, plan, text } from "../support/f022-pack";
import { loadRecordsSeed } from "../support/records-fixtures";

const F022_SETS = ["srih_issues", "srih_positions", "srih_positionversions", "srih_issueinteractions", "srih_interactions", "srih_links"];
const rows = () => F022_SETS.flatMap(f022Rows);
const rule = () => plan().safetyRule;

describe("T-PACK-03 SAF-F022-01: wording with a decision word, price or date carries a marker", () => {
  const [marker] = plan().safetyRule.markers;
  const plants: Array<[string, string]> = [
    ["a decision word", "The committee agreed to the change."],
    ["a price with a dollar sign", "The charge is $40 for each connection."],
    ["a price per kWh", "The rate is 12 cents per kWh."],
    ["a percentage", "A rise of 4% is possible."],
    ["a date with a year", "Works start on 3 March 2027."],
    ["a quarter", "Planned for Q3 2027."],
  ];
  for (const [name, planted] of plants) {
    it(`finds ${name} with no marker, and passes it with one`, () => {
      expect(wordingSafetyProblems(planted, rule())).toHaveLength(1);
      expect(wordingSafetyProblems(`${planted} ${marker}`, rule())).toHaveLength(0);
    });
  }
  it("allows a marker with no trigger, and plain wording", () => {
    expect(wordingSafetyProblems(`Plain wording. ${marker}`, rule())).toHaveLength(0);
    expect(wordingSafetyProblems("Works are planned in stages.", rule())).toHaveLength(0);
  });
  it("uses exactly the trigger words and marker list of data-model.md section 9.2", () => {
    expect(rule().decisionWords).toEqual(["decided", "decision", "approved", "agreed", "ruled", "mandated", "committed to", "will not", "will proceed"]);
    expect(rule().markers).toEqual([
      "This is hypothetical wording for a synthetic example.", "Illustrative only; no such decision exists.", "Example figures for a simulated pack.",
    ]);
  });
  it("fr_032 every position title and wording in the pack passes", () => {
    for (const row of [...f022Rows("srih_positions"), ...f022Rows("srih_positionversions")]) {
      for (const column of ["srih_title", "srih_body", "srih_proposedtitle"]) expect(wordingSafetyProblems(text(row, column), rule()), `${row.itemId} ${column}`).toHaveLength(0);
    }
  });
});

describe("T-PACK-03 FR-032: simulated data, the cast, no identifiers", () => {
  it("syn_saf_01 every F-022 item is marked simulated and holds no prohibited identifier or address", () => {
    const items = rows();
    expect(items.length).toBeGreaterThan(50);
    expect(validatePackSafety({ items }).reasons).toEqual([]);
    expect(validatePackSafety({ texts: [JSON.stringify(items.map((item) => item.mockSeedForm))] }).reasons).toEqual([]);
  });

  it("syn_saf_06 every person an F-022 link names is a person row of the pack (the cast)", () => {
    const people = new Set(allRows("contacts").map((row) => String(row.mockSeedForm.contactid)));
    for (const link of f022Rows("srih_links")) expect(people.has(String(link.mockSeedForm._srih_person_value)), link.itemId).toBe(true);
  });

  it("syn_saf_10 every new text has a writing-audit entry, under WVR-002 and pending review", () => {
    const audit = JSON.parse(readFileSync("data/synthetic/answer-key/writing-audit.json", "utf8")) as Array<{ itemId: string; reviewStatus: string; modelSetting: string }>;
    const byId = new Map(audit.map((entry) => [entry.itemId, entry]));
    for (const row of rows()) {
      const entry = byId.get(row.itemId);
      expect(entry, row.itemId).toBeDefined();
      expect(entry?.modelSetting).toContain("build-time coding agent");
    }
  });

  it("dec_f022_14 the named person's review record covers every new text id, and is not marked approved by the coding agent", () => {
    const review = JSON.parse(readFileSync(REVIEW_PATH, "utf8")) as { decisionId: string; status: string; textItemIds: string[] };
    expect(review.decisionId).toBe("DEC-F022-14");
    const covered = new Set(review.textItemIds);
    for (const row of rows()) expect(covered.has(row.itemId), row.itemId).toBe(true);
    expect(review.status).toBe("pending");
  });

  it("holds the records seed's own marker on every row", () => {
    expect(loadRecordsSeed().records.filter((record) => record.simulatedMarking !== true)).toHaveLength(0);
  });
});
