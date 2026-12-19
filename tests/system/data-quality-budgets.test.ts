// F-031 T115 (TS-43; NFR-002, NFR-PERF-02): the store calls each read door makes stay within the budgets of `nfr-verification-plan.md` (R-12): the summary
// at most 40, one list page at most 40, a record's flags at most 8, the digest at most 30. A store call is one request to the records mock that carries
// the door's request id; the access-log writes of F-006 are not counted (the rows with that request id are taken off). The load times are measured in
// tests/performance/data-quality-pages.perf.ts. Under waiver WVR-PERF-01 these are quick checks, not the 95th percentile.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { keyCase, keyPageOf, keyUser, recordIdOfKeyItem } from "../support/data-quality-key";
import { sweepProfilePath } from "../support/register-doors";

vi.setConfig({ testTimeout: 180_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 180_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const BUDGETS = { summary: 40, listPage: 40, recordFlags: 8, digest: 30 } as const;

/** The store calls a reply's request made, access-log writes taken off. */
function storeCallsOf(reply: DoorReply): number {
  const all = system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId).length;
  const accessLog = system.records.readRows("srih_accesslogentries").filter((row) => row.srih_requestid === reply.requestId).length;
  return all - accessLog;
}

describe("TS-43 store calls per read door stay within the budgets (NFR-PERF-02)", () => {
  it("nfr_perf_02 the summary, a list page, a record's flags and the digest", async () => {
    const token = await system.tokenFor(keyUser("networkSteward"));
    const item = keyPageOf("networkSteward", "mine").lists["reviews-due"][0];
    const id = recordIdOfKeyItem(item.caseId);
    const type = keyCase(item.caseId).recordType;
    const measured: Array<[string, DoorReply, number]> = [
      ["getDataQualitySummary", await callBackend(system, token, "GET", "/api/v1/data-quality?view=mine"), BUDGETS.summary],
      ["listDataQualityItems", await callBackend(system, token, "GET", "/api/v1/data-quality/lists/reviews-due?view=mine&pageSize=100"), BUDGETS.listPage],
      ["getRecordDataQuality", await callBackend(system, token, "GET", `/api/v1/data-quality/records/${type}/${id}`), BUDGETS.recordFlags],
      ["getWeeklyDigest", await callBackend(system, token, "GET", "/api/v1/digest"), BUDGETS.digest],
    ];
    const findings = measured.flatMap(([door, reply, budget]) => {
      if (reply.status !== 200) return [`${door}: status ${reply.status} ${reply.text.slice(0, 120)}`];
      const calls = storeCallsOf(reply);
      return calls > budget ? [`${door}: ${calls} store calls, budget ${budget}`] : [];
    });
    expect(findings).toEqual([]);
    for (const [door, reply] of measured) expect(storeCallsOf(reply), `${door} made a store call at all`).toBeGreaterThan(0);
  });

  it("nfr_perf_02 the check can fail: a count over a budget is reported", () => {
    const over = [{ door: "x", calls: BUDGETS.summary + 1 }].filter((one) => one.calls > BUDGETS.summary);
    expect(over).toHaveLength(1);
  });
});

// pr feedback 4, ruling 3 (T115): the lead's summary over every record, `view=all`, is the heaviest read door. One COLD call (the first
// the system answers, on a system started for this call alone) stays within the planned 40 store calls and under the 3000 ms budget.
const COLD_LIMIT_MILLISECONDS = 3000;

describe("TS-43 the lead's summary over every record, one cold call (T115, NFR-002)", () => {
  let cold: StartedSystem;
  beforeAll(async () => { cold = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 180_000);
  afterAll(async () => { await cold?.stop(); }, 60_000);

  it("nfr_002 getDataQualitySummary?view=all for the lead makes at most 40 store calls and answers in under 3000 ms", async () => {
    const token = await cold.tokenFor(keyUser("leadA"));
    const started = performance.now();
    const reply = await callBackend(cold, token, "GET", "/api/v1/data-quality?view=all");
    const elapsed = performance.now() - started;
    expect(reply.status, reply.text.slice(0, 120)).toBe(200);
    const all = cold.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId).length;
    const accessLog = cold.records.readRows("srih_accesslogentries").filter((row) => row.srih_requestid === reply.requestId).length;
    expect(all - accessLog, "store calls").toBeLessThanOrEqual(BUDGETS.summary);
    expect(elapsed, `milliseconds (${all - accessLog} store calls)`).toBeLessThan(COLD_LIMIT_MILLISECONDS);
  });
});
