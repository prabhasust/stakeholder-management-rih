// F-045 T083 (T-SRC-01; FR-013, FR-014, NFR-INT-04, DEC-F045-21, US4-5): a source that is not on the approved list is refused before any request, the refusal is
// in the job's operational log only (who, when, target, operation, outcome, reason, no payload), and no hub table gains a row, the access log included.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSafeLogger } from "../../../services/background/src/domain/safe-log";
import { READY_SETTINGS, startJobBench, type JobBench } from "../../helpers/policy-watch-job";

const NOT_APPROVED = "SYS-099";
/** Every table of the hub that a watch read could touch or an access log could grow into. */
const TABLES = ["srih_watchitems", "srih_watchreadpositions", "srih_watchreceipts", "srih_watchdecisions", "srih_watchitemissues", "srih_accesslogentries", "srih_settings"];

let bench: JobBench;
beforeAll(async () => { bench = await startJobBench({ settings: { ...READY_SETTINGS, approvedSources: [NOT_APPROVED] } }); }, 120_000);
afterAll(async () => { await bench?.close(); });

const mock = () => bench.harness.records.running;
const counts = () => TABLES.map((table) => mock().mock.readRows(mock().run.runId, table).length);
const feedsRequests = () => bench.harness.sources.feedsMock.requestLog(bench.harness.feedsRun.runId).length;
const portalRequests = () => bench.harness.sources.portalMock.requestLog(bench.harness.portalRun.runId).length;

describe("T-SRC-01 a source that is not on the list (fr_013, nfr_int_04, us4_5)", () => {
  it("us4_5 refuses before any request: the feeds and portal logs hold nothing, and no hub table gains a row", async () => {
    const before = counts();
    const feedsBefore = feedsRequests();
    const portalBefore = portalRequests();
    const run = await bench.runOnce();
    expect(run.outcome).not.toBe("succeeded");
    expect(feedsRequests()).toBe(feedsBefore);
    expect(portalRequests()).toBe(portalBefore);
    expect(counts()).toEqual(before);
  });

  it("us4_5 logs the refusal in the job's operational log with who, when, target, operation, outcome and reason, and nothing else", () => {
    const refusals = bench.logged.filter((line) => line.event === "source.refused");
    expect(refusals).toHaveLength(1);
    const { fields } = refusals[0];
    expect(fields.serviceIdentity).toBe("policy-watch-read");
    expect(fields.at).toBe(bench.harness.now().toISOString());
    expect(fields.target).toBe(NOT_APPROVED);
    expect(fields.operation).toBe("readPolicyItems");
    expect(fields.outcome).toBe("refused");
    expect(fields.reason).toBe("sourceNotApproved");
    // Only identifiers, categories and flags: the real logger accepts the line as written, so no payload and no free text can be in it.
    const written: string[] = [];
    expect(() => createSafeLogger((line) => written.push(line)).info(refusals[0].event, fields)).not.toThrow();
    expect(written).toHaveLength(1);
  });

  it("us4_5 a refusal line without the service identity or the time does not count: both are present on every refusal", () => {
    for (const line of bench.logged.filter((candidate) => candidate.event === "source.refused")) {
      expect(typeof line.fields.serviceIdentity).toBe("string");
      expect(Number.isNaN(Date.parse(String(line.fields.at)))).toBe(false);
    }
  });
});
