// F-027 T061 (data-model section 4.1; FR-017, FR-026): a file over 20 MB is not sent. The caller is told to narrow the
// filters, and the request is on the record as failed. A real report is far smaller, so the file writer is replaced.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { exportView } from "../helpers/reports-export";
import { startReportsSystem, type ReportsSystem } from "../helpers/reports-system";

vi.mock("../../services/bff/src/reports/ooxml/xlsx", () => ({ xlsxOf: () => Buffer.alloc(20 * 1024 * 1024 + 1) }));

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

describe("T-EXP a file over 20 MB", () => {
  it("fr_026 is refused with the words for it, and logged as failed", async () => {
    const requestId = randomUUID();

    const reply = await exportView(hub, "V4-EXEC-RES", "board", "xlsx", {}, { requestId });

    expect(reply.status).toBe(502);
    expect(reply.json()).toMatchObject({ type: "urn:srih:problem:bad_data", detail: "The file would be too large. Narrow the filters and try again." });
    const entries = hub.system.records.accessLogRows().filter((row) => row.srih_requestid === requestId);
    // The one request names every record it counted, which the access log writes as several parts of one entry.
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      expect(entry).toMatchObject({ srih_outcome: "failed" });
      expect(String(entry.srih_detail)).toContain("door=dashboard-export");
    }
  }, 120_000);
});
