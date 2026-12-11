// F-027 T016 (T-MCK-06; SIM-MCK-05, SIM-M365-02, RPT-11): each of the five faults, switched as F-043's scenario engine
// switches them (mock control), applies to the next calls of that run and is logged with the request.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import type { MockRunHandle } from "../../mocks/scenario-engine/mock-control-client";
import { contractProblems, queryRows, rowsOf, type ReportsReply } from "../helpers/reports-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const VIEWER = FIXED_VIEWERS["V4-EXEC-RES"];
// The scenario engine's slow fault is 10,000 ms (SIM-MCK-05).
const SLOW_MILLISECONDS = 10_000;

let system: StartedSystem;
let engineRun: MockRunHandle;
beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
  engineRun = (await system.simulation.environment.mockControl().createRun("MOCK-TEST-PERSONA", "sys-008", "SYS-008"))!;
}, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** One read on the engine's own run, after the engine set the fault. */
async function readUnder(mode: string): Promise<ReportsReply> {
  expect(await system.simulation.environment.mockControl().setFault(engineRun, mode)).toBe(true);
  return queryRows({ ...system.reports, runCredential: engineRun.credential }, "Organisations", { viewer: VIEWER });
}

const loggedFaults = () => system.reports.mock.statusView(engineRun.runId).requests.map((entry) => `${entry.faultMode}:${entry.outcome}`);

describe("T-MCK-06 the five faults", () => {
  it("down is 503, throttled 429 with Retry-After, bad_data a broken row, duplicate a repeated row, each logged", async () => {
    const normal = rowsOf(await readUnder("none"));
    expect((await readUnder("down")).status).toBe(503);
    const throttled = await readUnder("throttled");
    expect(throttled.status).toBe(429);
    expect(throttled.headers["retry-after"]).toBeDefined();
    const broken = rowsOf(await readUnder("bad_data"));
    expect(broken.flatMap((row) => contractProblems("x-dataset", "Organisations", row))).not.toEqual([]);
    expect(rowsOf(await readUnder("duplicate"))).toEqual([...normal, normal[0]]);
    expect(loggedFaults()).toEqual(["none:200", "down:503", "throttled:429", "bad_data:200", "duplicate:200"]);
  });

  it("slow waits 10,000 ms and then answers", async () => {
    const startedAt = Date.now();
    const reply = await readUnder("slow");
    expect(reply.status).toBe(200);
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(SLOW_MILLISECONDS);
  }, 30_000);
});
