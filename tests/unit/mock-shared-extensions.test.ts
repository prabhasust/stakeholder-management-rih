// F-005 extensions to the F-002 mock-shared modules (research R-04, data-model §6).
// Each extension is additive: the F-002 mock tests still pass unchanged.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { findSeededUser, listSeededUsers } from "../../mocks/shared/persona";
import { callerRequestIdentifier } from "../../mocks/shared/request-log";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { loadMockSeed, rebaseSeedDate } from "../../mocks/shared/seed-loader";
import { configuredPackVersion } from "../support/records-fixtures";

describe("F-005 seeded hub users (SYN-SEED-03, data-model §6)", () => {
  // F-006 (T031 (d)): the list holds the 44 seeded hub users of the identity seed, never an alias; each alias id
  // finds a user with the profile of seeded-user-aliases.ts (per-scope clearance, hub-wide clearance, column profile).
  it("lists the seeded hub users and finds each alias with its profile", () => {
    const users = listSeededUsers();
    expect(users).toHaveLength(44);
    expect(users.some((user) => user.personaId.startsWith("SEED-USER-"))).toBe(false);

    expect(findSeededUser("SEED-USER-001")).toMatchObject({ scopes: ["network"], clearance: { network: "sensitive" }, hubWideClearance: "sensitive", holdsColumnProfile: true });
    expect(findSeededUser("SEED-USER-002")).toMatchObject({ scopes: ["network"], clearance: { network: "restricted" }, hubWideClearance: "restricted", holdsColumnProfile: true });
    expect(findSeededUser("SEED-USER-003")).toMatchObject({ scopes: ["retail-facing"], clearance: { "retail-facing": "sensitive" }, hubWideClearance: "sensitive", holdsColumnProfile: true });
    expect(findSeededUser("SEED-USER-004")).toMatchObject({ scopes: ["network", "retail-facing"], clearance: { network: "restricted", "retail-facing": "restricted" }, holdsColumnProfile: true });
    expect(findSeededUser("SEED-USER-005")).toMatchObject({ scopes: ["network"], clearance: { network: "sensitive" }, holdsColumnProfile: false });
    expect(findSeededUser("SEED-USER-006")).toMatchObject({ scopes: [], hubWideClearance: "general", holdsColumnProfile: false });
  });

  it("finds a user by persona id and returns nothing for an unknown one", () => {
    expect(findSeededUser("SEED-USER-004")?.scopes).toEqual(["network", "retail-facing"]);
    expect(findSeededUser("SEED-USER-999")).toBeUndefined();
  });
});

describe("F-005 run-bound credentials per seeded user (SIM-MCK-06)", () => {
  it("issues a credential per seeded user and finds the run and user from it", () => {
    const manager = new MockRunManager();
    const run = manager.create("MOCK-TEST-PERSONA", "fixed-synthetic-seed");

    const network = manager.issueCredential(run.runId, "SEED-USER-001");
    const executive = manager.issueCredential(run.runId, "SEED-USER-004");

    expect(network?.credential).not.toBe(executive?.credential);
    expect(manager.findRunByCredential(network!.credential)).toMatchObject({ run: { runId: run.runId }, personaId: "SEED-USER-001" });
    expect(manager.findRunByCredential(executive!.credential)?.personaId).toBe("SEED-USER-004");
  });

  it("refuses an unknown user, an unknown run and an unknown credential", () => {
    const manager = new MockRunManager();
    const run = manager.create("MOCK-TEST-PERSONA", "fixed-synthetic-seed");

    expect(manager.issueCredential(run.runId, "SEED-USER-999")).toBeUndefined();
    expect(manager.issueCredential("no-such-run", "SEED-USER-004")).toBeUndefined();
    expect(manager.findRunByCredential("MOCK-TOKEN-not-issued")).toBeUndefined();
  });

  it("does not find a credential once its run has ended", () => {
    const manager = new MockRunManager();
    const run = manager.create("MOCK-TEST-PERSONA", "fixed-synthetic-seed");
    const credential = manager.issueCredential(run.runId, "SEED-USER-004")!;

    manager.end(run.runId);

    expect(manager.findRunByCredential(credential.credential)).toBeUndefined();
  });
});

