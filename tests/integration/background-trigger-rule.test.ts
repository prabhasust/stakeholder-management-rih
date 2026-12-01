// T050 (tag stand-in:F-006,F-008): who may start a job by hand, by the setting JOB_TRIGGER_RULE
// (FR-002, FR-004, D-Q2, D-B2, D-A09, SC-008, T-01, T-04, T-17, TS-03).
import { afterEach, describe, expect, it } from "vitest";
import type { RunHistoryEntry } from "../../services/background/src/domain/run-history";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

const START = "/v1/jobs/synthetic-test-job/runs";
const problemType = (body: unknown): string => (body as { type: string }).type;

async function runsOf(current: ServiceHarness): Promise<RunHistoryEntry[]> {
  const reply = await current.call("GET", START, { bearer: current.bearer.administrator });
  return (reply.body as { runs: RunHistoryEntry[] }).runs;
}

describe("trigger rule simulation", () => {
  it("accepts a scenario-engine and a test-runner token", async () => {
    harness = await startServiceHarness({ rule: "simulation" });
    expect((await harness.call("POST", START, { bearer: harness.bearer.scenarioEngine })).status).toBe(202);
    await harness.service.idle();
    expect((await harness.call("POST", START, { bearer: harness.bearer.testRunner })).status).toBe(202);
    await harness.service.idle();
  });
});

describe("trigger rule client", () => {
  it("refuses a scenario-engine, a test-runner and a hub-user token, with the reason by caller kind", async () => {
    harness = await startServiceHarness({ rule: "client" });
    const cases = [
      { bearer: harness.bearer.scenarioEngine, reason: "caller-kind-not-allowed" },
      { bearer: harness.bearer.testRunner, reason: "caller-kind-not-allowed" },
      { bearer: harness.bearer.hubUser, reason: "not-hub-administrator" },
    ];
    for (const refused of cases) {
      const reply = await harness.call("POST", START, { bearer: refused.bearer });
      expect(reply.status).toBe(403);
      expect(problemType(reply.body)).toBe(`urn:srih:problem:${refused.reason}`);
    }

    const runs = await runsOf(harness);
    expect(runs).toHaveLength(3);
    for (const entry of runs) {
      expect(entry.outcome).toBe("refused");
      expect(entry.auditRecordRef).toBeTypeOf("string");
      expect(entry.itemsHandled).toBe(0);
    }
    expect(runs.map((entry) => entry.refusal?.reasonCategory).sort()).toEqual(["caller-kind-not-allowed", "caller-kind-not-allowed", "not-hub-administrator"]);
    const refusals = harness.audit.records.filter((record) => record.action === "job.manual-trigger.refused");
    expect(refusals).toHaveLength(3);
  });

  it("answers 401 with an audit record of an unauthenticated caller and no user id when there is no token", async () => {
    harness = await startServiceHarness({ rule: "client" });
    const reply = await harness.call("POST", START);
    expect(reply.status).toBe(401);
    expect(problemType(reply.body)).toBe("urn:srih:problem:unauthenticated");
    const record = harness.audit.records.at(-1);
    expect(record).toMatchObject({ action: "job.manual-trigger.refused", callerKind: "unauthenticated" });
    expect(record?.userId).toBeUndefined();
  });

  it("accepts a hub administrator and keeps the user id in the audit record only", async () => {
    harness = await startServiceHarness({ rule: "client" });
    const reply = await harness.call("POST", START, { bearer: harness.bearer.administrator });
    expect(reply.status).toBe(202);
    await harness.service.idle();
    const used = harness.audit.records.find((record) => record.action === "job.manual-trigger.used");
    expect(used).toMatchObject({ userId: "user-admin-1", callerKind: "hub-administrator", triggerRule: "client" });

    const [entry] = await runsOf(harness);
    expect(entry.auditRecordRef).toBe(used?.auditRecordId);
    expect(JSON.stringify(await runsOf(harness))).not.toContain("user-admin-1");
    expect(JSON.stringify(reply.body)).not.toContain("user-admin-1");
  });

  it("refuses a hub-user on the read operations", async () => {
    harness = await startServiceHarness({ rule: "client" });
    for (const path of ["/v1/jobs", START, `/v1/runs/6f1c1b9e-0c1d-4a53-9a51-3f4f8d8f2a10`]) {
      const reply = await harness.call("GET", path, { bearer: harness.bearer.hubUser });
      expect(reply.status, path).toBe(403);
      expect(problemType(reply.body), path).toBe("urn:srih:problem:caller-kind-not-allowed");
    }
  });

  it("limits the held-aside list to a hub administrator and UST support", async () => {
    harness = await startServiceHarness({ rule: "client" });
    for (const bearer of [harness.bearer.hubUser, harness.bearer.scenarioEngine, harness.bearer.testRunner]) {
      expect((await harness.call("GET", "/v1/held-aside-items", { bearer })).status).toBe(403);
    }
    for (const bearer of [harness.bearer.administrator, harness.bearer.support]) {
      expect((await harness.call("GET", "/v1/held-aside-items", { bearer })).status).toBe(200);
    }
  });

  it("answers 429 with Retry-After once a caller passes the per-minute limit setting", async () => {
    harness = await startServiceHarness({ rule: "client", rateLimitPerMinute: 3 });
    for (let count = 0; count < 3; count += 1) {
      expect((await harness.call("GET", "/v1/jobs", { bearer: harness.bearer.administrator })).status).toBe(200);
    }
    const limited = await harness.call("GET", "/v1/jobs", { bearer: harness.bearer.administrator });
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThanOrEqual(1);
    expect(problemType(limited.body)).toBe("urn:srih:problem:throttled");
  });

  it("answers 503 and starts no run when the audit log is down", async () => {
    harness = await startServiceHarness({ rule: "client" });
    harness.audit.setDown(true);
    const reply = await harness.call("POST", START, { bearer: harness.bearer.administrator });
    expect(reply.status).toBe(503);
    expect(problemType(reply.body)).toBe("urn:srih:problem:dependency-unavailable");
    harness.audit.setDown(false);
    expect(await runsOf(harness)).toHaveLength(0);
  });
});
