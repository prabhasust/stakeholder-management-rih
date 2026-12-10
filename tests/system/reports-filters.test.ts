// F-027 T030 (T-FILT-01; FR-005, FS-RPT-03, BRU-001): each filter and all of them together match the answer key, the
// reply says in words what is applied, and a period the hub does not take is refused naming the field.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  caseQuery, figuresOfReply, keyFigures, queryOf, rowsPath, shownFigures, startReportsSystem, viewPath, type ReportsSystem, type ViewReply,
} from "../helpers/reports-system";
import { reportsKey } from "../support/reports-pack-files";

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

describe("T-FILT-01 filters", () => {
  const filtered = reportsKey().filterCases.filter((filterCase) => filterCase.filterCaseId !== "FC-00");

  it.each(filtered)("$filterCaseId matches the key for an executive", async (filterCase) => {
    const reply = await hub.get("V4-EXEC-RES", viewPath("executive", queryOf(filterCase)));

    expect(reply.status).toBe(200);
    expect(figuresOfReply(reply.body)).toEqual(shownFigures(keyFigures("executive", "V4-EXEC-RES", filterCase.filterCaseId).figures!));
    expect(reply.body.filters).toMatchObject(queryOf(filterCase).organisation ? { organisation: { id: filterCase.organisation } } : {});
  });

  it("starts the Engager view on the viewer's own records, which owner=any clears", async () => {
    const own = await hub.get("V1-NET-ENG-GEN", viewPath("engager"));
    const all = await hub.get("V1-NET-ENG-GEN", viewPath("engager", { owner: "any" }));

    expect(own.body.filters.owner).toBe("me");
    expect(all.body.filters.owner).toBe("any");
    expect(own.body.filterChoices.owners).toEqual(["me", "any"]);
    const total = (body: ViewReply) => Object.values(figuresOfReply(body)).reduce((sum, count) => sum + count, 0);
    expect(total(all.body)).toBeGreaterThan(total(own.body));
  });

  it("states the default period and the filters in words", async () => {
    const plain = await hub.get("V4-EXEC-RES", viewPath("executive"));
    // The default has no end date for commitments and open risks, and the words say so (T074).
    expect(plain.body.filters).toMatchObject({
      owner: "any", from: "2025-12-01", to: "2026-12-01",
      statement: "Owner: Everyone · 1 Dec 2025 to 1 Dec 2026 · Includes later commitments, and open and escalated risks of any age",
    });

    const all = await hub.get("V4-EXEC-RES", viewPath("executive", caseQuery("FC-ALL")));
    expect(all.body.filters.statement).toMatch(/^Role: .+ · Topic: .+ · Organisation: .+ · Owner: Me · \d{1,2} [A-Z][a-z]{2} \d{4} to \d{1,2} [A-Z][a-z]{2} \d{4}$/);
    expect(all.body.filters.role.name).not.toBe("");
  });

  it("gives every area an empty state when nothing matches", async () => {
    const reply = await hub.get("V4-EXEC-RES", viewPath("executive", caseQuery("FC-NONE-MATCH")));
    const areas = (reply.body as ViewReply).areas;

    const empty = areas.filter((area) => ["key-relationships", "engagement-activity"].includes(area.area));
    expect(empty.map((area) => area.figures)).toEqual([[], []]);
    expect(figuresOfReply(reply.body)).toEqual(shownFigures(keyFigures("executive", "V4-EXEC-RES", "FC-NONE-MATCH").figures!));
  });

  // Settings the seed does not hold are written over two rows the reports do not read; the reset puts them back.
  async function withReportSettings(settings: Record<string, string>, steps: () => Promise<void>): Promise<void> {
    const spareRows = hub.system.records.readRows("srih_settings")
      .filter((row) => row.srih_key === "ai.enabled" || row.srih_key === "assistant.suggestedQuestions");
    Object.entries(settings).forEach(([key, value], index) => {
      hub.system.records.changeRow("srih_settings", String(spareRows[index].srih_settingid), { srih_key: key, srih_value: value });
    });
    try {
      await steps();
    } finally {
      hub.system.records.reset();
    }
  }

  it("fr_005 takes the default period and the rows of a page from the hub's settings", async () => {
    await withReportSettings({ "reports.periodMonths": "6", "reports.drillPageSize": "3" }, async () => {
      const view = await hub.get("V4-EXEC-RES", viewPath("executive"));
      expect(view.body.filters).toMatchObject({ from: "2026-06-01", to: "2026-12-01" });

      const rows = await hub.get("V4-EXEC-RES", rowsPath("executive", "outstanding-commitments/state:open"));
      expect(rows.status, rows.text).toBe(200);
      expect(rows.body.pageSize).toBe(3);
      expect(rows.body.rows).toHaveLength(3);
    });
  });

  it("fr_005 keeps the defaults of 12 months and 25 rows for a setting that is not a whole number in range", async () => {
    await withReportSettings({ "reports.periodMonths": "36", "reports.drillPageSize": "0" }, async () => {
      const view = await hub.get("V4-EXEC-RES", viewPath("executive"));
      expect(view.body.filters.from).toBe("2025-12-01");

      const rows = await hub.get("V4-EXEC-RES", rowsPath("executive", "outstanding-commitments/state:open"));
      expect(rows.body.pageSize).toBe(25);
    });
  });

  it.each<[string, Record<string, string>, string]>([
    ["from after to", { from: "2026-06-02", to: "2026-06-01" }, "from"],
    ["a span over 36 months", { from: "2023-11-30", to: "2026-12-01" }, "from"],
    ["a date that does not exist", { from: "2026-02-30" }, "from"],
    ["a role that is not an id", { role: "chair" }, "role"],
    ["an owner who is a person", { owner: "0e5a1000-0000-5000-8000-52ba8824e709" }, "owner"],
  ])("refuses %s with 400 naming the field", async (_name, query, field) => {
    const reply = await hub.get("V4-EXEC-RES", viewPath("executive", query));
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe(field);
  });
});
