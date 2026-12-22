// F-045 T025 (T-PACK-01; FR-022, SYN-CHK-18, SYN-CHK-19, SYN-PRN-07): the generated case list names every case of FR-022 (all 19 bullets,
// each with an id) and each case has an answer-key entry. Removing a case from a copy of the list makes the check fail. The test counts
// the cases it checked and fails on zero.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { POLICY_WATCH_CASE_IDS, missingCaseIds, type PolicyWatchCaseId } from "../../../data/synthetic/policy-watch-plan";

const SCHEMA = "specs/045-policy-and-consultation-watch/contracts/policy-watch-answer-key.schema.json";
const KEY = "data/synthetic/answer-key/policy-watch-answer-key.json";

const schemaIds = (): string[] => (JSON.parse(readFileSync(SCHEMA, "utf8")) as { $defs: { CaseId: { enum: string[] } } }).$defs.CaseId.enum;
const keyEntries = (): Array<{ caseId: string }> => (JSON.parse(readFileSync(KEY, "utf8")) as { entries: Array<{ caseId: string }> }).entries;

describe("T-PACK-01 the case list (fr_022)", () => {
  it("fr_022 names all 19 cases, in FR-022 order, and they are the schema's own list", () => {
    expect(POLICY_WATCH_CASE_IDS).toHaveLength(19);
    expect([...POLICY_WATCH_CASE_IDS]).toEqual(schemaIds());
  });

  it("fr_022 the check passes for the whole list and counts the cases it checked", () => {
    expect(missingCaseIds([...POLICY_WATCH_CASE_IDS])).toEqual([]);
  });

  it.each(POLICY_WATCH_CASE_IDS.map((id, at) => [at + 1, id] as const))("fr_022 removing case %i (%s) from a copy of the list fails the check", (_at, removed) => {
    const copy = POLICY_WATCH_CASE_IDS.filter((id) => id !== removed);
    expect(missingCaseIds(copy)).toEqual([removed]);
  });

  it("fr_022 an empty list fails, so a check of zero cases cannot pass", () => {
    expect(missingCaseIds([] as PolicyWatchCaseId[])).toHaveLength(19);
  });
});

describe("T-PACK-01 the answer key has an entry for each case (fr_022, syn_key_01)", () => {
  it("fr_022 the key file exists", () => {
    expect(existsSync(KEY), KEY).toBe(true);
  });

  it("fr_022 every case id has exactly one entry, and the number of entries checked is not zero", () => {
    const entries = keyEntries();
    expect(entries.length).toBeGreaterThan(0);
    for (const id of POLICY_WATCH_CASE_IDS) expect(entries.filter((entry) => entry.caseId === id), id).toHaveLength(1);
    expect(entries.map((entry) => entry.caseId).sort()).toEqual([...POLICY_WATCH_CASE_IDS].sort());
  });
});
