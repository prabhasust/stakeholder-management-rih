// F-027 T070 (T-VIEW-02 export parts; FR-001, FR-002, FR-048, NFR-SEC-L01, FS-ACC-10): a role that opens no dashboard is
// refused on the two export routes, once logged and once as a security event, without the reporting service being asked.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sendRequest, type TestResponse } from "../helpers/identity-mock-harness";
import { boardPack, BOARD_PACK_PATH, exportPath, exportView } from "../helpers/reports-export";
import { REFUSED_VIEWERS, startReportsSystem, type ReportsSystem } from "../helpers/reports-system";

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

const mockCalls = () => hub.system.reports.mock.statusView(hub.system.reports.runId).requests.length;

/** One refusal: 403, one log entry and one security event of a refused request. */
function expectRefused(reply: TestResponse, requestId: string, what: string): void {
  expect(reply.status, what).toBe(403);
  expect(reply.json().type, what).toBe("urn:srih:problem:not_allowed");
  expect(hub.system.records.accessLogRows().filter((row) => row.srih_requestid === requestId), what).toHaveLength(1);
  const events = hub.system.saas.accessEvents().filter((event) => event.requestId === requestId);
  expect(events.map((event) => event.outcome), what).toEqual(["refused"]);
}

describe("T-VIEW-02 the export routes", () => {
  it.each(REFUSED_VIEWERS)("%s is refused both, and the reporting service is not asked", async (viewer) => {
    const before = mockCalls();

    const exportId = randomUUID();
    expectRefused(await exportView(hub, viewer, "executive", "xlsx", {}, { requestId: exportId }), exportId, "export");
    const packId = randomUUID();
    expectRefused(await boardPack(hub, viewer, {}, { requestId: packId }), packId, "board pack");

    expect(mockCalls()).toBe(before);
  });

  it("refuses an engager the export, and a relationship owner the board pack, without asking the service", async () => {
    const before = mockCalls();

    const engagerId = randomUUID();
    expectRefused(await exportView(hub, "V3-RET-ENG-GEN", "engager", "docx", {}, { requestId: engagerId }), engagerId, "V3");
    for (const viewer of ["V1-NET-ENG-GEN", "V2-NET-ENG-RES"] as const) {
      const requestId = randomUUID();
      expectRefused(await boardPack(hub, viewer, {}, { requestId }), requestId, viewer);
    }

    expect(mockCalls()).toBe(before);
  });

  it.each([exportPath("executive"), BOARD_PACK_PATH])("gives 401 with no token on %s", async (path) => {
    const reply = await sendRequest(hub.system.certificate, `${hub.system.addresses.backend}${path}`, {
      method: "POST", headers: { "content-type": "application/json", "idempotency-key": randomUUID() }, body: "{}",
    });
    expect(reply.status).toBe(401);
  });
});
