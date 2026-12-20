// F-027 T028 (T-REF-01; FR-008): a view carries when the report data was last refreshed, and says when that failed.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startReportsSystem, viewPath, type ReportsSystem } from "../helpers/reports-system";
import { packConfig } from "../support/reports-pack-files";

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

describe("T-REF-01 the last refresh", () => {
  it("is the seed's time, 90 minutes before the run started", async () => {
    // The helper starts the run in the minutes after 01:00 on day T.
    const expected = Date.parse(`${packConfig().calendarAnchorT}T01:00:00Z`) - 90 * 60_000;
    const reply = await hub.get("V4-EXEC-RES", viewPath("executive"));

    expect(reply.body.refresh.lastRefreshFailed).toBe(false);
    const at = Date.parse(reply.body.refresh.lastRefreshAt);
    expect(at).toBeGreaterThanOrEqual(expected);
    expect(at).toBeLessThan(expected + 10 * 60_000);
  });

  it("is still a view, marked as failed, after a failed refresh", async () => {
    const { reports } = hub.system;
    const set = await sendRequest(Buffer.from(reports.certificatePem), `${reports.url}/_srih/runs/${reports.runId}/refresh-status`, {
      method: "PUT", headers: { "x-srih-mock-run": reports.runCredential, "content-type": "application/json" }, body: JSON.stringify({ status: "Failed" }),
    });
    expect(set.status).toBe(200);

    const reply = await hub.get("V4-EXEC-RES", viewPath("executive"));

    expect(reply.status).toBe(200);
    expect(reply.body.refresh.lastRefreshFailed).toBe(true);
    reports.mock.resetRun(reports.runId);
  });
});
