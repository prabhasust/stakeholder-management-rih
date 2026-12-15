// F-027 T058 (T-FLT-03; FR-026, NFR-INT-03): the reporting service says "too many requests". A wait longer than the
// view has is passed to the caller at once; a short wait is waited and the view is then shown.
import { afterAll, describe, expect, it } from "vitest";
import { startFaultSystem, type FaultSystem } from "../helpers/reports-faults";

const READS_OF_A_VIEW = 9;
let faults: FaultSystem | undefined;
afterAll(async () => { await faults?.stop(); }, 60_000);

describe("T-FLT-03 the reporting service is throttling", () => {
  it("fr_026 answers 429 with the 30 s wait at once, without trying again", async () => {
    faults = await startFaultSystem({ reportsHarness: { retryAfterSeconds: 30 } });
    faults.fault("throttled");
    const before = faults.mockCalls();

    const reply = await faults.ask();

    expect([reply.status, reply.body.type, reply.retryAfter]).toEqual([429, "urn:srih:problem:throttled", "30"]);
    expect(faults.mockCalls() - before).toBe(READS_OF_A_VIEW);
    expect(reply.milliseconds).toBeLessThan(3_000);
    await faults.stop();
    faults = undefined;
  }, 300_000);

  it("fr_026 waits a 1 s wait, tries again and shows the view", async () => {
    faults = await startFaultSystem({ reportsHarness: { retryAfterSeconds: 1 } });
    faults.fault("throttled");
    const before = faults.mockCalls();
    // The service recovers while the hub waits: after every first attempt and before any second one.
    const recovery = setInterval(() => {
      if (faults!.mockCalls() - before >= READS_OF_A_VIEW) faults!.fault("none");
    }, 20);

    const reply = await faults.ask();
    clearInterval(recovery);

    expect(reply.status).toBe(200);
    expect(faults.mockCalls() - before).toBe(READS_OF_A_VIEW * 2);
    expect(reply.milliseconds).toBeGreaterThanOrEqual(1_000);
  }, 300_000);
});
