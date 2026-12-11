// F-027 T046 (T-EXP-05; FR-017, threat X-01): a title that looks like a formula, or holds XML's special characters, is
// only ever text in the file.
import { describe, expect, it } from "vitest";
import type { ExportContent } from "../../services/bff/src/reports/export-content";
import { docxOf } from "../../services/bff/src/reports/ooxml/docx";
import { pptxOf } from "../../services/bff/src/reports/ooxml/pptx";
import { xlsxOf } from "../../services/bff/src/reports/ooxml/xlsx";
import { allText, packageProblems, partsOf, sectionsOf } from "../helpers/ooxml-package";

const FORMULAS = ["=1+1", "+SUM(A1)", "-2", "@cmd"];
const SPECIALS = "A <tag> & \"quoted\" 'single' ]]> end";

const content: ExportContent = {
  title: "Dashboards: Executive view",
  notes: [SPECIALS, "Bell\u0007and null\u0000removed"],
  header: "Sensitivity: General",
  footer: "Sensitivity: General · SIMULATED DATA",
  sensitivity: "general",
  tables: [{ title: "Escalated risks", columns: ["Risk", "Count"], rows: [...FORMULAS.map((title) => [title, 1]), [SPECIALS, 2]] }],
};

const WRITERS = { xlsx: xlsxOf, docx: docxOf, pptx: pptxOf };

describe("T-EXP-05 hostile titles are text", () => {
  it.each(["xlsx", "docx", "pptx"] as const)("%s is a valid package that keeps the words", (format) => {
    const file = WRITERS[format](content);

    expect(packageProblems(file, format)).toEqual([]);
    expect(allText(file)).toContain(SPECIALS);
    expect(allText(file)).toContain("Belland nullremoved");
  });

  it("writes no formula, and marks a value that looks like one with a leading apostrophe", () => {
    const file = xlsxOf(content);
    const sheets = [...partsOf(file)].filter(([name]) => name.startsWith("xl/worksheets/"));
    const rows = sectionsOf(file, "xlsx").find((sheet) => sheet.title === "Escalated risks")!.rows;

    expect(sheets.length).toBeGreaterThan(0);
    for (const [name, text] of sheets) expect(text, name).not.toMatch(/<f[\s>/]/);
    expect(rows.slice(1, 5).map((row) => row[0])).toEqual(FORMULAS.map((title) => `'${title}`));
  });
});
