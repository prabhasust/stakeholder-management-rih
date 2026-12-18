// T050 (F-039 FR-012, FR-017, NFR-INT-02, NFR-INT-05, NFR-INT-06, SIM-DIR-03): T-MODE-01 part (b) and T-WEB-01. A regression
// guard: the earlier tasks already refuse live mode and keep the three mocks off the direct-call list, so this test passes on
// the code as it stands; its mutation shows it can fail.
// Mutation: an entry `{ service: "dynamics-direct", targetUrl: "https://127.0.0.1:3455" }` in `directCallList` is what the
// check "no entry of the direct-call list points at an F-039 mock" must find; the test after it runs that on a copy of the list.
// The simulation settings file is human-owned, so the real file is not edited.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDynamicsConnector } from "../../connectors/dynamics-365";
import { simulatedDynamicsSettings } from "../../connectors/dynamics-365/settings";
import { createPowerAppsDoor } from "../../connectors/power-apps";
import { simulatedPowerAppsSettings } from "../../connectors/power-apps/settings";
import { createPowerPagesConnector } from "../../connectors/power-pages";
import { simulatedPortalSettings } from "../../connectors/power-pages/settings";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const MOCK_PORTS = ["3455", "3456", "3457"];
const pointingAtAMock = (list: ReadonlyArray<{ service: string; targetUrl: string }>) =>
  list.filter((entry) => MOCK_PORTS.some((port) => new URL(entry.targetUrl).port === port));

describe("T-MODE-01 (b) [FR-012, NFR-INT-02] live mode stops the start and leaves each connector off", () => {
  for (const setting of ["CON19_MODE", "CON20_MODE", "CON21_MODE"]) {
    it(`${setting}=live makes the start fail before anything runs`, async () => {
      await expect(startSystem({ write: () => undefined, env: { [setting]: "live" } })).rejects.toThrow(/Live mode is not allowed/);
    }, 120_000);
  }

  it("each connector built with live mode is off: it refuses, calls nothing and reports { unknown, disabled }", async () => {
    const live = { mode: "live", environment: "client" } as const;
    const dynamics = createDynamicsConnector({ ...simulatedDynamicsSettings(), ...live });
    expect(await dynamics.health()).toEqual({ state: "unknown", mode: "disabled" });
    const portal = createPowerPagesConnector({ ...simulatedPortalSettings(), ...live });
    expect(await portal.health()).toEqual({ state: "unknown", mode: "disabled" });
    const door = createPowerAppsDoor(simulatedPowerAppsSettings({ ...live }));
    expect(door.enabled).toBe(false);
    expect(await door.health()).toEqual({ state: "unknown", mode: "disabled" });
  });
});

describe("T-WEB-01 [NFR-INT-06, SIM-DIR-03] the web app reaches the three mocks only through the BFF", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 240_000);
  afterAll(async () => { await system?.stop(); });

  it("no entry of the direct-call list points at an F-039 mock", () => {
    expect(pointingAtAMock(system.simulation.environment.settings.directCallList)).toEqual([]);
  });

  it("the check finds an entry that does (the task's mutation, run on a copy of the list)", () => {
    const mutated = [...system.simulation.environment.settings.directCallList, { service: "dynamics-direct", targetUrl: "https://127.0.0.1:3455", reason: "mutation" }];
    expect(pointingAtAMock(mutated).map((entry) => entry.service)).toEqual(["dynamics-direct"]);
  });

  it("the direct-call proxy refuses the three systems and the names a web client might try, reaching no mock", async () => {
    const proxy = system.simulation.environment.proxyUrl!;
    for (const service of ["sys-015", "sys-019", "sys-024", "dynamics", "dynamics-365", "power-pages", "power-apps", "portal"]) {
      const reply = await fetch(`${proxy}/direct/${service}/api/data/v9.2/accounts`);
      expect(reply.status, service).toBe(403);
      expect((await reply.json()).category, service).toBe("not_on_direct_call_list");
    }
    expect(system.dynamics.mock.receivedCalls(system.dynamics.runId)).toHaveLength(0);
    expect(system.portalSite.mock.receivedCalls(system.portalSite.runId)).toHaveLength(0);
  }, 60_000);

  it("the same read through /api/v1/dynamics/* reaches the BFF, which answers for itself and still calls no mock as catalogued", async () => {
    const token = await system.tokenFor("SEED-USER-001");
    const reply = await sendRequest(system.certificate, `${system.addresses.backend}/api/v1/dynamics/accounts`, { headers: { authorization: `Bearer ${token}` } });
    expect(reply.status).toBe(503);
    expect(reply.headers["content-type"]).toContain("application/problem+json");
    expect(system.addresses.backend).not.toMatch(/:(3455|3456|3457)$/);
    expect(system.dynamics.mock.receivedCalls(system.dynamics.runId)).toHaveLength(0);
  }, 60_000);
});
