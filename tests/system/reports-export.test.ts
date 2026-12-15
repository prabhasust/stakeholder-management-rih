// F-027 T046 (T-EXP-01; FR-017, FR-049, FR-007, FS-RPT-05): each export opens as a valid Office package and holds the
// same figures, filters and statement as the view the viewer is on, with nothing active in it. The package is checked
// against the format's rules; Office itself is not run.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ViewerKey, ViewId } from "../../data/synthetic/reports-answer-key";
import { allText, packageProblems, sectionsOf, slideNames, partsOf } from "../helpers/ooxml-package";
import { EXPORT_FORMATS, exportView, fileOf, fileTables, viewTables, type ShownView } from "../helpers/reports-export";
import { caseQuery, startReportsSystem, viewPath, type Query, type ReportsSystem } from "../helpers/reports-system";

const MEDIA_TYPES = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};
const MOST_BYTES = 20 * 1024 * 1024;
const CASES: Array<[ViewerKey, ViewId, Query]> = [
  ["V4-EXEC-RES", "executive", {}],
  ["V6-SEL-RES", "board", caseQuery("FC-DATE")],
  // A relationship owner holds the export right; "any" because their own records are none in the period.
  ["V1-NET-ENG-GEN", "engager", { owner: "any" }],
];

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

describe("T-EXP-01 an export holds what the screen holds", () => {
  it.each(CASES)("%s on the %s view, each format", async (viewer, view, filters) => {
    const shown = (await hub.get(viewer, viewPath(view, filters))).body as ShownView;
    const counted = viewTables(shown).flatMap((table) => table.rows);
    expect(counted.length).toBeGreaterThan(0);

    for (const format of EXPORT_FORMATS) {
      const reply = await exportView(hub, viewer, view, format, filters);
      const file = fileOf(reply);

      expect(reply.headers["content-type"], format).toBe(MEDIA_TYPES[format]);
      expect(reply.headers["content-disposition"], format).toMatch(new RegExp(`^attachment; filename="srih-${view}-\\d{4}-\\d{2}-\\d{2}\\.${format}"$`));
      expect(reply.headers["cache-control"], format).toBe("no-store");
      expect(file.length, format).toBeLessThanOrEqual(MOST_BYTES);
      expect(packageProblems(file, format), format).toEqual([]);
      expect(fileTables(sectionsOf(file, format)), format).toEqual(viewTables(shown));
      const text = allText(file);
      expect(text, format).toContain(shown.filters.statement);
      expect(text, format).toContain("Restricted records are not included in reports");
      expect(text, format).toMatch(/Figures last refreshed \d{1,2} \w{3} \d{4}, \d{1,2}:\d\d (am|pm)/);
    }
  }, 120_000);

  it.each(CASES)("fr_017 %s on the %s view: each format holds the four headline totals of the screen", async (viewer, view, filters) => {
    const shown = (await hub.get(viewer, viewPath(view, filters))).body as ShownView;
    const figuresOf = (id: string) => shown.areas.find((area) => area.area === id)?.figures ?? [];
    const sumOf = (id: string) => figuresOf(id).reduce((sum, figure) => sum + figure.count, 0);
    const totals = [
      ["Total", "Number"],
      ["Organisations engaged", String(new Set(figuresOf("key-relationships").map((figure) => figure.figureId.split(":")[1])).size)],
      ["Open risks", String(sumOf("current-risks"))],
      ["Confirmed interactions", String(sumOf("engagement-activity"))],
      ["Outstanding commitments", String(sumOf("outstanding-commitments"))],
    ];

    for (const format of EXPORT_FORMATS) {
      const sections = sectionsOf(fileOf(await exportView(hub, viewer, view, format, filters)), format);
      expect(sections.find((section) => section.title === "Headline totals")?.rows, format).toEqual(totals);
    }
  }, 120_000);

  it("puts a title slide, the headline totals and one slide for each area in the presentation", async () => {
    const shown = (await hub.get("V4-EXEC-RES", viewPath("executive"))).body as ShownView;
    const file = fileOf(await exportView(hub, "V4-EXEC-RES", "executive", "pptx"));

    expect(slideNames(partsOf(file))).toHaveLength(shown.areas.length + 2);
  });
});
