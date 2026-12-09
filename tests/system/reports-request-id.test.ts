// F-027 T022 (T-RID-01, connector and mock part; FR-033): one request id given at the top appears in the connector's
// diagnostic and in the mock's log for every call of a view.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ReportsDiagnostic } from "../../connectors/reports";
import { REPORT_TABLES } from "../../connectors/reports/mapping";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import { connectorFor, viewerCaller } from "../helpers/reports-connector-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("T-RID-01 one request id across the connector and the mock", () => {
  it("is on every diagnostic and every mock log entry of a view's ten reads", async () => {
    const requestId = randomUUID();
    const diagnostics: ReportsDiagnostic[] = [];
    const connector = connectorFor(system.reports, diagnostics);
    const caller = viewerCaller(system.reports, FIXED_VIEWERS["V4-EXEC-RES"], requestId);

    await Promise.all([
      connector.getReportDetails(caller),
      connector.getRefreshStatus(caller),
      ...REPORT_TABLES.map((table) => connector.getViewerRows(caller, table)),
    ]);

    expect(diagnostics.map((diagnostic) => diagnostic.requestIdentifier)).toEqual(Array(10).fill(requestId));
    const logged = system.reports.mock.statusView(system.reports.runId).requests.filter((entry) => entry.requestId === requestId);
    expect(logged).toHaveLength(10);
  });

  it("the diagnostic holds the table, the outcome and the row count, and neither a token nor a row", async () => {
    const diagnostics: ReportsDiagnostic[] = [];
    const caller = viewerCaller(system.reports, FIXED_VIEWERS["V4-EXEC-RES"]);
    const result = await connectorFor(system.reports, diagnostics).getViewerRows(caller, "Interactions");
    if (result.status !== "success") throw new Error(`expected rows, got ${result.error.category}`);

    expect(diagnostics).toEqual([expect.objectContaining({
      target: "SYS-008", operation: "getViewerRows", table: "Interactions", outcome: "success", retryCount: 0, rowCount: result.value.rows.length,
    })]);
    expect(JSON.stringify(diagnostics)).not.toContain(caller.token);
    expect(JSON.stringify(diagnostics)).not.toContain(String(result.value.rows[0].subject));
  });
});
