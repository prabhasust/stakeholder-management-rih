// F-027 T016 (T-MCK-04; FR-040, RPT-08, IT-111): the refresh status comes from the seed, and a scenario can set it to
// Failed for the run.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import { callReports, REFRESHES_PATH } from "../helpers/reports-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const VIEWER = FIXED_VIEWERS["V4-EXEC-RES"];

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const latest = async () => (await callReports(system.reports, "GET", REFRESHES_PATH, { viewer: VIEWER })).json.value[0];
const setStatus = (status: string, options: { runCredential?: string | null } = {}) =>
  callReports(system.reports, "PUT", `/_srih/runs/${system.reports.runId}/refresh-status`, { ...options, body: { status } });

describe("T-MCK-04 the refresh status", () => {
  it("is Completed from the seed, then Failed once a scenario sets it, with the same end time", async () => {
    const seeded = await latest();
    expect(seeded.status).toBe("Completed");
    expect((await setStatus("Failed")).status).toBe(200);
    expect(await latest()).toEqual({ status: "Failed", endTime: seeded.endTime });
    expect((await setStatus("Completed")).status).toBe(200);
    expect((await latest()).status).toBe("Completed");
  });

  it("is not changed without the run credential, for another run, or with another word", async () => {
    expect((await setStatus("Failed", { runCredential: null })).status).toBe(401);
    expect((await callReports(system.reports, "PUT", "/_srih/runs/not-a-run/refresh-status", { body: { status: "Failed" } })).status).toBe(404);
    expect((await setStatus("Paused")).status).toBe(400);
    expect((await latest()).status).toBe("Completed");
  });
});
