// F-027 T046 (T-PACK-01 server part; FR-020, SC-007, FS-RPT-07): one request gives the board users one presentation of the Board
// view; a relationship owner, who may export but does not open the Board view, gets none.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ViewerKey } from "../../data/synthetic/reports-answer-key";
import { packageProblems, partsOf, sectionsOf, slideNames } from "../helpers/ooxml-package";
import { boardPack, fileOf, fileTables, viewTables, type ShownView } from "../helpers/reports-export";
import { startReportsSystem, viewPath, type ReportsSystem } from "../helpers/reports-system";

const BOARD_USERS: ViewerKey[] = ["V4-EXEC-RES", "V5-EXEC-GEN", "V6-SEL-RES"];
const OTHER_EXPORTERS: ViewerKey[] = ["V1-NET-ENG-GEN", "V2-NET-ENG-RES"];

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

const entriesOf = (requestId: string) => hub.system.records.accessLogRows().filter((row) => row.srih_requestid === requestId);

describe("T-PACK-01 the board pack", () => {
  it.each(BOARD_USERS)("%s gets one marked presentation of the Board view, logged", async (viewer) => {
    const shown = (await hub.get(viewer, viewPath("board"))).body as ShownView;
    const requestId = randomUUID();

    const reply = await boardPack(hub, viewer, {}, { requestId });
    const file = fileOf(reply);

    expect(reply.headers["content-disposition"]).toMatch(/^attachment; filename="srih-board-pack-\d{4}-\d{2}-\d{2}\.pptx"$/);
    expect(reply.headers["x-srih-sensitivity"]).toMatch(/^(general|sensitive)$/);
    expect(packageProblems(file, "pptx")).toEqual([]);
    // The title slide, the headline totals and one slide for each area.
    expect(slideNames(partsOf(file))).toHaveLength(shown.areas.length + 2);
    expect(shown.areas).toHaveLength(5);
    expect(sectionsOf(file, "pptx")[0].title).toBe("Board pack");
    expect(fileTables(sectionsOf(file, "pptx"))).toEqual(viewTables(shown));
    expect(entriesOf(requestId).length).toBeGreaterThan(0);
    expect(String(entriesOf(requestId)[0].srih_detail)).toContain("door=board-pack");
  }, 120_000);

  it.each(OTHER_EXPORTERS)("refuses %s and logs it", async (viewer) => {
    const requestId = randomUUID();
    const reply = await boardPack(hub, viewer, {}, { requestId });

    expect(reply.status).toBe(403);
    expect(entriesOf(requestId)).toHaveLength(1);
  });
});
