// F-041 T043: what the hub's routes answer while CON-23 is disabled (FR-011, FR-015; T-MODE-02). `live` is the way
// to disable it here; no live system is called, because a disabled connector holds no address or key.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { administratorUser, saasCalls } from "../helpers/saas-system";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
let token: string;

beforeAll(async () => {
  system = await startSystem({ saas: { connectorSettings: { mode: "live" } }, write: () => undefined });
  token = await system.tokenFor(administratorUser().hubUserId);
}, 240_000);

afterAll(async () => {
  await system?.stop();
});

describe("the SaaS routes with a disabled connector", () => {
  it("answer 503 to a read of changes, report disabled health, and send nothing", async () => {
    const calls = saasCalls(system);

    const changes = await calls.changes(token, "changedSince=2026-01-01T00:00:00Z");
    const health = await calls.call("/api/v1/saas/health", token);
    const send = await calls.send(token, "COM-001");

    expect(changes.status).toBe(503);
    expect(health.json()).toMatchObject({ state: "unknown", mode: "disabled" });
    expect(send.status).toBeGreaterThanOrEqual(400);
    expect(system.saas.mock.receivedCalls(system.saas.runId)).toEqual([]);
    expect((await system.saas.requests()).filter((request) => request.state === "pending")).toEqual([]);
  }, 60_000);
});
