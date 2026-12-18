// F-027 T016 (T-MCK-05; SIM-MCK-06, SIM-MCK-15, RPT-12, SYN-SEED-04): reset gives back the seed state and an empty
// request log, and a seed of another pack version is refused when a run is made.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import { createReportsMock } from "../../mocks/reports/server";
import { createStandaloneIdentity } from "../../mocks/reports/tokens";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { callReports, queryRows, REFRESHES_PATH, rowsOf } from "../helpers/reports-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { reportsSeed } from "../support/reports-pack-files";

const VIEWER = FIXED_VIEWERS["V4-EXEC-RES"];

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("T-MCK-05 reset and the pack version", () => {
  it("reset returns the seed's refresh status and rows, with an empty request log", async () => {
    const before = rowsOf(await queryRows(system.reports, "Risks", { viewer: VIEWER }));
    await callReports(system.reports, "PUT", `/_srih/runs/${system.reports.runId}/refresh-status`, { body: { status: "Failed" } });
    system.setMockFault(system.reports.runId, "down");

    await system.resetMocks();

    expect(system.reports.mock.statusView(system.reports.runId).requests).toEqual([]);
    expect(system.reports.mock.fieldLog(system.reports.runId)).toEqual([]);
    const refreshes = await callReports(system.reports, "GET", REFRESHES_PATH, { viewer: VIEWER });
    expect(refreshes.json.value[0].status).toBe("Completed");
    expect(rowsOf(await queryRows(system.reports, "Risks", { viewer: VIEWER }))).toEqual(before);
  });

  it("a seed of another pack version is refused, so the part does not start", () => {
    const seedsFolder = mkdtempSync(join(tmpdir(), "reports-old-seed-"));
    writeFileSync(join(seedsFolder, "sys-008.json"), JSON.stringify({ ...reportsSeed(), packVersion: "2.15.0" }));
    const mock = createReportsMock({ manager: new MockRunManager(), identity: createStandaloneIdentity(), seedsFolder });

    expect(() => mock.createRun()).toThrow(/pack version 2\.15\.0/);
  });
});
