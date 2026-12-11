// F-027 T022 (T-ID-01, T-OPS-01; FR-013, FR-029, FR-036, SIM-CON-04, SIM-CON-06): the three reads of CON-10 are made as
// the signed-in viewer against the started mock, a service caller makes no call, and health asks for no report or row.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createReportsConnector } from "../../connectors/reports";
import type { ReportsUserCaller } from "../../connectors/reports/port";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import { connectorFor, viewerCaller } from "../helpers/reports-connector-harness";
import { queryRows, rowsOf } from "../helpers/reports-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const requestsSoFar = () => system.reports.mock.statusView(system.reports.runId).requests;

describe("T-ID-01 every read is made as the viewer who asked", () => {
  it.each(["V1-NET-ENG-GEN", "V4-EXEC-RES", "V8-ADMIN"] as const)("%s: three reads answer, and the mock names that viewer", async (name) => {
    const viewer = FIXED_VIEWERS[name];
    const caller = viewerCaller(system.reports, viewer);
    const connector = connectorFor(system.reports);

    const details = await connector.getReportDetails(caller);
    const rows = await connector.getViewerRows(caller, "Interactions");
    const refresh = await connector.getRefreshStatus(caller);

    expect([details.status, rows.status, refresh.status]).toEqual(["success", "success", "success"]);
    const logged = requestsSoFar().filter((entry) => entry.requestId === caller.requestId);
    expect(logged.map((entry) => entry.viewerId)).toEqual([viewer, viewer, viewer]);
    expect(logged.map((entry) => entry.operation).sort()).toEqual(["executeQueries", "getRefreshHistory", "getReportInGroup"]);
  });

  it("gives the viewer's rows under the hub's column names, as many as the mock holds for them", async () => {
    const viewer = FIXED_VIEWERS["V4-EXEC-RES"];
    const held = rowsOf(await queryRows(system.reports, "Interactions", { viewer }));
    const result = await connectorFor(system.reports).getViewerRows(viewerCaller(system.reports, viewer), "Interactions");
    if (result.status !== "success") throw new Error(`expected rows, got ${result.error.category}`);
    expect(held.length).toBeGreaterThan(0);
    expect(result.value.rows).toHaveLength(held.length);
    expect(result.value.rows[0].subject).toBe(held[0]["Interactions[subject]"]);
  });

  it("refuses a service caller and a missing caller, and makes no call", async () => {
    const connector = connectorFor(system.reports);
    const before = requestsSoFar().length;
    const service = { kind: "service", hubUserId: "reports-job", token: "test-only-token", requestId: "r-1" } as unknown as ReportsUserCaller;
    for (const caller of [service, undefined as unknown as ReportsUserCaller]) {
      const results = [
        await connector.getReportDetails(caller),
        await connector.getViewerRows(caller, "Interactions"),
        await connector.getRefreshStatus(caller),
      ];
      expect(results.map((result) => result.status === "failure" && result.error.category)).toEqual(["forbidden", "forbidden", "forbidden"]);
    }
    expect(requestsSoFar()).toHaveLength(before);
  });
});

describe("T-OPS-01 health asks for no report and no row", () => {
  it("says reachable, and the mock's log gains nothing", async () => {
    const before = requestsSoFar().length;
    const health = await connectorFor(system.reports).health();
    expect(health).toMatchObject({ status: "success", value: { reachable: true } });
    expect(requestsSoFar()).toHaveLength(before);
  });

  it("says unreachable when the mock is down, with no report or row call", async () => {
    const mockControl = system.simulation.environment.mockControl();
    const run = (await mockControl.createRun("MOCK-TEST-PERSONA", "sys-008", "SYS-008"))!;
    expect(await mockControl.setFault(run, "down")).toBe(true);
    const health = await connectorFor({ ...system.reports, runCredential: run.credential }).health();
    expect(health).toMatchObject({ status: "success", value: { reachable: false } });
    expect(system.reports.mock.statusView(run.runId).requests).toEqual([]);
  });

  it("says unreachable when nothing listens at the address", async () => {
    const connector = createReportsConnector({ variables: { CON10_SIMULATED_URL: "https://127.0.0.1:1" } });
    expect(await connector.health()).toMatchObject({ status: "success", value: { reachable: false } });
  });
});
