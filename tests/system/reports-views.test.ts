// F-027 T028 (T-VIEW-01 server part, T-NA-01; FR-001, FR-002, FR-009, FR-048, FS-RPT-02): which views each viewer opens and lands
// on, and that no "needs attention" list is made up while its source is not built.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ViewerKey } from "../../data/synthetic/reports-answer-key";
import {
  BUSINESS_VIEWERS, DASHBOARDS, startReportsSystem, viewPath, viewsOf, type ReportsSystem,
} from "../helpers/reports-system";

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

describe("T-VIEW-01 views and landing view", () => {
  it.each(BUSINESS_VIEWERS)("%s: the views of the answer key, landing on the first of Executive and Engager", async (viewer) => {
    const reply = await hub.get(viewer, DASHBOARDS);
    const expected = viewsOf(viewer);

    expect(reply.status).toBe(200);
    expect(reply.body.views).toEqual(expected);
    expect(reply.body.landingView).toBe(expected.includes("executive") ? "executive" : "engager");
  });

  it.each<[ViewerKey, boolean, boolean]>([
    ["V1-NET-ENG-GEN", true, false], ["V3-RET-ENG-GEN", false, false], ["V4-EXEC-RES", true, true], ["V6-SEL-RES", true, true],
  ])("%s: may export %s, may produce the board pack %s", async (viewer, mayExport, mayProduceBoardPack) => {
    const reply = await hub.get(viewer, DASHBOARDS);
    expect(reply.body).toMatchObject({ mayExport, mayProduceBoardPack });
  });

  it("refuses an engager the Executive view with 403, and logs it", async () => {
    const requestId = randomUUID();
    const reply = await hub.get("V1-NET-ENG-GEN", viewPath("executive"), requestId);

    expect(reply.status).toBe(403);
    expect(reply.body).not.toHaveProperty("areas");
    const entries = hub.system.records.accessLogRows().filter((row) => row.srih_requestid === requestId);
    expect(entries).toHaveLength(1);
    // A refused entry's security event is access.denied (F-006 security-events.ts).
    const events = hub.system.saas.accessEvents().filter((event) => event.requestId === requestId);
    expect(events.map((event) => event.outcome)).toEqual(["refused"]);
  });

  it("T-NA-01 every view says there is nothing to say about what needs attention", async () => {
    for (const view of viewsOf("V6-SEL-RES")) {
      const reply = await hub.get("V6-SEL-RES", viewPath(view));
      expect(reply.body.needsAttention, view).toBeNull();
    }
  });
});
