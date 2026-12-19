// F-042 T031 (T-DCF-01 for all three; FR-012, NFR-PRV-04, SYN-SEED-04): the eight-class item the generator seeded in each target. With
// the target approved for `general` only, the `general` field passes and the other seven classes are named and dropped, with no value.
// P10: the expected result is the answer key's entry for each target, counted through the T039 helper, which fails on 0.
import { describe, expect, it } from "vitest";
import { filterDataClasses } from "../../connectors/shared/data-class-filter";
import { expectRanAtLeastOne, runAnswerKeyCases, type AnswerKeyCase } from "../helpers/answer-key-cases";
import { expectationsFor } from "../helpers/export-expectations";
import { seedRecordsOf } from "../helpers/wider-mock-harness";

const SEEDS: Record<string, string> = { "SYS-016": "sys-016", "SYS-025": "sys-025", "SYS-026": "sys-026" };

describe("T-DCF-01 the eight-class item of each target", () => {
  it("passes only the general field and names the other seven classes, never a value", () => {
    const entries = expectationsFor("T-DCF-01");
    const cases: Array<AnswerKeyCase<(typeof entries)[number]>> = entries.map((entry) => ({ name: String(entry.target), expected: entry }));
    expect(cases).toHaveLength(3);
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => {
      const item = seedRecordsOf(SEEDS[name]).find((candidate) => candidate.itemId === `PACK-REF-90${name.slice(-3)}`);
      const fields = (item?.mockSeedForm as { eightClassFields?: Record<string, string> } | undefined)?.eightClassFields;
      expect(fields, `${name} has an eight-class item`).toBeDefined();
      // Each field is named for its class, as the seed names them, so the field-to-class map is the identity.
      const filtered = filterDataClasses({ value: fields as Record<string, unknown>, approvedDataClasses: Object.fromEntries(Object.keys(fields!).map((key) => [key, key])), targetApprovedDataClasses: ["general"], processingLocation: "Australia" });
      expect(filtered.value, name).toEqual(expected.passingFields);
      expect([...filtered.omittedFieldNames].sort(), name).toEqual([...(expected.droppedClasses ?? [])].sort());
      expect(JSON.stringify(filtered.omittedFieldNames), name).not.toMatch(/Synthetic/);
    }));
  });
});
