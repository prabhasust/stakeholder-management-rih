// T005: the two public-source connectors each have their own fixed service identity, and a run of their seed can
// issue it a credential (FR-009, FR-023, SIM-CON-06; ADR-F037-02). Which persona may read what is judged by the
// mocks (T018, T019, T025); this test only checks that the identities exist and come back from the credential lookup.
import { describe, expect, it } from "vitest";
import { findFixedPersona } from "../../mocks/shared/persona";
import { MockRunManager } from "../../mocks/shared/run-manager";

const FEEDS_PERSONA = "MOCK-FEEDS-SERVICE-PERSONA";
const PORTAL_PERSONA = "MOCK-PORTAL-SERVICE-PERSONA";

describe("F-037 service identities of the public-source connectors", () => {
  it("fr_009 a run on sys-013 issues a credential for the feeds service identity and finds that persona again", () => {
    const manager = new MockRunManager();
    const run = manager.create(FEEDS_PERSONA, "sys-013");

    const credential = manager.issueFixedPersonaCredential(run.runId, FEEDS_PERSONA);

    expect(credential).toBeDefined();
    expect(manager.findRunByCredential(credential!.credential)?.personaId).toBe(FEEDS_PERSONA);
  });

  it("fr_023 a run on sys-023 issues a credential for the portal service identity and finds that persona again", () => {
    const manager = new MockRunManager();
    const run = manager.create(PORTAL_PERSONA, "sys-023");

    const credential = manager.issueFixedPersonaCredential(run.runId, PORTAL_PERSONA);

    expect(credential).toBeDefined();
    expect(manager.findRunByCredential(credential!.credential)?.personaId).toBe(PORTAL_PERSONA);
  });

  it("fr_023 the two identities are different personas and each is marked as simulated data", () => {
    expect(findFixedPersona(FEEDS_PERSONA)?.displayName).toBe("SIMULATED DATA");
    expect(findFixedPersona(PORTAL_PERSONA)?.displayName).toBe("SIMULATED DATA");
    expect(findFixedPersona(FEEDS_PERSONA)?.scope).not.toEqual(findFixedPersona(PORTAL_PERSONA)?.scope);
  });
});