describe("F-005 per-run state and reset (SIM-MCK-15)", () => {
  it("builds the state from the seed and reset returns it to the seed", () => {
    const manager = new MockRunManager();
    manager.registerStateFactory("fixed-synthetic-seed", (seed) => ({ rows: [...(seed.records ?? [])] }));
    const run = manager.create("MOCK-TEST-PERSONA", "fixed-synthetic-seed");

    const state = manager.getBackendState<{ rows: unknown[] }>(run.runId)!;
    const seededCount = state.rows.length;
    state.rows.push({ added: true });
    expect(manager.getBackendState<{ rows: unknown[] }>(run.runId)!.rows).toHaveLength(seededCount + 1);

    expect(manager.reset(run.runId, "MOCK-TEST-PERSONA")).toBe(true);
    expect(manager.getBackendState<{ rows: unknown[] }>(run.runId)!.rows).toHaveLength(seededCount);
  });

  it("keeps the state of two runs apart", () => {
    const manager = new MockRunManager();
    manager.registerStateFactory("fixed-synthetic-seed", () => ({ rows: [] as unknown[] }));
    const first = manager.create("MOCK-TEST-PERSONA", "fixed-synthetic-seed");
    const second = manager.create("MOCK-TEST-PERSONA", "fixed-synthetic-seed");

    manager.getBackendState<{ rows: unknown[] }>(first.runId)!.rows.push(1);

    expect(manager.getBackendState<{ rows: unknown[] }>(second.runId)!.rows).toHaveLength(0);
  });

  it("gives a run with no registered factory no backend state", () => {
    const manager = new MockRunManager();
    const run = manager.create("MOCK-TEST-PERSONA", "fixed-synthetic-seed");
    expect(manager.getBackendState(run.runId)).toBeUndefined();
  });
});

describe("F-005 seed loader pack version and date re-basing (SYN-SEED-04, SYN-TIM-01)", () => {
  // The loader compares a seed with the generated pack (F-004's check), so only the seed is written here.
  function writeSeed(seedPackVersion: string): { seedsFolder: string } {
    const directory = mkdtempSync(join(tmpdir(), "srih-seed-"));
    writeFileSync(join(directory, "probe-seed.json"), JSON.stringify({
      seedName: "probe-seed",
      marker: "SIMULATED DATA",
      packVersion: seedPackVersion,
      records: [{ itemId: "PROBE-1" }],
    }));
    return { seedsFolder: directory };
  }

  it("refuses a seed whose packVersion differs from the pack", () => {
    const options = writeSeed("1.0.0");
    expect(() => loadMockSeed("probe-seed", options)).toThrow("pack version");
  });

  it("accepts a seed whose packVersion equals the pack", () => {
    const version = configuredPackVersion();
    const options = writeSeed(version);
    expect(loadMockSeed("probe-seed", options).packVersion).toBe(version);
  });

  it("re-bases a day offset to the simulation time plus that offset", () => {
    const now = new Date("2026-12-01T00:00:00.000Z");
    expect(rebaseSeedDate(0, now)).toBe("2026-12-01T00:00:00.000Z");
    expect(rebaseSeedDate(-30, now)).toBe("2026-11-01T00:00:00.000Z");
    expect(rebaseSeedDate(14, now)).toBe("2026-12-15T00:00:00.000Z");
  });

  it("re-bases the seed in a run to the run's simulation time", () => {
    const manager = new MockRunManager();
    manager.registerStateFactory("fixed-synthetic-seed", (_seed, simulationNow) => ({ simulationNow }));
    const simulationNow = new Date("2027-03-01T00:00:00.000Z");
    const run = manager.create("MOCK-TEST-PERSONA", "fixed-synthetic-seed", simulationNow);

    expect(manager.getBackendState<{ simulationNow: Date }>(run.runId)!.simulationNow).toEqual(simulationNow);
  });
});

describe("F-005 caller request id in the request log (FR-012, SIM-MCK-12)", () => {
  it("takes the caller's x-ms-client-request-id when it is present", () => {
    expect(callerRequestIdentifier({ "x-ms-client-request-id": "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b11" }))
      .toBe("6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b11");
  });

  it("makes a new identifier when the caller sent none or sent something that is not a UUID", () => {
    expect(callerRequestIdentifier({})).toMatch(/^[0-9a-f-]{36}$/);
    expect(callerRequestIdentifier({ "x-ms-client-request-id": "not a uuid; drop table" })).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("records the caller's id in the run's request log", () => {
    const manager = new MockRunManager();
    const run = manager.create("MOCK-TEST-PERSONA", "fixed-synthetic-seed");
    const requestIdentifier = "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b11";

    manager.recordRequest(run.runId, { requestIdentifier, fieldNames: ["srih_subject"], dataClasses: ["general"], outcome: "200" });

    expect(manager.status(run.runId)?.requestLog?.[0].requestIdentifier).toBe(requestIdentifier);
  });
});
