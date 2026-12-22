// F-045 T082 (T-FLT-02, T-FLT-03; FR-002, FR-012, US4-2, US4-3): a duplicate in one reply, or across reads, is one watch item with each suggestion shown once; a
// malformed item among good ones leaves the good ones stored, the bad one absent, and raises one support alert for it (IT-73).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";

const MALFORMED = "FAULT-SYS-013-MALFORMED";
const DUPLICATE = "FAULT-SYS-013-DUPLICATE";

let bench: JobBench;
beforeAll(async () => { bench = await startJobBench(); }, 120_000);
afterAll(async () => { await bench?.close(); });

const rows = () => bench.harness.records.running.mock.readRows(bench.harness.records.running.run.runId, "srih_watchitems");
const idsOf = () => rows().map((row) => String(row.srih_sourceitemid));
const lead = () => (bench.harness.answerKey().entries[0].users as Array<{ hubUserId: string; mayAct?: boolean }>).find((user) => user.mayAct)!.hubUserId;

describe("T-FLT-02 a malformed item among good ones (fr_012, us4_3)", () => {
  // The feeds mock's `bad_data` mode puts the unfinished text of FAULT-SYS-013-MALFORMED among the good items of a reply (SYS-013 fault fixtures).
  // One alert for each element the connector rejects (policy-watch-ports.md section 1, step 4). The mock puts one bad element in each of the two reads
  // (the policy items and the open consultations), so one run raises two.
  it("us4_3 the good items are stored, the malformed one is absent, and one support alert for each rejected element names bad data", async () => {
    bench.harness.sources.setFault(bench.harness.feedsRun, "bad_data");
    try {
      const run = await bench.runOnce();
      expect(run.outcome, JSON.stringify(run)).toBe("succeeded");
    } finally {
      bench.harness.sources.setFault(bench.harness.feedsRun, "none");
    }
    expect(idsOf().length).toBeGreaterThan(5);
    expect(idsOf()).not.toContain(MALFORMED);
    const badData = bench.alerts.raised.filter((alert) => alert.failureCategory === "bad_data");
    expect(badData).toHaveLength(2);
    // The alert carries identifiers and a category only: no item text.
    expect(JSON.stringify(badData[0])).not.toContain("unfinished");
  });

  it("us4_3 a clean read after it raises no further alert and stores nothing twice", async () => {
    const stored = idsOf().length;
    bench.advance(3_600_000);
    expect((await bench.runOnce()).outcome).toBe("succeeded");
    expect(idsOf()).toHaveLength(stored);
    expect(bench.alerts.raised.filter((alert) => alert.failureCategory === "bad_data")).toHaveLength(2);
  });
});

describe("T-FLT-03 a duplicate in one reply and across reads (fr_002, us4_2)", () => {
  it("us4_2 the duplicate fixture in the feed is stored as one item, never twice", () => {
    const ids = idsOf();
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter((id) => id === DUPLICATE)).toHaveLength(0);
  });

  it("us4_2 with the feeds mock in duplicate mode every reply holds each item twice, and one item is stored for each, with each suggestion once", async () => {
    bench.harness.sources.setFault(bench.harness.feedsRun, "duplicate");
    const before = idsOf().length;
    try {
      bench.advance(3_600_000);
      expect((await bench.runOnce()).outcome).toBe("succeeded");
      bench.advance(3_600_000);
      expect((await bench.runOnce()).outcome).toBe("succeeded");
    } finally {
      bench.harness.sources.setFault(bench.harness.feedsRun, "none");
    }
    const ids = idsOf();
    expect(ids).toHaveLength(before);
    expect(new Set(ids).size).toBe(ids.length);
    const itemId = String(rows().find((row) => row.srih_sourceitemid === "PACK-ITEM-720001")!.srih_watchitemid);
    const page = (await bench.harness.callDoor(lead(), "GET", `/items/${itemId}`)).body as { suggestions: { people: Array<{ personId: string }>; issues: Array<{ issueId: string }> } };
    const shown = [...page.suggestions.people.map((entry) => entry.personId), ...page.suggestions.issues.map((entry) => entry.issueId)];
    expect(shown.length).toBeGreaterThan(0);
    expect(new Set(shown).size).toBe(shown.length);
  });
});
