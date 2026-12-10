// T093 (T-MCK-01; FR-026, SIM-MCK-16, SIM-MCK-17; data-model section 10): the records mock describes F-006's changes.
// RS-09 and RS-10 say they are settings-driven; the "left out" list no longer names the role and action model and
// names the role-rights copy as sandbox evidence; F-008's RS-14 entry is kept; the owning teams and column profile the
// platform match check reads (FR-037) are described.
//
// Two parts of T093 cannot pass while F-005's and F-008's tests must pass unchanged, so they are stated as todo:
// - F-006's RS-14 (the bound scope action) to RS-17 in the rule list: tests/unit/records-mock-rules.test.ts requires
//   the list to be exactly RS-01 to RS-14, each once; and the RS-14 id clash with F-008 waits for CR-F006-02.
// - MOCK_VERSION 1.1.0: tests/unit/records-mock-description.test.ts requires mockVersion "1.0.0".
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { describeRecordStoreMock } from "../../mocks/record-store/description";

const description = describeRecordStoreMock();
const ruleText = (ruleId: string) => description.rules.filter((rule) => rule.ruleId === ruleId).map((rule) => rule.summary).join(" ");
const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ mockSeedForm: Record<string, unknown> }> };
const settingOf = <T>(settingKey: string): T =>
  JSON.parse(String(seed.records.find((record) => record.mockSeedForm.srih_key === settingKey)?.mockSeedForm.srih_value)) as T;

describe("T-MCK-01 the records mock describes F-006's rules (FR-026)", () => {
  it("states RS-09 as changed: clearance per scope from the persona's groups and the seeded settings, hub-wide included", () => {
    expect(ruleText("RS-09")).toContain("identity.hubGroupClearances");
    expect(ruleText("RS-09")).toMatch(/hub-wide/);
  });

  it("states RS-10 as changed: hidden fields from access.hiddenFields and access.columnProfileRoles", () => {
    expect(ruleText("RS-10")).toContain("access.hiddenFields");
    expect(ruleText("RS-10")).toContain("access.columnProfileRoles");
  });

  it("keeps F-008's RS-14 entry for its four security tables", () => {
    expect(ruleText("RS-14")).toMatch(/F-008's four security tables/);
  });

  it("fr_025 describes F-023's two rules, and no longer leaves the rating out", () => {
    expect(ruleText("RS-20")).toMatch(/likelihood times consequence/);
    expect(ruleText("RS-21")).toMatch(/srih_riskescalations and srih_escalationevents/);
    expect(description.leftOut.join(" ")).not.toMatch(/rating/);
  });

  it("fr_011 describes F-021's RS-22 and the amended RS-12 (a removed commitment is restored)", () => {
    expect(ruleText("RS-22")).toMatch(/srih_commitmenthistories/);
    expect(ruleText("RS-22")).toMatch(/closure note reads as null/);
    expect(ruleText("RS-12")).toMatch(/commitment that holds a removal/);
  });

  it("fr_004 describes F-025's rule RS-24 (RS-22 and RS-23 are F-021's, merged first): assessments are created and read only", () => {
    expect(ruleText("RS-24")).toMatch(/srih_assessments are created and read only/);
    expect(ruleText("RS-24")).toMatch(/403/);
  });

  it("fr_009 describes F-024's RS-25, RS-26 and RS-27 (the document's parent, its links and its history; F-025 took RS-24 first)", () => {
    expect(ruleText("RS-25")).toMatch(/srih_parenttable or srih_parentrecord/);
    expect(ruleText("RS-26")).toMatch(/srih_linkedrecord/);
    expect(ruleText("RS-27")).toMatch(/srih_documenthistories/);
    expect(ruleText("RS-27")).toMatch(/never deleted/);
  });

  it("no longer lists the role and action model as left out, and names the role-rights copy as sandbox evidence", () => {
    const leftOut = description.leftOut.join(" ");
    expect(leftOut).not.toMatch(/role and action model/);
    expect(leftOut).toContain("Role privileges are copied from `role-rights` as a table; the real store's security roles are the sandbox evidence");
  });

  it("describes the owning team per (scope, level) and the column profile the platform match check reads (FR-037)", () => {
    expect(description.owningTeams).toEqual(settingOf("identity.hubGroupClearances"));
    expect(description.columnProfile.holderRoles).toEqual(settingOf("access.columnProfileRoles"));
    expect([...description.columnProfile.securedFields].sort()).toEqual([...settingOf<string[]>("access.hiddenFields")].sort());
  });

  it.todo("lists F-006's RS-14 (bound scope action), RS-15, RS-16 and RS-17: blocked by tests/unit/records-mock-rules.test.ts (exactly RS-01 to RS-14, each once) and by CR-F006-02 (RS-14 id clash)");
  it.todo("states MOCK_VERSION 1.1.0: blocked by tests/unit/records-mock-description.test.ts, which requires mockVersion 1.0.0");
});
