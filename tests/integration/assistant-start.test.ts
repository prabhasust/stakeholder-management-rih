// T010 (F-019; FR-027, NFR-002, Story 4 s1, SIM-MCK-14, SIM-ENV-05): T-START-01 mock part. One start, with outbound
// network blocked, readies the assistant mock on loopback with every other part, in under 300 s; the readiness-only
// `mock-SYS-009` part is gone. The part of T-START-01 that checks the six BFF operations is added in T035.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { blockOutboundNetwork } from "../support/block-outbound-network";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sendToMock } from "../helpers/assistant-mock-harness";

let system: StartedSystem;
let unblock: () => void;
let startedIn: number;
beforeAll(async () => {
  unblock = blockOutboundNetwork();
  const startedAt = Date.now();
  system = await startSystem({ write: () => undefined });
  startedIn = Date.now() - startedAt;
}, 300_000);
afterAll(async () => {
  await system?.stop();
  unblock?.();
}, 60_000);

describe("T-START-01 (mock part) the assistant mock starts with the others", () => {
  it("the assistant-mock part is ready on an https loopback address, and every part is ready within 300 s", async () => {
    expect(system.partNames).toContain("assistant-mock");
    expect(system.addresses["assistant-mock"]).toMatch(/^https:\/\/127\.0\.0\.1:\d+$/);
    expect(startedIn).toBeLessThan(300_000);
    const health = await sendToMock(system.assistant, "GET", "/_srih/health", { "x-srih-mock-run": system.assistant.runCredential });
    expect(health.status).toBe(200);
  });

  it("the readiness-only mock-SYS-009 part no longer exists", () => {
    expect(system.partNames).not.toContain("mock-SYS-009");
  });

  it("the assistant mock's run holds the seed of the current pack version", () => {
    const summary = system.assistant.mock.seedSummary(system.assistant.runId);
    expect(summary?.questionCount).toBe(65);
    expect(summary?.packVersion).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
