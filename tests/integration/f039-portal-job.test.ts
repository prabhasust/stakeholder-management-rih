// T041 (F-039 FR-007, FR-008, FR-009, FR-013, FR-018, FR-026, NFR-INT-13, NFR-INT-07): the job `portal-submission-read`
// through the started background service. T-IT117 is today's fail-closed result (OI-01: SYS-019 has no data class and no
// Australian location). T-IT117-VIEW is what flows under the test-only catalogue view (DEC-F039-03). T-JOB-01: the job is
// listed with no schedule and starts by the `test-runner` trigger. T-MCK-08: only GET list and read reach the site.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { dueTimes } from "../../services/background/src/domain/scheduler";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const VIEW = { dataClasses: ["public", "general", "general-personal"], residency: "Australia" };
const submissions = (JSON.parse(readFileSync("data/synthetic/seeds/sys-019.json", "utf8")) as { records: Array<{ itemId: string; kind: string; mockSeedForm: { faultFixtureId?: string } }> }).records
  .filter((record) => record.kind === "portal-submission" && record.mockSeedForm.faultFixtureId === undefined);
const answerKey = JSON.parse(readFileSync("data/synthetic/answer-key/f039-answer-key.json", "utf8")) as Array<{ itemId: string; asCatalogued: Record<string, string> }>;
const JOB = "portal-submission-read";

let system: StartedSystem;
const portalCalls = () => system.portalSite.mock.receivedCalls(system.portalSite.runId);
const authorised = (bearer: string) => ({ headers: { authorization: `Bearer ${bearer}` } });

describe("T-IT117 [FR-007, FR-013] as catalogued: the site is not read", () => {
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 240_000);
  afterAll(async () => { await system?.stop(); });

  it("ends the run failed, refused for location_not_approved, with 0 calls to the site and 0 handed on", async () => {
    const entry = await system.portalSite.runJob();
    expect(entry).toMatchObject({ jobId: JOB, outcome: "failed", failureCategory: "forbidden" });
    expect(system.portalSite.lastResult()).toMatchObject({ handedOn: 0, refusedBecause: "location_not_approved" });
    expect(portalCalls()).toHaveLength(0);
    expect(system.portalSite.handedOnCount()).toBe(0);
    expect(await system.portalSite.health()).toEqual({ state: "unknown", mode: "disabled" });
    // The result equals the answer key's value for every submission.
    const keyed = answerKey.filter((entry) => submissions.some((record) => record.itemId === entry.itemId));
    expect(keyed.length).toBe(submissions.length);
    for (const item of keyed) expect(item.asCatalogued["T-IT117"]).toBe(`forbidden:${system.portalSite.lastResult()!.refusedBecause}`);
  }, 120_000);

  it("T-JOB-01 lists the job with a schedule that is never due, and the test-runner trigger starts it", async () => {
    const reply = await fetch(`${system.background.service.port ? `http://127.0.0.1:${system.background.service.port}` : ""}/v1/jobs`, authorised(system.background.issueBearer("test-runner")));
    expect(reply.status).toBe(200);
    const jobs = (await reply.json() as { jobs: Array<{ jobId: string; schedule: { anchor: string; everyMinutes: number }; connectors: string[] }> }).jobs;
    const listed = jobs.find((job) => job.jobId === JOB);
    expect(listed).toBeDefined();
    expect(listed!.connectors).toEqual(["CON-21"]);
    // No schedule: not one time, from the first to far ahead, falls due.
    expect(dueTimes(listed!.schedule, undefined, new Date("2100-01-01T00:00:00Z"))).toEqual([]);
    const started = await fetch(`http://127.0.0.1:${system.background.service.port}/v1/jobs/${JOB}/runs`, {
      method: "POST", headers: { authorization: `Bearer ${system.background.issueBearer("test-runner")}`, "idempotency-key": randomUUID() },
    });
    expect(started.status).toBe(202);
    // A caller who is not the test runner or the scenario engine is refused.
    const refused = await fetch(`http://127.0.0.1:${system.background.service.port}/v1/jobs/${JOB}/runs`, {
      method: "POST", headers: { authorization: "Bearer not-a-token", "idempotency-key": randomUUID() },
    });
    expect([401, 403]).toContain(refused.status);
  }, 120_000);
});

describe("T-IT117-VIEW [FR-007, FR-008, FR-018] data flowing, under the test-only catalogue view", () => {
  beforeAll(async () => { system = await startSystem({ write: () => undefined, portal: { testOnlyCatalogueEntry: VIEW } }); }, 240_000);
  afterAll(async () => { await system?.stop(); });

  it("hands on every submission once under the duplicate fault, and none on the second read", async () => {
    system.setMockFault(system.portalSite.runId, "duplicate");
    const first = await system.portalSite.runJob();
    system.setMockFault(system.portalSite.runId, "none");
    expect(first).toMatchObject({ outcome: "succeeded", itemsDone: 1 });
    expect(submissions.length).toBeGreaterThan(20);
    expect(system.portalSite.lastResult()).toMatchObject({ handedOn: submissions.length, rejected: 0, interruptedBy: null });
    expect(system.portalSite.lastResult()!.duplicatesSkipped).toBeGreaterThanOrEqual(1);
    expect(system.portalSite.handedOnCount()).toBe(submissions.length);

    const second = await system.portalSite.runJob();
    expect(second).toMatchObject({ outcome: "succeeded" });
    expect(system.portalSite.lastResult()).toMatchObject({ handedOn: 0, interruptedBy: null });
    expect(system.portalSite.handedOnCount()).toBe(submissions.length);
  }, 180_000);

  it("shows the service client only in the mock's log: every call was accepted as CON-21's own, none was refused", async () => {
    const calls = portalCalls();
    expect(calls.length).toBeGreaterThan(0);
    expect(calls.every((call) => call.status === 200)).toBe(true);
    expect(await system.portalSite.health()).toEqual({ state: "available", mode: "simulated" });
  }, 60_000);

  it("T-MCK-08 leaves only GET list and read in the mock's log: 0 writes, 0 items addressed to a submitter", async () => {
    const calls = portalCalls();
    expect(calls.every((call) => call.method === "GET")).toBe(true);
    expect(calls.every((call) => /^\/api\/data\/v9\.2\/srih_consultationsubmissions(\([0-9a-f-]{36}\))?$/.test(call.path))).toBe(true);
    // The mock's status view counts nothing refused, so no call was made with another identity.
    expect(system.portalSite.mock.statusView(system.portalSite.runId).refusedCalls).toBe(0);
  }, 60_000);

  it("keeps the identifiers in the job's own store across a reset of the mock, so nothing is handed on twice", async () => {
    const before = system.portalSite.handedOnCount();
    system.portalSite.mock.resetRun(system.portalSite.runId);
    expect(before).toBe(submissions.length);
    // The identifiers are kept in the job's own store, which a mock reset does not touch: nothing is handed on again.
    const run = await system.portalSite.runJob();
    expect(run).toMatchObject({ outcome: "succeeded" });
    expect(system.portalSite.lastResult()).toMatchObject({ handedOn: 0 });
  }, 120_000);
});
