// F-045 T039 (T-SVC-01, T-SVC-02; FR-001, FR-014, NFR-SEC-A11, US2-9): the watch read acts as its own listed identity and does nothing else.
// After a read: no issue, person, position or link has changed; the job wrote no access-log entry; every call to the records mock was the
// watch persona's and the job used only the port's three operations; the portal mock saw no request; and the job is refused registration
// by F-012's `findIdentityProblems` while the Catalogue does not list "the policy watch read".
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PolicyWatchStorePort } from "../../../connectors/record-store/policy-watch-store";
import { findIdentityProblems } from "../../../services/background/src/domain/job";
import { POLICY_WATCH_READ_LISTING } from "../../../services/background/src/jobs/policy-watch-read";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";

const PERSONA_ID = "MOCK-RECORDS-POLICY-WATCH-PERSONA";
const calls: string[] = [];
const recording = (store: PolicyWatchStorePort): PolicyWatchStorePort => ({
  readWatchState: (...args) => { calls.push("readWatchState"); return store.readWatchState(...args); },
  upsertWatchItem: (...args) => { calls.push("upsertWatchItem"); return store.upsertWatchItem(...args); },
  saveReadPosition: (...args) => { calls.push("saveReadPosition"); return store.saveReadPosition(...args); },
});

let bench: JobBench;
beforeAll(async () => { bench = await startJobBench({ wrapStore: recording }); });
afterAll(async () => { await bench.close(); });

const mock = () => bench.harness.records.running.mock;
const runId = () => bench.harness.records.running.run.runId;
const BUSINESS_TABLES = ["srih_issues", "contacts", "srih_positions", "srih_links", "accounts"];
const snapshot = () => Object.fromEntries(BUSINESS_TABLES.map((table) => [table, JSON.stringify(mock().readRows(runId(), table))]));

describe("T-SVC-01 the read changes nothing but watch items and its position (fr_001, nfr_sec_a11)", () => {
  it("fr_001 leaves every issue, person, organisation, position and link as it was, and writes no access-log entry", async () => {
    const before = snapshot();
    const accessLogBefore = mock().readRows(runId(), "srih_accesslogentries").length;
    const entry = await bench.runOnce();
    expect(entry.outcome).toBe("succeeded");
    expect(snapshot()).toEqual(before);
    expect(mock().readRows(runId(), "srih_accesslogentries")).toHaveLength(accessLogBefore);
    expect(mock().readRows(runId(), "srih_watchitems").length).toBeGreaterThan(0);
  });

  it("nfr_sec_a11 uses only the port's three operations, and every call the records mock saw was the watch persona's", () => {
    expect(new Set(calls)).toEqual(new Set(["readWatchState", "upsertWatchItem", "saveReadPosition"]));
    const log = (bench.harness.records.running.manager.status(runId())?.requestLog ?? []) as Array<{ persona?: string }>;
    expect(log.length).toBeGreaterThan(0);
    expect([...new Set(log.map((logged) => logged.persona))]).toEqual([PERSONA_ID]);
  });

  it("fr_012 the portal mock saw no request while the read ran (the read never calls CON-16)", () => {
    expect(bench.harness.sources.portalMock.requestLog(bench.harness.portalRun.runId)).toHaveLength(0);
  });
});

describe("T-SVC-02 the job is registered only while the Catalogue lists it (nfr_sec_a11)", () => {
  const listed = (connectorId: string) => (connectorId === "CON-08" ? `signed-in user; and for one service use, ${POLICY_WATCH_READ_LISTING}` : "service");
  const unlisted = (connectorId: string) => (connectorId === "CON-08" ? "signed-in user" : "service");

  it("nfr_sec_a11 a Catalogue fixture without the listing refuses the job, naming CON-08", () => {
    const problems = findIdentityProblems(bench.job, unlisted);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("CON-08");
  });

  it("nfr_sec_a11 a Catalogue fixture with the listing accepts it, and so does the repository's own Catalogue", () => {
    expect(findIdentityProblems(bench.job, listed)).toEqual([]);
    expect(bench.runner.isEnabled(bench.job.jobId)).toBe(true);
  });
});
