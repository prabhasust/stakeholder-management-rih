// F-042 T027 (DEC-F042-13, P7, P16; FR-009): the report audiences setting. A missing or invalid file refuses every push.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadReportAudiences, REPORT_AUDIENCES_PATH } from "../../services/bff/src/exports/report-audiences";

const folder = mkdtempSync(join(tmpdir(), "report-audiences-"));
const fileWith = (name: string, text: string): string => {
  const path = join(folder, name);
  writeFileSync(path, text);
  return path;
};

describe("the shipped setting", () => {
  it("holds RPT-EXEC-001 with dataset DS-EXEC-001, tables commitment and risk, audience Network at General", () => {
    const read = loadReportAudiences(REPORT_AUDIENCES_PATH);
    expect(read.status).toBe("ok");
    if (read.status !== "ok") return;
    expect(read.reports).toEqual([{ reportId: "RPT-EXEC-001", datasetId: "DS-EXEC-001", tables: ["commitment", "risk"], audience: { scopes: ["network"], highestSensitivity: "general" } }]);
  });
});

describe("a file that is not valid refuses every push (fail closed)", () => {
  it.each([
    ["is missing", join(folder, "no-such-file.json")],
    ["is not JSON", fileWith("not-json.json", "{ nope")],
    ["has another version", fileWith("version.json", JSON.stringify({ version: "2.0.0", reports: [{ reportId: "RPT-A", datasetId: "DS-A", tables: ["risk"], audience: { scopes: ["network"], highestSensitivity: "general" } }] }))],
    ["names a table a report cannot carry", fileWith("table.json", JSON.stringify({ version: "1.0.0", reports: [{ reportId: "RPT-A", datasetId: "DS-A", tables: ["interaction"], audience: { scopes: ["network"], highestSensitivity: "general" } }] }))],
    ["names a level above sensitive", fileWith("level.json", JSON.stringify({ version: "1.0.0", reports: [{ reportId: "RPT-A", datasetId: "DS-A", tables: ["risk"], audience: { scopes: ["network"], highestSensitivity: "restricted" } }] }))],
    ["holds no report", fileWith("empty.json", JSON.stringify({ version: "1.0.0", reports: [] }))],
    ["holds an undeclared property", fileWith("extra.json", JSON.stringify({ version: "1.0.0", extra: 1, reports: [{ reportId: "RPT-A", datasetId: "DS-A", tables: ["risk"], audience: { scopes: ["network"], highestSensitivity: "general" } }] }))],
  ])("%s", (_name, path) => {
    expect(loadReportAudiences(path).status).toBe("invalid");
  });
});
