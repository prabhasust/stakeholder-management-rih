// F-027 T058 (T-FLT-02; FR-026, NFR-INT-03, SIM-MCK-05): the reporting service takes 10 s. Each attempt ends at
// 4,000 ms, there is one retry, and the view says it took too long within 9,000 ms.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startFaultSystem, type FaultSystem } from "../helpers/reports-faults";

const READS_OF_A_VIEW = 9;

let faults: FaultSystem;
beforeAll(async () => { faults = await startFaultSystem(); }, 300_000);
afterAll(async () => { await faults?.stop(); }, 60_000);

describe("T-FLT-02 the reporting service is slow", () => {
  it("fr_026 answers 504 after two attempts, within the view's 9 s", async () => {
    faults.fault("slow");
    const before = faults.mockCalls();

    const reply = await faults.ask();

    expect([reply.status, reply.body.type]).toEqual([504, "urn:srih:problem:timeout"]);
    expect(faults.mockCalls() - before).toBe(READS_OF_A_VIEW * 2);
    // Two attempts of 4 s and the wait between them; a little more for the hub itself.
    expect(reply.milliseconds).toBeGreaterThan(8_000);
    expect(reply.milliseconds).toBeLessThanOrEqual(9_300);
  }, 60_000);
});
