// F-027 T026 (T-RF-03, view and drill parts; FR-010, FS-ACC-03): the records change after the report's last refresh, in
// the records store only. The reporting service still returns their rows, so only the hub's live second check can keep
// them out of the next view.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FIXED_VIEWERS, type ViewerKey } from "../../data/synthetic/reports-answer-key";
import { captureOutput } from "../helpers/assistant-ask";
import { allText, sectionsOf } from "../helpers/ooxml-package";
import { boardPack, exportView, fileOf, fileTables, viewTables, type ShownView } from "../helpers/reports-export";
import { everythingShown, startReportsSystem, viewPath, WIDEST_QUERY, type ReportsSystem } from "../helpers/reports-system";

const INTERACTIONS = "srih_interactions";
let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

const interactionRows = async (viewer: ViewerKey) => {
  const view = viewer === "V1-NET-ENG-GEN" ? "engager" : "executive";
  const shown = await everythingShown(hub, viewer, view, WIDEST_QUERY);
  return { ...shown, interactions: shown.rows.filter((row) => row.kind === "interaction") };
};

describe("T-RF-03 a record closed to the viewer after the refresh is gone from the next request", () => {
  it("holds neither the raised record nor the moved one, keeps a control record and records access.mismatch", async () => {
    const records = hub.system.records;
    const before = await interactionRows("V1-NET-ENG-GEN");
    const executiveIds = new Set((await interactionRows("V4-EXEC-RES")).interactions.map((row) => row.id));
    const shared = before.interactions.filter((row) => executiveIds.has(row.id));
    const unique = [...new Map(shared.map((row) => [row.id, row])).values()];
    // Three interactions both viewers are shown, told apart by their subjects.
    const [raised, moved, control] = unique.filter((row, index) => unique.findIndex((other) => other.label === row.label) === index);
    expect(control).toBeDefined();

    const stored = records.readRows(INTERACTIONS);
    const restricted = stored.find((row) => row.srih_sensitivity === 100000002)!;
    const retail = stored.find((row) => row.srih_scope === 100000001)!;
    records.changeRow(INTERACTIONS, raised.id, { srih_sensitivity: restricted.srih_sensitivity });
    records.changeRow(INTERACTIONS, moved.id, { srih_scope: retail.srih_scope });
    // V4 holds both team scopes, so the moved record is only closed to V4 once V4 holds Network alone.
    records.changeUserAccess(FIXED_VIEWERS["V4-EXEC-RES"], { scopes: ["network"] });

    for (const viewer of ["V1-NET-ENG-GEN", "V4-EXEC-RES"] as const) {
      const output = captureOutput();
      const after = await interactionRows(viewer);
      output.stop();
      const everything = after.texts.join("\n");
      for (const gone of [raised, moved]) {
        expect(everything, `${viewer}: id`).not.toContain(gone.id);
      }
      expect(after.interactions.map((row) => row.id), `${viewer}: control`).toContain(control.id);
      expect(output.lines.join(""), viewer).toContain('"diagnostic":"access.mismatch"');
    }
    const afterOwn = await interactionRows("V1-NET-ENG-GEN");
    expect(afterOwn.interactions.length).toBeLessThan(before.interactions.length);
    records.reset();
    // Why 300 s: it reads every drill-through page of the view twice, about 80 s alone and over 120 s beside other tests.
  }, 300_000);

  // T046: the export and board-pack parts. A file holds figures and escalated titles, so the proof is both: the raised
  // record's title is gone, and the counts are those of the view after the change, not before it.
  it("keeps the same records out of the xlsx, docx and board pack", async () => {
    const records = hub.system.records;
    const shownTo = async (viewer: ViewerKey, view: "engager" | "executive" | "board") => (await hub.get(viewer, viewPath(view, WIDEST_QUERY))).body as ShownView;
    const before = { engager: await shownTo("V1-NET-ENG-GEN", "engager"), executive: await shownTo("V4-EXEC-RES", "executive") };
    const escalated = before.executive.areas.find((area) => area.area === "escalated-risks")!.escalated!;
    const [raisedRisk, controlRisk] = escalated as unknown as Array<{ riskId: string; title: string }>;
    const [raised] = (await interactionRows("V1-NET-ENG-GEN")).interactions;
    records.changeRow("srih_risks", raisedRisk.riskId, { srih_sensitivity: 100000002 });
    records.changeRow(INTERACTIONS, raised.id, { srih_sensitivity: 100000002 });

    try {
      const engager = await shownTo("V1-NET-ENG-GEN", "engager");
      const executive = await shownTo("V4-EXEC-RES", "executive");
      const board = await shownTo("V4-EXEC-RES", "board");
      expect(viewTables(engager)).not.toEqual(viewTables(before.engager));
      expect(viewTables(executive)).not.toEqual(viewTables(before.executive));

      const files = [
        ...(["xlsx", "docx"] as const).map((format) => ({ viewer: "V1-NET-ENG-GEN" as const, view: "engager" as const, format, shown: engager })),
        ...(["xlsx", "docx"] as const).map((format) => ({ viewer: "V4-EXEC-RES" as const, view: "executive" as const, format, shown: executive })),
      ];
      for (const { viewer, view, format, shown } of files) {
        const file = fileOf(await exportView(hub, viewer, view, format, WIDEST_QUERY));
        expect(fileTables(sectionsOf(file, format)), `${viewer} ${format}`).toEqual(viewTables(shown));
        expect(allText(file), `${viewer} ${format}`).not.toContain(raisedRisk.title);
      }
      const pack = fileOf(await boardPack(hub, "V4-EXEC-RES", WIDEST_QUERY));
      expect(fileTables(sectionsOf(pack, "pptx"))).toEqual(viewTables(board));
      expect(allText(pack)).not.toContain(raisedRisk.title);
      // The control: the other escalated risk is still in the executive's file.
      expect(allText(fileOf(await exportView(hub, "V4-EXEC-RES", "executive", "docx", WIDEST_QUERY)))).toContain(controlRisk.title);
    } finally {
      records.reset();
    }
  }, 180_000);

  it("answers 503 and no view when the records store cannot be read", async () => {
    hub.system.records.setFault("down");
    try {
      const reply = await hub.get("V4-EXEC-RES", viewPath("executive"), randomUUID());
      expect(reply.status).toBe(503);
      expect(reply.body).not.toHaveProperty("areas");
    } finally {
      hub.system.records.setFault("none");
      hub.system.records.reset();
    }
  });
});
