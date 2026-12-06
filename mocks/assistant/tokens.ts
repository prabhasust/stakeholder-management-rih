// The user's token for the assistant in simulated mode (F-019 research R-01 and R-12; AST-01, AST-11).
// In sandbox the BFF gets this token by an on-behalf-of exchange for the Power Platform API. In simulated mode there is
// no exchange: the identity mock's own signing keys sign a mock JWT for the assistant's audience, carrying the user's
// `oid` and the agent-invoke permission in `scp`. The assistant mock trusts exactly those keys and that issuer.
// Test code only: product code never imports this folder (T-MCK-09).
import { randomUUID } from "node:crypto";
import type { KeyObject } from "node:crypto";
import type { IdentityMockServer } from "../identity/identity-mock-server";
import { SigningKeys } from "../identity/signing-keys";
import type { MockTrust } from "../shared/mock-token-verifier";

/** The Power Platform API audience the real assistant expects [Confirm] (connector specification §4). */
export const ASSISTANT_AUDIENCE = "https://api.powerplatform.com";
/** The delegated permission to invoke a Copilot Studio agent, as proposed for the register [Confirm] (DEC-F019-04). */
export const AGENT_INVOKE_PERMISSION = "CopilotStudio.Copilots.Invoke";
const TOKEN_LIFETIME_SECONDS = 3600;
// Hub users sign in to the Evo-Sim tenant (F-004).
const HUB_TENANT = "evo-sim";

export interface AssistantTokenOptions {
  /** Seconds the token lives; a negative number gives a token that has already expired (AST-01 tests). */
  lifetimeSeconds?: number;
  /** Leaves the agent-invoke permission out of `scp` (AST-11 tests). */
  withoutInvokePermission?: boolean;
  /** Another audience, to show the mock refuses a token meant for someone else (T-MCK-02). */
  audience?: string;
}

/** Who signs the assistant tokens and what the assistant mock trusts. */
export interface AssistantIdentity {
  /** Read at each call: the identity mock makes new keys on every reset, and old tokens must then fail. */
  trust(): MockTrust;
  /** A token for the assistant's audience, as the seeded user with this hub user id. */
  issueToken(hubUserId: string, options?: AssistantTokenOptions): string;
}

interface Signer {
  issuer: string;
  tenantId(): string;
  publicKeys(): ReadonlyMap<string, KeyObject>;
  sign(claims: Record<string, unknown>): string;
}

function identityFrom(signer: Signer): AssistantIdentity {
  return {
    trust: () => ({ issuer: signer.issuer, tenantId: signer.tenantId(), publicKeys: signer.publicKeys() }),
    issueToken(hubUserId, options = {}) {
      const nowSeconds = Math.floor(Date.now() / 1000);
      const exp = nowSeconds + (options.lifetimeSeconds ?? TOKEN_LIFETIME_SECONDS);
      // `iat` and `nbf` stay in the past, so an expired token is still a well-formed one (as F-004's tokens).
      const issuedAt = Math.min(nowSeconds, exp - 60);
      return signer.sign({
        iss: signer.issuer,
        aud: options.audience ?? ASSISTANT_AUDIENCE,
        tid: signer.tenantId(),
        oid: hubUserId,
        sub: hubUserId,
        scp: options.withoutInvokePermission ? "user_impersonation" : AGENT_INVOKE_PERMISSION,
        ver: "2.0",
        simulated: true,
        iat: issuedAt,
        nbf: issuedAt,
        exp,
      });
    },
  };
}

/** The started system's identity: the identity mock's run keys, under the issuer the identity mock signs as. */
export function identityOfIdentityMock(identity: IdentityMockServer, identityUrl: string, runId = "default"): AssistantIdentity {
  const state = () => identity.stateFor(runId);
  return identityFrom({
    issuer: `${identityUrl}/runs/${runId}/${HUB_TENANT}/v2.0`,
    tenantId: () => state().tenant(HUB_TENANT).tenantId,
    publicKeys: () => state().keys.publicKeys(HUB_TENANT),
    sign: (claims) => state().keys.sign(HUB_TENANT, claims),
  });
}

/** A stand-in identity of its own, for testing the mock alone: its own keys, issuer and tenant. */
export function createStandaloneIdentity(): AssistantIdentity {
  const keys = new SigningKeys();
  const tenantId = randomUUID();
  return identityFrom({
    issuer: `https://127.0.0.1/runs/standalone-${randomUUID()}/${HUB_TENANT}/v2.0`,
    tenantId: () => tenantId,
    publicKeys: () => keys.publicKeys(HUB_TENANT),
    sign: (claims) => keys.sign(HUB_TENANT, claims),
  });
}
