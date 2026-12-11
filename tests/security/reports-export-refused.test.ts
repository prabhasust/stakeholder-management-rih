// F-027 T046 (T-EXP-02; FR-017, FS-ACC-02, NFR-SEC-D03, SC-007): a viewer without the export right gets no file, and
// the refusal is on the record.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { EXPORT_FORMATS, exportView } from "../helpers/reports-export";
import { REFUSED_VIEWERS, startReportsSystem, viewPath, type ReportsSystem } from "../helpers/reports-system";

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

const entriesOf = (requestId: string) => hub.system.records.accessLogRows().filter((row) => row.srih_requestid === requestId);

describe("T-EXP-02 no export without the right", () => {
  it("refuses an engager who opens the view but may export only their own records, and logs it", async () => {
    expect((await hub.get("V3-RET-ENG-GEN", viewPath("engager"))).status).toBe(200);

    for (const format of EXPORT_FORMATS) {
      const requestId = randomUUID();
      const reply = await exportView(hub, "V3-RET-ENG-GEN", "engager", format, {}, { requestId });

      expect(reply.status, format).toBe(403);
      expect(reply.json().type, format).toBe("urn:srih:problem:not_allowed");
      expect(entriesOf(requestId), format).toHaveLength(1);
    }
  });

  it.each(REFUSED_VIEWERS)("refuses %s, who opens no dashboard", async (viewer) => {
    const reply = await exportView(hub, viewer, "engager", "xlsx");
    expect(reply.status).toBe(403);
    expect(reply.headers["content-disposition"]).toBeUndefined();
  });
});
