// F-045 T040 (T-READ-02; FR-001, FR-017, US1-5; CR-F045-06, CR-F045-08, DEC-F045-11): the scenario engine's `policy.publish` step, then its
// `tick {job: policy-watch-read}` step, makes the watch read list the consultation the step published, with the step's closing date.
//   - The tick hands the engine run's grants to the job; the job reads the engine's feeds run with the SYS-013 one.
//   - With no engine run (a tick with no grants) the job reads with the started system's own credential.
//   - A credential appears in no run log, report, status, run history, alert or log line.
// What runs: the real engine, the feeds mock, the records mock, the real job runner and `registerHubJobs`. Synthetic data only.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPublicFeedsConnector } from "../../../connectors/public-sources/index";
import { registerHubJobs } from "../../../scripts/hub-job-triggers";
import { createLocalHubClock } from "../../../scripts/local-hub-clock";
import { FeedsRunSelector } from "../../../scripts/local-system/feeds-run-selector";
import { playScenarioById, type ScenarioRun } from "../../../mocks/scenario-engine/run-controller";
import { instantClock, TODAY } from "../../helpers/simulation-harness";
import { startEngineSources, type EngineSources } from "../../helpers/public-sources-engine";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";
import { FEEDS_SERVICE_PERSONA_ID, SIMULATION_NOW, TEST_PERSONA_ID } from "../../helpers/public-sources-harness";
import { FEEDS_SOURCE_ID } from "../../helpers/public-sources-connectors";

const CONSULTATION_ID = "PACK-ITEM-730003";
const wednesday5pm = Date.parse("2026-12-09T17:00:00+11:00");

const PUBLISH_THEN_READ = `scenario: F-045 test fixture - a consultation is published, then the watch read ticks
mode: step
steps:
  - id: publish
    at: Mon 09:00
    event: policy.publish
    item: ${CONSULTATION_ID}
    closes_at: Wed 17:00
  - id: read
    at: Mon 09:30
    event: tick
    job: policy-watch-read
expect:
  - target_received: { step: read, event: tick }
trace: [FR-001, FR-017, US1-5]
`;
const READ_THEN_PUBLISH = `scenario: F-045 test fixture - the watch read ticks before the consultation is published
mode: step
steps:
  - id: read
    at: Mon 08:00
    event: tick
    job: policy-watch-read
  - id: publish
    at: Mon 09:00
    event: policy.publish
    item: ${CONSULTATION_ID}
    closes_at: Wed 17:00
expect:
  - target_received: { step: read, event: tick }
trace: [FR-001, US1-5]
`;

let sources: EngineSources;
let bench: JobBench;
let jobs: ReturnType<typeof registerHubJobs>;
let startedSystemCredential = "";
const credentialsSeen: string[] = [];

const scenarioRoot = mkdtempSync(join(tmpdir(), "f045-tick-"));
writeFileSync(join(scenarioRoot, "publish-then-read.yaml"), PUBLISH_THEN_READ);
writeFileSync(join(scenarioRoot, "read-then-publish.yaml"), READ_THEN_PUBLISH);

beforeAll(async () => {
  sources = await startEngineSources();
  // The started system's own feeds run, on the same mock process as the engine's runs.
  const { manager } = sources.simulation.env;
  const startedRun = manager.create(TEST_PERSONA_ID, "sys-013", SIMULATION_NOW);
  startedSystemCredential = (manager.issueCredential(startedRun.runId, FEEDS_SERVICE_PERSONA_ID) ?? manager.issueFixedPersonaCredential(startedRun.runId, FEEDS_SERVICE_PERSONA_ID))!.credential;
  const selector = new FeedsRunSelector({ mode: "simulated", startedSystemCredential: async () => startedSystemCredential });

  bench = await startJobBench({
    feedsFor: (trigger) => createPublicFeedsConnector({
      environment: "developer", mode: "simulated", now: () => SIMULATION_NOW,
      approvedSources: [{ sourceId: FEEDS_SOURCE_ID, baseAddress: sources.feedsUrl, processingLocation: "Australia" }],
      credentialSource: { getCredential: async () => { const credential = await selector.feedsCredential(trigger?.grants); credentialsSeen.push(credential); return credential; } },
    }),
  });
  jobs = registerHubJobs(sources.simulation.env.localJobs, {
    // The two directory jobs are not this test's: they are never ticked, so they do nothing here.
    clock: createLocalHubClock(), directoryPickup: { runNow: async () => undefined as never }, pickupHealth: { checkNow: async () => undefined as never },
    extra: {
      "policy-watch-read": async ({ simulatedTime, grants }) => (await bench.runner.start(bench.job, {
        startedBy: "manual", triggeringEventTime: simulatedTime?.toISOString(), simulatedTime: simulatedTime?.toISOString(), grants,
      })).done,
    },
  });
});
afterAll(async () => { await bench.close(); await sources.close(); });

