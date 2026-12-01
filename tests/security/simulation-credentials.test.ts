// Security tests: simulation personas get run-bound mock credentials only.
// FR-009, FR-023, NFR-006, SIM-MCK-18, TM-09, T-SEC-CRED.
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { findFixedPersona } from "../../mocks/shared/persona";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { startMockControl, type RunningMockControl } from "../helpers/mock-control-harness";

interface CastFile {
  people: Array<{ personId: string; personaId: string; scope: string }>;
  probe: { serviceIdentity: { personaId: string; scope: string }; userIds: string[] };
}
const cast = JSON.parse(readFileSync("data/synthetic/generated/simulation/simulation-cast.json", "utf8")) as CastFile;

let control: RunningMockControl | undefined;
afterEach(async () => { await control?.close(); control = undefined; });

describe("F-043 simulation credentials", () => {
  it("FR-009 issues a run-bound MOCK-TOKEN- credential for every person in the simulation cast", () => {
    const manager = new MockRunManager();
    for (const person of cast.people) {
      const run = manager.create(person.personaId, "fixed-synthetic-seed");
      expect(run.credential.credential).toMatch(/^MOCK-TOKEN-/);
      expect(run.credential.scope).toEqual([person.scope]);
    }
  });

  it("FR-023 the probe identity and the three probe users hold the retail-facing scope only", () => {
    expect(findFixedPersona(cast.probe.serviceIdentity.personaId)?.scope).toEqual(["stakeholder:retail-facing"]);
    const probeUsers = cast.people.filter((person) => cast.probe.userIds.includes(person.personId));
    expect(probeUsers).toHaveLength(3);
    for (const user of probeUsers) expect(findFixedPersona(user.personaId)?.scope).toEqual(["stakeholder:retail-facing"]);
  });

  it("TM-09 a credential issued for run A is refused by run B", () => {
    const manager = new MockRunManager();
    const runA = manager.create(cast.people[0].personaId, "fixed-synthetic-seed");
    const runB = manager.create(cast.people[0].personaId, "fixed-synthetic-seed");
    expect(manager.isCredentialAccepted(runA.runId, runA.credential.credential)).toBe(true);
    expect(manager.isCredentialAccepted(runB.runId, runA.credential.credential)).toBe(false);
  });

  it("SIM-MCK-18 a token without the MOCK-TOKEN- prefix gets 401", async () => {
    control = await startMockControl();
    const response = await fetch(`${control.url}/v1/mock-runs`, {
      method: "POST",
      headers: { authorization: "Bearer eyJhbGciOiJub25lIn0.real-looking-token", "content-type": "application/json" },
      body: JSON.stringify({ personaId: cast.people[0].personaId, seedName: "fixed-synthetic-seed" }),
    });
    expect(response.status).toBe(401);
  });

  it("NFR-006 an unknown persona is refused", () => {
    expect(() => new MockRunManager().create("MOCK-NOT-IN-THE-CAST", "fixed-synthetic-seed")).toThrow("Unknown synthetic persona");
  });
});
