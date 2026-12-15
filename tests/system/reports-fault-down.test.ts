// F-027 T058 (T-FLT-01; FR-026, NFR-INT-03, SIM-CON-05, SIM-MCK-05): the reporting service is down. Each read is tried
// twice, the view says it is not available, the breaker then answers with no call at all, and views work again when the
// service is back, with no restart.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startFaultSystem, type FaultSystem } from "../helpers/reports-faults";

// The eight report tables and the refresh status.
const READS_OF_A_VIEW = 9;
const AFTER_THE_OPEN_PERIOD = 31_000;

let faults: FaultSystem;
beforeAll(async () => { faults = await startFaultSystem(); }, 300_000);
afterAll(async () => { await faults?.stop(); }, 60_000);

describe("T-FLT-01 the reporting service is down", () => {
  it("fr_026 retries once, answers 503, then makes no call, and recovers by itself", async () => {
    faults.fault("down");

    const before = faults.mockCalls();
    const first = await faults.ask();
    expect([first.status, first.body.type]).toEqual([503, "urn:srih:problem:unavailable"]);
    expect(faults.mockCalls() - before).toBe(READS_OF_A_VIEW * 2);

    const opened = faults.mockCalls();
    const second = await faults.ask();
    expect([second.status, second.body.type]).toEqual([503, "urn:srih:problem:unavailable"]);
    expect(faults.mockCalls()).toBe(opened);

    faults.fault("none");
    vi.setSystemTime(Date.now() + AFTER_THE_OPEN_PERIOD);
    expect((await faults.ask()).status).toBe(200);
  }, 60_000);
});
