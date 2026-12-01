// T027: live mode is refused in simulation, and the flows mock takes only mock tokens
// (FR-013, FR-015, NFR-INT-10, SIM-MCK-08, SIM-M365-04, T-09, T-10, TS-25).
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { createPowerAutomateConnector } from "../../connectors/power-automate";
import { flowPath, startFlowsMock, type FlowsMockHarness } from "../support/flows-mock-harness";

const limits = JSON.parse(readFileSync("tests/fixtures/con-09-test-limits.json", "utf8"));

let harness: FlowsMockHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("CON-09 live mode and the mock's credentials", () => {
  it("refuses CON09_MODE=live in simulation with an explicit error", () => {
    expect(() => createPowerAutomateConnector({
      mode: "live",
      environment: "simulation",
      baseUrl: "http://127.0.0.1:3007",
      environmentName: "Default-synthetic",
      limits,
      credentialSource: { getCredential: async () => "unused" },
    })).toThrow(/Live mode is refused/);
  });

  it("answers 401 to a bearer without the MOCK-TOKEN- prefix", async () => {
    harness = await startFlowsMock();
    const reply = await harness.call("GET", `${flowPath("synthetic-reminder-flow")}/runs`, { credential: "eyJhbGciOiJSUzI1NiJ9.real-looking.value" });
    expect(reply.status).toBe(401);
    const none = await harness.call("GET", `${flowPath("synthetic-reminder-flow")}/runs`, { credential: "" });
    expect(none.status).toBe(401);
  });

  it("returns no flow-run items to the read-only persona's token", async () => {
    harness = await startFlowsMock({ personaId: "MOCK-READONLY-PERSONA" });
    const reply = await harness.call("GET", `${flowPath("synthetic-reminder-flow")}/runs`);
    expect(reply.status).toBe(200);
    expect((reply.body as { value: unknown[] }).value).toEqual([]);
  });

  it("refuses a start from a persona that lacks the flows:run scope", async () => {
    harness = await startFlowsMock({ personaId: "MOCK-READONLY-PERSONA" });
    const reply = await harness.call("POST", `${flowPath("synthetic-reminder-flow")}/triggers/manual/run`);
    expect(reply.status).toBe(403);
  });
});
