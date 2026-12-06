// T046 prerequisite (FR-019 item 10, SC-009; ASSUMPTION recorded in implementation-notes, convergence feedback 1
// item 4): the engine's `pam.request` step reaches the privileged access mock in the local profile. That mock has no
// seed (F-008 D-Q11), so the engine must ask mock control for a seedless run for it, as F-008's own tests do; asking
// for a seeded run of `sys-012` is refused (there is no such seed) and the step is "target not present".
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MockControlClient } from "../../mocks/scenario-engine/mock-control-client";
import { systemIdForSeed } from "../../mocks/shared/run-manager";
import { startSimulation, type Simulation } from "../helpers/simulation-harness";

let simulation: Simulation;
beforeEach(async () => { simulation = await startSimulation(); });
afterEach(async () => { await simulation.close(); });

describe("TS-F009-SIM/02 (prerequisite) the engine makes a seedless run for a seedless backend", () => {
  it("SC-009 a run for SYS-012 is created seedless and answers on its own credential", async () => {
    const handle = await new MockControlClient(simulation.env.mockControlUrl).createRun("MOCK-TEST-PERSONA", "sys-012", "SYS-012");
    expect(handle).toBeDefined();
    expect(simulation.env.manager.getRun(handle!.runId)?.seedName).toBe("seedless-sys-012");
    expect(simulation.env.manager.isCredentialAccepted(handle!.runId, handle!.credential)).toBe(true);
  });

  it("an engine event for the seedless SYS-012 run reaches SYS-012's intake (the run's system is SYS-012)", () => {
    expect(systemIdForSeed("seedless-sys-012")).toBe("SYS-012");
    expect(systemIdForSeed("sys-001")).toBe("SYS-001");
    expect(systemIdForSeed("sim-test-only-target")).toBe("test-only-target");
  });

  it("a seeded backend still gets a seeded run", async () => {
    const handle = await new MockControlClient(simulation.env.mockControlUrl).createRun("MOCK-TEST-PERSONA", "sys-002", "SYS-002");
    expect(simulation.env.manager.getRun(handle!.runId)?.seedName).toBe("sys-002");
  });
});
