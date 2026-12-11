// F-027 T016 (T-MCK-07; SIM-MCK-17, SIM-M365-03, SIM-M365-05): the reports mock describes itself: its version, the
// interface it copies, rules RPT-01 to RPT-12, the row rules it holds and what it leaves out.
import { describe, expect, it } from "vitest";
import { describeReportsMock } from "../../mocks/reports/description";
import { reportsSeed } from "../support/reports-pack-files";

const rowRules = reportsSeed().rowRules as Parameters<typeof describeReportsMock>[0];
const description = describeReportsMock(rowRules);

describe("T-MCK-07 the mock's description", () => {
  it("states its version, the interface it copies and that interface's version", () => {
    expect(description).toMatchObject({ mockVersion: "1.0.0", contractVersion: "1.0.0", simulated: true });
    expect(description.copies).toContain("Power BI REST API v1.0");
  });

  it("lists rules RPT-01 to RPT-12, each with its words", () => {
    expect(description.rules.map((rule) => rule.ruleId)).toEqual(Array.from({ length: 12 }, (_, index) => `RPT-${String(index + 1).padStart(2, "0")}`));
    expect(description.rules.filter((rule) => rule.summary.length < 20)).toEqual([]);
  });

  it("holds the seven row rules", () => {
    expect(description.rowRules).toHaveLength(7);
    expect(description.rowRules.map((rule) => rule.ruleId)).toEqual(rowRules.map((rule) => rule.ruleId));
  });

  it.each(["rendered report", "row-level security", "speed", "theme", "export files", "change notifications"])("says it leaves out: %s", (words) => {
    expect(description.leftOut.join(" ").toLowerCase()).toContain(words);
  });
});
