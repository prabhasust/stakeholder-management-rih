// FR-022, SIM-MCK-06, SIM-MCK-15: the fixed `default` run and the reset listener.
import { describe, expect, it } from "vitest";
import { MockRunManager } from "../../mocks/shared/run-manager";

// sys-002, not the identity seed: that one is refused until a person has recorded its review (FR-033).
const DEFAULT_RUN = { personaId: "MOCK-TEST-PERSONA", seedName: "sys-002" };

describe("run manager default run", () => {
  it("has a run named default as soon as it is started with one", () => {
    const manager = new MockRunManager(100, { defaultRun: DEFAULT_RUN });
    const run = manager.getRun("default");
    expect(run?.runId).toBe("default");
    expect(run?.state).toBe("ready");
    expect(manager.isCredentialAccepted("default", run?.credential.credential)).toBe(true);
  });

  it("has no default run unless asked for one, so other mocks are unchanged", () => {
    expect(new MockRunManager().getRun("default")).toBeUndefined();
  });

  it("tells every reset listener which run was reset, after the run is back at its seed", () => {
    const manager = new MockRunManager(100, { defaultRun: DEFAULT_RUN });
    const heard: Array<{ runId: string; state: string; faultMode: string }> = [];
    manager.onReset((runId) => {
      const run = manager.getRun(runId);
      heard.push({ runId, state: run?.state ?? "missing", faultMode: run?.faultMode ?? "missing" });
    });
    manager.setFault("default", "down");
    expect(manager.reset("default", DEFAULT_RUN.personaId)).toBe(true);
    expect(heard).toEqual([{ runId: "default", state: "ready", faultMode: "none" }]);
  });

  it("refuses a new run with a plain error when it is full and holds only the default run", () => {
    const manager = new MockRunManager(1, { defaultRun: DEFAULT_RUN });
    expect(() => manager.create(DEFAULT_RUN.personaId, DEFAULT_RUN.seedName)).toThrow(/limit/);
    expect(manager.getRun("default")?.state).toBe("ready");
  });

  it("still ends the oldest other run to make room, never the default run", () => {
    const manager = new MockRunManager(2, { defaultRun: DEFAULT_RUN });
    const first = manager.create(DEFAULT_RUN.personaId, DEFAULT_RUN.seedName);
    const second = manager.create(DEFAULT_RUN.personaId, DEFAULT_RUN.seedName);
    expect(manager.getRun(first.runId)).toBeUndefined();
    expect(manager.getRun(second.runId)).toBeDefined();
    expect(manager.getRun("default")).toBeDefined();
  });

  it("does not call a listener when the reset is refused", () => {
    const manager = new MockRunManager(100, { defaultRun: DEFAULT_RUN });
    let calls = 0;
    manager.onReset(() => { calls += 1; });
    expect(manager.reset("default", "MOCK-READONLY-PERSONA")).toBe(false);
    expect(manager.reset("unknown-run", DEFAULT_RUN.personaId)).toBe(false);
    expect(calls).toBe(0);
  });

  it("reloads the run's seed on reset", () => {
    const manager = new MockRunManager(100, { defaultRun: DEFAULT_RUN });
    const before = manager.getRun("default")!;
    before.seed = { seedName: "sys-002", records: [] };
    manager.reset("default", DEFAULT_RUN.personaId);
    expect(manager.getRun("default")!.seed.records?.length).toBeGreaterThan(0);
  });
});
