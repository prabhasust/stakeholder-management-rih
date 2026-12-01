// T042: the mode is a setting: the same built files reach the mock or the sandbox address (FR-001, FR-013,
// NFR-INT-05, SIM-PRN-04, SIM-PRN-10, SIM-MCK-09, IT-41, TS-04).
import { readdirSync, readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { createPowerAutomateConnector } from "../../connectors/power-automate";
import { startFlowsMock, type FlowsMockHarness } from "../support/flows-mock-harness";
import { connectorFor, testLimits } from "../support/con-09-test-kit";

let harness: FlowsMockHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("CON-09 mode setting", () => {
  it("reaches the flows mock in simulated mode", async () => {
    harness = await startFlowsMock();
    const result = await connectorFor(harness).startFlow("synthetic-reminder-flow");
    expect(result.status).toBe("success");
  });

  it("builds the sandbox client for CON09_BASE_URL with no code change", async () => {
    const requested: string[] = [];
    const fetchFn = (async (input: Parameters<typeof fetch>[0]) => {
      requested.push(String(input));
      return new Response(JSON.stringify({ value: [] }), { status: 200, headers: { "content-type": "application/json" } });
    }) as typeof fetch;
    const connector = createPowerAutomateConnector({
      mode: "sandbox",
      environment: "sandbox",
      baseUrl: "https://sandbox.flows.example.test",
      environmentName: "Evo-Sim",
      limits: testLimits,
      credentialSource: { getCredential: async () => "sandbox-credential-from-managed-identity" },
      fetchFn,
    });
    await connector.listFlowRuns("synthetic-reminder-flow");
    expect(requested[0].startsWith("https://sandbox.flows.example.test/providers/Microsoft.ProcessSimple/environments/Evo-Sim/")).toBe(true);
  });

  it("refuses to build the sandbox client when the target limits are missing", () => {
    expect(() => createPowerAutomateConnector({
      mode: "sandbox",
      environment: "sandbox",
      baseUrl: "https://sandbox.flows.example.test",
      environmentName: "Evo-Sim",
      credentialSource: { getCredential: async () => "unused" },
    })).toThrow(/target limits/i);
  });

  it("has no source file outside the factory that branches on the mode", () => {
    const files = [
      ...readdirSync("connectors/power-automate").filter((name) => name.endsWith(".ts") && name !== "index.ts").map((name) => `connectors/power-automate/${name}`),
      ...["domain", "api", "adapters", "jobs"].flatMap((folder) => readdirSync(`services/background/src/${folder}`, { recursive: true })
        .filter((name) => String(name).endsWith(".ts")).map((name) => `services/background/src/${folder}/${name}`)),
    ];
    expect(files.length).toBeGreaterThan(5);
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      expect(text, `${file} must not branch on the connector mode`).not.toMatch(/mode\s*[!=]==?\s*"(simulated|sandbox|live)"/i);
      expect(text, `${file} must not read CON09_MODE`).not.toContain("CON09_MODE");
    }
  });
});