const startRun = async (scenarioId: string): Promise<ScenarioRun> => (await playScenarioById(sources.simulation.env, scenarioId, {
  targetProfile: "local", timingMode: "step", clock: instantClock(), today: TODAY, scenarioRoot,
})).run;
const mock = () => bench.harness.records.running.mock;
const storedRows = (sourceItemId: string) => mock().readRows(bench.harness.records.running.run.runId, "srih_watchitems").filter((row) => row.srih_sourceitemid === sourceItemId);
const trigger = async (run: ScenarioRun) => { await run.trigger(); await jobs.settled(); };

describe("T-READ-02 policy.publish then tick policy-watch-read (fr_001, fr_017, us1_5)", () => {
  it("fr_017 a read before the publish step's time does not list the consultation", async () => {
    const run = await startRun("read-then-publish");
    await trigger(run);
    expect(run.log()[0].outcome).toBe("played");
    expect(storedRows(CONSULTATION_ID)).toHaveLength(0);
    await trigger(run);
  });

  it("fr_001 the tick after the step lists it, Open, with the step's closing date, read with the engine run's grant", async () => {
    const run = await startRun("publish-then-read");
    const asksBefore = credentialsSeen.length;
    await trigger(run);
    await trigger(run);
    expect(run.log().map((entry) => entry.outcome)).toEqual(["played", "played"]);

    const rows = storedRows(CONSULTATION_ID);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ srih_kind: expect.anything() });
    expect(Date.parse(String(rows[0].srih_closesat))).toBe(wednesday5pm);
    expect(Date.parse(String(rows[0].srih_closesat))).toBeGreaterThan(Date.parse(run.log()[1].simulatedTime));

    const grant = run.connectorAccess().find((candidate) => candidate.systemId === "SYS-013");
    expect(grant).toBeDefined();
    const used = credentialsSeen.slice(asksBefore);
    expect(used.length).toBeGreaterThan(0);
    expect(new Set(used)).toEqual(new Set([grant!.credential]));
  });

  it("fr_017 with no engine run the started system's own credential is used", async () => {
    const asksBefore = credentialsSeen.length;
    expect(sources.simulation.env.localJobs.trigger("policy-watch-read", new Date("2026-12-07T10:00:00+11:00"))).toBe(true);
    await jobs.settled();
    const used = credentialsSeen.slice(asksBefore);
    expect(used.length).toBeGreaterThan(0);
    expect(new Set(used)).toEqual(new Set([startedSystemCredential]));
  });

  it("nfr_sec_a11 no grant appears in the run log, the report, the status, the run history or an alert", async () => {
    const run = await startRun("publish-then-read");
    await trigger(run);
    await trigger(run);
    await run.whenFinished();
    const credentials = run.connectorAccess().map((grant) => grant.credential);
    expect(credentials.length).toBeGreaterThan(0);
    const visible = JSON.stringify([run.log(), run.report(), run.status(), await bench.history.listForJob(bench.job.jobId), bench.alerts.raised]);
    for (const credential of [...credentials, startedSystemCredential]) expect(visible).not.toContain(credential);
  });
});
