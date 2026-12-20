// What a mock that checks the identity mock's tokens needs of the identity: the keys and issuer to trust, read at each
// call because a reset of the identity mock makes new keys and old tokens must then fail (SIM-M365-04, FR-022).
// Test code only (SIM-MCK-18).
import type { IdentityMockServer } from "../identity/identity-mock-server";
import type { MockTrust } from "./mock-token-verifier";

export interface IdentityTrust {
  trust(): MockTrust;
}

// Hub users and the connectors' client applications are in the Evo-Sim tenant (F-004).
const HUB_TENANT = "evo-sim";

/** The started system's identity: the identity mock's run keys and issuer. */
export function trustOfIdentityMock(identity: IdentityMockServer, identityUrl: string, runId = "default"): IdentityTrust {
  const state = () => identity.stateFor(runId);
  return {
    trust: () => ({
      issuer: `${identityUrl}/runs/${runId}/${HUB_TENANT}/v2.0`,
      tenantId: state().tenant(HUB_TENANT).tenantId,
      publicKeys: state().keys.publicKeys(HUB_TENANT),
    }),
  };
}
