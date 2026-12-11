// F-037 T024 (T-STR-01; FR-022, SIM-MCK-14, NFR-ARC-02, NFR-003): the one start brings up the feeds mock (SYS-013) and the
// consultation portal mock (SYS-023) beside every other part. Each has its own part, on loopback, with its seed loaded,
// and neither is also made as a readiness-only `mock-SYS-…` part.
import { randomUUID } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID } from "../../mocks/shared/persona";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const FIVE_MINUTES_SECONDS = 300;
const LOOPBACK = /^http:\/\/127\.0\.0\.1:\d+$/;

let running: StartedSystem;
beforeAll(async () => {
  running = await startSystem({ outputFolder: mkdtempSync(join(tmpdir(), "f037-start-")) });
}, 320_000);
afterAll(async () => { await running?.stop(); });

/** One read of a mock as its own service persona, on the run the start made for that persona. */
async function readAsServicePersona(part: string, personaId: string, path: string): Promise<Response> {
  const manager = running.simulation.environment.manager;
  const runId = manager.runIds().find((id) => manager.getRun(id)?.personaId === personaId);
  expect(runId, `a run for ${personaId}`).toBeDefined();
  const credential = manager.issueFixedPersonaCredential(runId as string, personaId);
  return fetch(`${running.addresses[part]}${path}`, { headers: { authorization: `Bearer ${credential?.credential}`, "x-request-id": randomUUID() } });
}

describe("T-STR-01 both public-source mocks start with every other part", () => {
  it("starts public-feeds-mock and consultation-portal-mock, ready within 300 s, with no generic mock-SYS-013 or mock-SYS-023 part", () => {
    expect(running.partNames).toContain("public-feeds-mock");
    expect(running.partNames).toContain("consultation-portal-mock");
    expect(running.partNames).not.toContain("mock-SYS-013");
    expect(running.partNames).not.toContain("mock-SYS-023");
    expect(running.readySeconds).toBeLessThanOrEqual(FIVE_MINUTES_SECONDS);
  });

  it("listens on 127.0.0.1 only", () => {
    expect(running.addresses["public-feeds-mock"]).toMatch(LOOPBACK);
    expect(running.addresses["consultation-portal-mock"]).toMatch(LOOPBACK);
  });

  it("has each seed loaded: the feeds mock answers a read, and the portal mock knows a seeded receipt is not there with 404", async () => {
    const feeds = await readAsServicePersona("public-feeds-mock", FEEDS_SERVICE_PERSONA_ID, "/policy/consultations?status=open");
    expect(feeds.status).toBe(200);
    const portal = await readAsServicePersona("consultation-portal-mock", PORTAL_SERVICE_PERSONA_ID, "/gov/submissions/RCPT-0000ABCD");
    expect(portal.status).toBe(404);
  });
});
