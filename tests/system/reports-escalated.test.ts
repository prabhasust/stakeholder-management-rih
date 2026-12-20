// F-027 T029 (T-AREA-02; FR-004, FS-RSK-02): the escalated list is the key's risks in the key's order, with the level and
// the escalating role in words; a risk whose flag is cleared leaves on the next view.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  BUSINESS_VIEWERS, caseQuery, keyFigures, startReportsSystem, viewPath, viewsOf, type ReportsSystem, type ViewReply,
} from "../helpers/reports-system";
import { seededReportRecords } from "../support/reports-key-records";

const records = seededReportRecords();
let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

const escalatedOf = (body: ViewReply) => body.areas.find((area) => area.area === "escalated-risks")?.escalated ?? [];

describe("T-AREA-02 escalated risks", () => {
  const cases = BUSINESS_VIEWERS.flatMap((viewer) => viewsOf(viewer).filter((view) => view !== "engager").map((view) => ({ viewer, view })));

  it.each(cases)("$viewer $view lists the key's risks, newest first", async ({ viewer, view }) => {
    const reply = await hub.get(viewer, viewPath(view, caseQuery("FC-00")));
    const rows = escalatedOf(reply.body);

    expect(rows.map((row) => row.riskId)).toEqual(keyFigures(view, viewer, "FC-00").escalatedOrder);
    for (const row of rows) {
      const level = String(records.get(row.riskId)!.form.srih_escalatedto);
      expect(row.level).toBe(level);
      if (view === "board") expect(row.level).toBe("board");
      expect(["risk-owner", "se-lead"]).toContain(row.escalatingRole);
      expect(row.escalatedOn).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      expect(row.link).toBe(`/risks/${row.riskId}`);
    }
  });

  it("a risk whose escalation is cleared is gone from the next view", async () => {
    const before = escalatedOf((await hub.get("V4-EXEC-RES", viewPath("executive"))).body);
    expect(before.length).toBeGreaterThan(0);
    hub.system.records.changeRow("srih_risks", before[0].riskId, { srih_escalated: false });

    const after = escalatedOf((await hub.get("V4-EXEC-RES", viewPath("executive"))).body);
    hub.system.records.reset();

    expect(after.map((row) => row.riskId)).toEqual(before.slice(1).map((row) => row.riskId));
    // Each view reads the whole seed, which F-031 grew (pack 2.32.0); the default five seconds is too tight, the check is unchanged.
  }, 60_000);
});
