// Security tests: the control credential file and the running environment. FR-030, FR-031, NFR-006, NFR-INT-10,
// NFR-SEC-D07, SIM-ENV-05, SIM-PRN-01, SIM-PRN-13, SIM-MCK-18, TM-03, research R15.
// F-013 T015: the system is started through the shared helper, which starts what `npm run start:local` starts.
import { readFileSync, statSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let running: StartedSystem | undefined;
afterEach(async () => { await running?.stop(); running = undefined; });

async function start(lines: string[] = []): Promise<{ folder: string }> {
  const folder = mkdtempSync(join(tmpdir(), "f043-start-"));
  running = await startSystem({ write: (line) => lines.push(line), outputFolder: folder });
  return { folder };
}

describe("F-043 start credentials", () => {
  it("TM-03 the control credential file is mode 0600 and holds MOCK-TOKEN- and a UUID", async () => {
    const { folder } = await start();
    const path = join(folder, "simulation-control-token");
    expect(statSync(path).mode & 0o777).toBe(0o600);
    expect(readFileSync(path, "utf8").trim()).toMatch(/^MOCK-TOKEN-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  });

  it("TM-03 the credential is never printed", async () => {
    const lines: string[] = [];
    const { folder } = await start(lines);
    const credential = readFileSync(join(folder, "simulation-control-token"), "utf8").trim();
    expect(lines.join("\n")).not.toContain(credential);
    expect(lines.join("\n")).not.toContain("MOCK-TOKEN-");
  });

  it("SIM-ENV-05 the running environment holds synthetic data only and no credential for a tenant or real system", async () => {
    await start();
    const { environment, engineUrl } = running!.simulation;
    expect(JSON.stringify(environment.settings)).not.toMatch(/MOCK-TOKEN-|bearer|password|secret|eyJ/i);
    expect(environment.mockControlUrl).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
    expect(engineUrl).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
    expect(environment.proxyUrl).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
  });

  it("FR-031 the environment accepts only environment mode simulated", async () => {
    await start();
    const refused = await fetch(`${running!.simulation.engineUrl}/v1/scenario-runs`, {
      method: "POST", headers: { authorization: `Bearer ${running!.simulation.environment.controlCredential}`, "content-type": "application/json" },
      body: JSON.stringify({ scenarioId: "samples/tick", environmentMode: "live" }),
    });
    expect(refused.status).toBe(422);
  });
});
