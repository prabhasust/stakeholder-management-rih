// F-027 (FR-017; PR review): a long table goes on over further slides, so that no row runs off the foot of one.
import { describe, expect, it } from "vitest";
import type { ExportContent } from "../../services/bff/src/reports/export-content";
import { pptxOf } from "../../services/bff/src/reports/ooxml/pptx";
import { packageProblems, sectionsOf } from "../helpers/ooxml-package";

const rows = Array.from({ length: 95 }, (_, index) => [`Organisation ${index + 1}`, index]);
const content: ExportContent = {
  title: "Dashboards: Executive view", notes: [], header: "Sensitivity: General", footer: "Sensitivity: General",
  sensitivity: "general", tables: [{ title: "Key relationships", columns: ["Organisation", "Stakeholders"], rows }],
};

describe("the presentation of a long table", () => {
  it("fr_017 goes on over further slides, with the heading row on each and every row once", () => {
    const file = pptxOf(content);

    expect(packageProblems(file, "pptx")).toEqual([]);
    const slides = sectionsOf(file, "pptx").slice(1);
    expect(slides.map((slide) => slide.title)).toEqual(["Key relationships", "Key relationships (continued)", "Key relationships (continued)"]);
    for (const slide of slides) {
      expect(slide.rows[0]).toEqual(["Organisation", "Stakeholders"]);
      expect(slide.rows.length - 1).toBeLessThanOrEqual(40);
    }
    expect(slides.flatMap((slide) => slide.rows.slice(1))).toEqual(rows.map(([name, count]) => [name, String(count)]));
  });

  it("fr_017 keeps one slide for a table with no row", () => {
    const empty = { ...content, tables: [{ ...content.tables[0], rows: [] }] };

    expect(sectionsOf(pptxOf(empty), "pptx")).toHaveLength(2);
  });
});
