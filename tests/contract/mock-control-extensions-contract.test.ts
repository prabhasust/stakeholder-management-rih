// Contract tests for mock-control 1.1.0 (contracts/mock-control-extensions.openapi.yaml):
// FR-005, FR-011, FR-016, NFR-007, T-CON-CLK, T-CON-ORIGIN.
import { afterEach, describe, expect, it } from "vitest";
import { assertMatchesContract } from "../../mocks/shared/contract-loader";
import { EngineIntakeRegistry } from "../../mocks/shared/engine-intake-registry";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { bearer, buildEngineEvent, createRun, startMockControl, type RunningMockControl } from "../helpers/mock-control-harness";

const CONTRACT = "specs/043-scenario-engine-and-simulation/contracts/mock-control-extensions.openapi.yaml";

let control: RunningMockControl | undefined;
afterEach(async () => { await control?.close(); control = undefined; });

async function startWithMailIntake(): Promise<RunningMockControl> {
  const intakeRegistry = new EngineIntakeRegistry();
  intakeRegistry.register("SYS-002", "mail.send", () => ({ outcome: "accepted" }));
  return startMockControl({ manager: new MockRunManager(100, intakeRegistry), intakeRegistry });
}

describe("F-043 mock-control 1.1.0 contract", () => {
  it("FR-005 sets a run's clock and the status shows it", async () => {
    control = await startMockControl();
    const run = await createRun(control.url);
    const set = await fetch(`${control.url}/v1/mock-runs/${run.runId}/clock`, {
      method: "PUT",
      headers: bearer(run.credential),
      body: JSON.stringify({ simulatedTime: "2026-12-07T09:00:00+11:00", rate: 208 }),
    });
    expect(set.status).toBe(204);
    const status = await fetch(`${control.url}/v1/mock-runs/${run.runId}/status`, { headers: bearer(run.credential) });
    const body = await status.json();
    assertMatchesContract(CONTRACT, "MockRunStatus", body);
    expect(body.simulatedClock).toEqual({ simulatedTime: "2026-12-07T09:00:00+11:00", rate: 208 });
  });

  it("FR-005 refuses a clock body with an undeclared property", async () => {
    control = await startMockControl();
    const run = await createRun(control.url);
    const set = await fetch(`${control.url}/v1/mock-runs/${run.runId}/clock`, {
      method: "PUT",
      headers: bearer(run.credential),
      body: JSON.stringify({ simulatedTime: "2026-12-07T09:00:00+11:00", rate: 1, extra: true }),
    });
    expect(set.status).toBe(400);
    assertMatchesContract(CONTRACT, "Error", await set.json());
  });

  it("FR-011 and FR-016 an accepted event is listed with origin scenario-engine and pack identifiers only", async () => {
    control = await startWithMailIntake();
    const run = await createRun(control.url, "sys-002");
    const post = await fetch(`${control.url}/v1/mock-runs/${run.runId}/engine-events`, {
      method: "POST",
      headers: bearer(run.credential),
      body: JSON.stringify(buildEngineEvent()),
    });
    expect(post.status).toBe(202);
    assertMatchesContract(CONTRACT, "EngineEventAccepted", await post.json());

    const list = await fetch(`${control.url}/v1/mock-runs/${run.runId}/engine-events`, { headers: bearer(run.credential) });
    expect(list.status).toBe(200);
    const body = await list.json();
    assertMatchesContract(CONTRACT, "EngineEventReceiptList", body);
    expect(body.receipts).toHaveLength(1);
    expect(body.receipts[0]).toMatchObject({
      origin: "scenario-engine",
      itemIds: ["PACK-ITEM-001"],
      personIds: ["PERSON-001", "PERSON-002"],
    });
    expect(JSON.stringify(body)).not.toContain("@");
  });

  it("FR-011 answers 501 not_supported for a system and event type with no intake", async () => {
    control = await startWithMailIntake();
    const run = await createRun(control.url, "sys-003");
    const post = await fetch(`${control.url}/v1/mock-runs/${run.runId}/engine-events`, {
      method: "POST",
      headers: bearer(run.credential),
      body: JSON.stringify(buildEngineEvent({ eventType: "teams.meeting", action: undefined })),
    });
    expect(post.status).toBe(501);
    const body = await post.json();
    assertMatchesContract(CONTRACT, "Error", body);
    expect(body.category).toBe("not_supported");
  });

  it("NFR-007 answers 401 without a credential and 403 for another run's credential", async () => {
    control = await startWithMailIntake();
    const runA = await createRun(control.url, "sys-002");
    const runB = await createRun(control.url, "sys-002");
    const url = `${control.url}/v1/mock-runs/${runA.runId}/engine-events`;
    const none = await fetch(url, { method: "GET" });
    expect(none.status).toBe(401);
    const nonMock = await fetch(url, { headers: { authorization: "Bearer not-a-mock-token" } });
    expect(nonMock.status).toBe(401);
    const other = await fetch(url, { headers: bearer(runB.credential) });
    expect(other.status).toBe(403);
    assertMatchesContract(CONTRACT, "Error", await other.json());
  });

  it("NFR-007 the 101st call to one operation in a minute gets 429 with Retry-After", async () => {
    control = await startMockControl();
    const run = await createRun(control.url);
    const call = () => fetch(`${control!.url}/v1/mock-runs/${run.runId}/clock`, {
      method: "PUT",
      headers: bearer(run.credential),
      body: JSON.stringify({ simulatedTime: "2026-12-07T09:00:00+11:00", rate: 0 }),
    });
    for (let count = 0; count < 100; count += 1) expect((await call()).status).toBe(204);
    const limited = await call();
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("60");
    assertMatchesContract(CONTRACT, "Error", await limited.json());
  });

  it("NFR-007 refuses an engine-event body over 256 KB with 413", async () => {
    control = await startWithMailIntake();
    const run = await createRun(control.url, "sys-002");
    const post = await fetch(`${control.url}/v1/mock-runs/${run.runId}/engine-events`, {
      method: "POST",
      headers: bearer(run.credential),
      body: JSON.stringify(buildEngineEvent({ details: { reason: "x".repeat(300 * 1024) } })),
    });
    expect(post.status).toBe(413);
  });

  it("FR-011 refuses an event with an undeclared property", async () => {
    control = await startWithMailIntake();
    const run = await createRun(control.url, "sys-002");
    const post = await fetch(`${control.url}/v1/mock-runs/${run.runId}/engine-events`, {
      method: "POST",
      headers: bearer(run.credential),
      body: JSON.stringify(buildEngineEvent({ targetUrl: "http://127.0.0.1:9" })),
    });
    expect(post.status).toBe(400);
  });
});
