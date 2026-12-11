// F-037 T059 (T-LDG-03; FR-006, FR-007, US3-7, NFR-INT-13): on the started system, across every portal run's log, the
// lodgings the portal accepted equal the submissions it added. Each accepted lodging came from a seeded hub user or from
// the scenario engine, never from a service identity, and every lodging by a service identity was answered 403.
import { randomUUID } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { playScenarioById } from "../../mocks/scenario-engine/run-controller";
import { FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID } from "../../mocks/shared/persona";
import type { PortalState } from "../../mocks/sys-023-consultation-portal/state";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { instantClock, TODAY } from "../helpers/simulation-harness";

const SEEDED_LODGER_ID = "0e5a1000-0000-5000-8000-716cdfc6d2b0";
const OPEN_CONSULTATION = "PACK-ITEM-730001";
const MARKING = "SIMULATED DATA – NOT A REAL COMMUNICATION";

let running: StartedSystem;
beforeAll(async () => {
  running = await startSystem({ outputFolder: mkdtempSync(join(tmpdir(), "f037-ldg-")) });
}, 320_000);
afterAll(async () => { await running?.stop(); });

const manager = () => running.simulation.environment.manager;
const portalRunIds = () => manager().runIds().filter((id) => manager().getRun(id)?.seedName === "sys-023");

/** One POST of a lodging on the started portal run, as `personaId`. */
async function lodgeAs(personaId: string, key: string = randomUUID()): Promise<Response> {
  const runId = portalRunIds().find((id) => manager().getRun(id)?.personaId === PORTAL_SERVICE_PERSONA_ID) as string;
  const credential = manager().issueFixedPersonaCredential(runId, personaId) ?? manager().issueCredential(runId, personaId);
  return fetch(`${running.addresses["consultation-portal-mock"]}/gov/submissions`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${credential?.credential}`, "x-request-id": randomUUID(), "content-type": "application/json", "Idempotency-Key": key,
    },
    body: JSON.stringify({ consultationItemId: OPEN_CONSULTATION, text: `We ask for a longer reply period. ${MARKING}` }),
  });
}

describe("T-LDG-03 every lodging has an honest origin, and the counts agree", () => {
  it("accepted lodgings equal submissions added, each from a seeded user or the engine, and every service-identity lodging is 403", async () => {
    // A baseline: what a run holds before anything is lodged (the seeded submissions).
    const seededCount = (manager().getBackendState<PortalState>(manager().create("MOCK-TEST-PERSONA", "sys-023").runId) as PortalState).submissionCount();

    // The seeded user lodges twice. (A repeat with the same key is T019's case: it answers the first receipt again.)
    expect((await lodgeAs(SEEDED_LODGER_ID)).status).toBe(201);
    expect((await lodgeAs(SEEDED_LODGER_ID)).status).toBe(201);
    // The two service identities are refused and add nothing.
    expect((await lodgeAs(PORTAL_SERVICE_PERSONA_ID)).status).toBe(403);
    expect((await lodgeAs(FEEDS_SERVICE_PERSONA_ID)).status).toBe(403);

    // The engine lodges one submission in a run of its own; the run keeps its state after the one step finishes.
    const { run } = await playScenarioById(running.simulation.environment, "samples/user-action", {
      targetProfile: "local", timingMode: "step", clock: instantClock(), today: TODAY,
    });
    await run.trigger();
    expect(run.log()[0].outcome).toBe("played");

    let accepted = 0;
    let added = 0;
    for (const runId of portalRunIds()) {
      const log = running.simulation.environment.consultationPortalMock.requestLog(runId);
      const lodgings = log.filter((entry) => entry.method === "POST" && (entry.path === "/gov/submissions" || entry.path === "intake:user.action"));
      for (const entry of lodgings) {
        if (entry.origin === "service_identity") expect(entry.status, `${entry.persona} lodging`).toBe(403);
        if (entry.status === 201 || entry.status === 202) {
          accepted += 1;
          expect(["seeded_user", "scenario_engine"], `${entry.persona} lodging`).toContain(entry.origin);
        }
      }
      added += (manager().getBackendState<PortalState>(runId) as PortalState).submissionCount() - seededCount;
    }
    // Two by the seeded user, one by the engine; the refusals add nothing. The baseline run added none.
    expect(accepted).toBe(3);
    expect(added).toBe(accepted);
  });
});
