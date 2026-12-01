// Test helper for F-043: starts the shared mock-control server on a free loopback port and creates runs.
import type { AddressInfo } from "node:net";
import { createMockControlServer, type MockControlServerOptions } from "../../mocks/shared/mock-control-server";
import { MockRunManager } from "../../mocks/shared/run-manager";

export interface RunningMockControl {
  url: string;
  manager: MockRunManager;
  close: () => Promise<void>;
}

export interface CreatedRun {
  runId: string;
  credential: string;
}

/** Starts the mock-control server on port 0 so parallel test files never collide. */
export async function startMockControl(options: MockControlServerOptions = {}): Promise<RunningMockControl> {
  const manager = options.manager ?? new MockRunManager();
  const server = createMockControlServer({ ...options, manager });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as AddressInfo).port;
  return {
    url: `http://127.0.0.1:${port}`,
    manager,
    close: () => new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); }),
  };
}

/** Creates one mock run through the control API, as F-002's create operation does. */
export async function createRun(
  url: string,
  seedName = "fixed-synthetic-seed",
  personaId = "MOCK-TEST-PERSONA",
): Promise<CreatedRun> {
  const response = await fetch(`${url}/v1/mock-runs`, {
    method: "POST",
    headers: { authorization: "Bearer MOCK-TOKEN-test", "content-type": "application/json" },
    body: JSON.stringify({ personaId, seedName }),
  });
  if (response.status !== 201) throw new Error(`create run failed with ${response.status}`);
  return await response.json() as CreatedRun;
}

export function bearer(credential: string, extra: Record<string, string> = {}): Record<string, string> {
  return { authorization: `Bearer ${credential}`, "content-type": "application/json", ...extra };
}

/** One valid engine event, built from pack identifiers only. */
export function buildEngineEvent(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    requestIdentifier: "0b9a3f0e-5f5c-4a3e-9d0e-3f5f1f0a7a11",
    scenarioRunId: "a".repeat(32),
    stepIndex: 1,
    eventType: "mail.send",
    action: "send",
    simulatedTime: "2026-12-07T09:00:00+11:00",
    people: [
      { role: "from", personId: "PERSON-001", address: "official.001@gov-sim.example" },
      { role: "to", personId: "PERSON-002", address: "sim.engager01@evo-sim.example" },
    ],
    items: [{
      itemId: "PACK-ITEM-001",
      dataClass: "general",
      scope: "stakeholder:general",
      sensitivity: "general",
      simulatedMarking: true,
      content: { title: "Synthetic working thread 1", simulatedFooter: "SIMULATED DATA – NOT A REAL COMMUNICATION" },
    }],
    ...overrides,
  };
}
