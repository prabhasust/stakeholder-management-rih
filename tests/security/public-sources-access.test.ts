// F-037 T025 (T-ACC-01; FR-023, SIM-MCK-18, NFR-INT-11): on the started system, each public-source mock serves only its own
// service persona. A hub user, the retail probe identity and the other connector's persona get 403 with no item; a control
// credential, another seed's token, a token shaped like a real issuer's and no token get 401.
// The mock copy of the rule is early warning, never proof (NFR-INT-11); the real services give the evidence at release.
import { randomUUID } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID } from "../../mocks/shared/persona";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const SEEDED_LODGER_ID = "0e5a1000-0000-5000-8000-716cdfc6d2b0";
const FEEDS_READ = "/policy/consultations?status=open";
const PORTAL_READ = "/gov/submissions/RCPT-0000ABCD";

let running: StartedSystem;
beforeAll(async () => {
  running = await startSystem({ outputFolder: mkdtempSync(join(tmpdir(), "f037-access-")) });
}, 320_000);
afterAll(async () => { await running?.stop(); });

const manager = () => running.simulation.environment.manager;
const runOfPersona = (personaId: string) => manager().runIds().find((id) => manager().getRun(id)?.personaId === personaId) as string;

/** A credential for `personaId` on the started run of that mock (the run the start made for the mock's service persona). */
function credentialOn(serviceRunOwner: string, personaId: string): string {
  const runId = runOfPersona(serviceRunOwner);
  const issued = manager().issueFixedPersonaCredential(runId, personaId) ?? manager().issueCredential(runId, personaId);
  if (!issued) throw new Error(`No credential could be issued for ${personaId}`);
  return issued.credential;
}

async function read(part: "public-feeds-mock" | "consultation-portal-mock", path: string, token: string | undefined): Promise<Response> {
  const headers: Record<string, string> = { "x-request-id": randomUUID() };
  if (token !== undefined) headers.authorization = `Bearer ${token}`;
  return fetch(`${running.addresses[part]}${path}`, { headers });
}

describe("T-ACC-01 each mock serves only its own service persona", () => {
  it("gives the feeds reading persona items", async () => {
    const reply = await read("public-feeds-mock", FEEDS_READ, credentialOn(FEEDS_SERVICE_PERSONA_ID, FEEDS_SERVICE_PERSONA_ID));
    expect(reply.status).toBe(200);
  });

  it("gives a hub user, the retail probe identity and the portal persona 403 with no item on the feeds mock", async () => {
    for (const personaId of [SEEDED_LODGER_ID, PORTAL_SERVICE_PERSONA_ID, "MOCK-TEST-PERSONA", "MOCK-RETAIL-PROBE-SERVICE"]) {
      const reply = await read("public-feeds-mock", FEEDS_READ, credentialOn(FEEDS_SERVICE_PERSONA_ID, personaId));
      expect(reply.status, personaId).toBe(403);
      expect(await reply.text(), personaId).not.toContain("itemId");
    }
  });

  it("gives a hub user who is not the lodger's service identity, and the feeds persona, 403 on the portal mock", async () => {
    for (const personaId of [FEEDS_SERVICE_PERSONA_ID, "MOCK-TEST-PERSONA"]) {
      const reply = await read("consultation-portal-mock", PORTAL_READ, credentialOn(PORTAL_SERVICE_PERSONA_ID, personaId));
      expect(reply.status, personaId).toBe(403);
    }
  });

  it("gives the portal reading persona a real answer (404 for a receipt that does not exist), never 401 or 403", async () => {
    const reply = await read("consultation-portal-mock", PORTAL_READ, credentialOn(PORTAL_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID));
    expect(reply.status).toBe(404);
  });

  it("gives 401 to no token, a made-up token, a control credential, another seed's token and a real-issuer-shaped token", async () => {
    const feedsControl = manager().getRun(runOfPersona(FEEDS_SERVICE_PERSONA_ID))?.credential.credential;
    const portalToken = credentialOn(PORTAL_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID);
    // A three-part token in the shape a real identity provider issues. It is built here from plain text, never taken from anywhere.
    const realShaped = ["eyJhbGciOiJSUzI1NiJ9", "eyJpc3MiOiJzaW11bGF0ZWQifQ", "c2lnbmF0dXJl"].join(".");
    for (const token of [undefined, "MOCK-TOKEN-not-issued", feedsControl, portalToken, realShaped]) {
      const reply = await read("public-feeds-mock", FEEDS_READ, token);
      expect(reply.status, String(token).slice(0, 12)).toBe(401);
    }
  });
});
