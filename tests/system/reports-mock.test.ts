// F-027 T016 (T-MCK-01; FR-038, SIM-MCK-07, SIM-MCK-13): in the started system the reports mock answers the three
// operations from its seed, and its status view names each request without any row content.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import { REPORTS_SEED_IDS } from "../../data/synthetic/reports-seed";
import { callReports, queryRows, REFRESHES_PATH, REPORT_PATH, rowsOf } from "../helpers/reports-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const VIEWER = FIXED_VIEWERS["V4-EXEC-RES"];

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("T-MCK-01 the three operations answer from the seed", () => {
  it("the report details name the seed's report and dataset", async () => {
    const reply = await callReports(system.reports, "GET", REPORT_PATH, { viewer: VIEWER });
    expect(reply.status).toBe(200);
    expect(reply.json).toMatchObject({ id: REPORTS_SEED_IDS.reportId, datasetId: REPORTS_SEED_IDS.datasetId, name: "Stakeholder dashboards (simulated)" });
  });

  it("the refresh history says the last refresh completed, before now", async () => {
    const reply = await callReports(system.reports, "GET", REFRESHES_PATH, { viewer: VIEWER });
    expect(reply.json.value).toEqual([{ status: "Completed", endTime: expect.any(String) }]);
    expect(Date.parse(reply.json.value[0].endTime)).toBeLessThan(Date.now());
  });

  it("the status view shows time, viewer, request id, report, table, outcome and row count, and no row content", async () => {
    const requestId = randomUUID();
    const rows = rowsOf(await queryRows(system.reports, "Interactions", { viewer: VIEWER, requestId }));
    const view = await callReports(system.reports, "GET", "/_srih/status", {});
    expect(view.status).toBe(200);
    expect(view.json.requests).toContainEqual({
      at: expect.any(String), viewerId: VIEWER, requestId, operation: "executeQueries", report: REPORTS_SEED_IDS.reportId,
      table: "Interactions", outcome: "200", rowCount: rows.length, faultMode: "none",
    });
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(view.text).not.toContain(String(row["Interactions[subject]"]));
  });

  it("serves its description, with the row rules it holds", async () => {
    const reply = await callReports(system.reports, "GET", "/_srih/description", {});
    expect(reply.status).toBe(200);
    expect(reply.json).toMatchObject({ mockVersion: "1.0.0", simulated: true });
    expect(reply.json.rowRules).toHaveLength(7);
  });

  it("the status view needs the run credential", async () => {
    expect((await callReports(system.reports, "GET", "/_srih/status", { runCredential: null })).status).toBe(401);
  });
});
