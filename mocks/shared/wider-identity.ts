// Who signs the person tokens the three wider-backend mocks (warehouse, database, reporting; F-042) trust, in simulated mode.
// Each mock accepts only a token signed by the identity mock's run keys for its own audience (WM-01, DEC-F042-15), so the
// hub sign-in token and a token meant for another target are refused. Test code only: product code never imports this folder.
import { randomUUID, type KeyObject } from "node:crypto";
import type { IdentityMockServer } from "../identity/identity-mock-server";
import { SigningKeys } from "../identity/signing-keys";
import type { MockTrust } from "./mock-token-verifier";
import { personTokenFor, type PersonTokenSigner, type TargetName } from "./person-token";

// Hub users sign in to the Evo-Sim tenant (F-004), the same one the reports mock trusts.
const HUB_TENANT = "evo-sim";

export interface WiderIdentity {
  /** Read at each call: the identity mock makes new keys on every reset, and old tokens must then fail. */
  trust(): MockTrust;
  /** The signer `personTokenFor` needs. */
  signer(): PersonTokenSigner;
  /** A token for the seeded hub user with this id, for one target's audience. */
  tokenFor(hubUserId: string, target: TargetName): string;
}

interface Source {
  issuer: string;
  tenantId(): string;
  publicKeys(): ReadonlyMap<string, KeyObject>;
  sign(claims: Record<string, unknown>): string;
}

function identityFrom(source: Source): WiderIdentity {
  const signer = (): PersonTokenSigner => ({ issuer: source.issuer, tenantId: source.tenantId(), sign: source.sign });
  return {
    trust: () => ({ issuer: source.issuer, tenantId: source.tenantId(), publicKeys: source.publicKeys() }),
    signer,
    tokenFor: (hubUserId, target) => personTokenFor(signer(), hubUserId, target),
  };
}

/** The started system's identity: the identity mock's run keys. */
export function identityOfIdentityMock(identity: IdentityMockServer, identityUrl: string, runId = "default"): WiderIdentity {
  const state = () => identity.stateFor(runId);
  return identityFrom({
    issuer: `${identityUrl}/runs/${runId}/${HUB_TENANT}/v2.0`,
    tenantId: () => state().tenant(HUB_TENANT).tenantId,
    publicKeys: () => state().keys.publicKeys(HUB_TENANT),
    sign: (claims) => state().keys.sign(HUB_TENANT, claims),
  });
}

/** An identity of its own, for testing one mock alone: its own keys. */
export function createStandaloneWiderIdentity(): WiderIdentity {
  const keys = new SigningKeys();
  const tenantId = randomUUID();
  return identityFrom({
    issuer: `https://127.0.0.1/runs/standalone-${randomUUID()}/${HUB_TENANT}/v2.0`,
    tenantId: () => tenantId,
    publicKeys: () => keys.publicKeys(HUB_TENANT),
    sign: (claims) => keys.sign(HUB_TENANT, claims),
  });
}
