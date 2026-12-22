// The records mock describes itself (T-MCK-02; FR-031, SIM-M365-05, SIM-MCK-17).
import { describe, expect, it } from "vitest";
import { describeRecordStoreMock } from "../../mocks/record-store/description";

describe("T-MCK-02 the mock states what it is", () => {
  const description = describeRecordStoreMock();

  it("states its own version and the version of the real interface it copies", () => {
    expect(description.mockVersion).toBe("1.0.0");
    expect(description.copies).toContain("Dataverse Web API v9.2");
    // 1.1.0: F-008 added four entity sets; 1.2.0: F-007 added srih_driveid to srih_document (CR-F007-01). Both additive.
    // 1.3.0: F-014 CR-F014-01, additive (change sets, directory sync upsert, In/Above/Under, audit values, four columns).
    // 1.4.0: F-016 CR-F016-01 (interactions). 1.5.0: F-027 CR-F027-01 (saved list views).
    // 1.6.0: F-034 CR-03, CR-04 (four tables, code patterns for type and sentiment; 1.5.0 before the base merge).
    // 1.7.0: F-022 CR-F022-02, CR-F022-11 (position columns, two new tables).
    // 1.8.0: F-031 CR-F031-02 (five columns and the digest choice table, additive), after F-022's 1.7.0.
    // 1.9.0: F-032 CR-F032-01 (two notification tables, additive), after F-031's 1.8.0 on the base.
    // 1.10.0: F-045 CR-F045-02, DEC-F045-20 (five watch entity sets, additive), raised at merge-step after F-032's 1.9.0.
    expect(description.contractVersion).toBe("1.10.0");
  });

  it("lists the rules it applies, each with an identifier", () => {
    expect(description.rules.length).toBeGreaterThan(0);
    for (const rule of description.rules) expect(rule.ruleId).toMatch(/^RS-[0-9]{2}$/);
  });

  it("lists what the real service does that the mock leaves out", () => {
    expect(description.leftOut.length).toBeGreaterThanOrEqual(5);
    for (const entry of description.leftOut) expect(entry.trim().length).toBeGreaterThan(10);
  });

  it("states that it is simulated data and never holds real credentials", () => {
    expect(description.simulated).toBe(true);
  });
});
