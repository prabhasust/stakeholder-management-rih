// The viewer's token for the reporting service in simulated mode (F-027 connector specification §4; RPT-01).
// In sandbox the BFF gets this token by an on-behalf-of exchange for the Power BI service. In simulated mode there is no
// exchange: the identity mock's own signing keys sign a mock JWT for the reporting audience, carrying the viewer's `oid`
// and directory groups. The reports mock trusts exactly those keys and that issuer, and works out the viewer's scopes
// and clearances from the groups. Test code only: product code never imports this folder (T-MCK-08).
import { randomUUID, type KeyObject } from "node:crypto";
import type { IdentityMockServer } from "../identity/identity-mock-server";
import { SigningKeys } from "../identity/signing-keys";
import type { MockTrust } from "../shared/mock-token-verifier";
import { findSeededUser } from "../shared/persona";

/** The Power BI service audience the real service expects [Confirm] (connector specification §4). */
export const REPORTS_AUDIENCE = "https://analysis.windows.net/powerbi/api";
/** The delegated permissions asked for, not yet approved in the register [Confirm] (OI-01, DEC-F027-07). */
const DELEGATED_PERMISSIONS = "Report.Read.All Dataset.Read.All";
const TOKEN_LIFETIME_SECONDS = 3600;
// Hub users sign in to the Evo-Sim tenant (F-004).
const HUB_TENANT = "evo-sim";

/** Who signs the reporting tokens and what the reports mock trusts. */
export interface ReportsIdentity {
  /** Read at each call: the identity mock makes new keys on every reset, and old tokens must then fail. */
  trust(): MockTrust;
  /** A token for the reporting audience, as the seeded user with this hub user id. */
  issueToken(hubUserId: string): string;
}

interface Signer {
  issuer: string;
  tenantId(): string;
  publicKeys(): ReadonlyMap<string, KeyObject>;
  groupIdsOf(hubUserId: string): readonly string[];
  sign(claims: Record<string, unknown>): string;
}

function identityFrom(signer: Signer): ReportsIdentity {
  return {
    trust: () => ({ issuer: signer.issuer, tenantId: signer.tenantId(), publicKeys: signer.publicKeys() }),
    issueToken(hubUserId) {
      const issuedAt = Math.floor(Date.now() / 1000);
      return signer.sign({
        iss: signer.issuer,
        aud: REPORTS_AUDIENCE,
        tid: signer.tenantId(),
        oid: hubUserId,
        sub: hubUserId,
        scp: DELEGATED_PERMISSIONS,
        groups: [...signer.groupIdsOf(hubUserId)],
        ver: "2.0",
        simulated: true,
        iat: issuedAt,
        nbf: issuedAt,
        exp: issuedAt + TOKEN_LIFETIME_SECONDS,
      });
    },
  };
}

/** The started system's identity: the identity mock's run keys and the groups its directory holds now. */
export function identityOfIdentityMock(identity: IdentityMockServer, identityUrl: string, runId = "default"): ReportsIdentity {
  const state = () => identity.stateFor(runId);
  return identityFrom({
    issuer: `${identityUrl}/runs/${runId}/${HUB_TENANT}/v2.0`,
    tenantId: () => state().tenant(HUB_TENANT).tenantId,
    publicKeys: () => state().keys.publicKeys(HUB_TENANT),
    groupIdsOf: (hubUserId) => state().groupIdsOf(hubUserId),
    sign: (claims) => state().keys.sign(HUB_TENANT, claims),
  });
}

/** A stand-in identity of its own, for testing the mock alone: its own keys, with the seeded users' groups. */
export function createStandaloneIdentity(): ReportsIdentity {
  const keys = new SigningKeys();
  const tenantId = randomUUID();
  return identityFrom({
    issuer: `https://127.0.0.1/runs/standalone-${randomUUID()}/${HUB_TENANT}/v2.0`,
    tenantId: () => tenantId,
    publicKeys: () => keys.publicKeys(HUB_TENANT),
    groupIdsOf: (hubUserId) => findSeededUser(hubUserId)?.groupIds ?? [],
    sign: (claims) => keys.sign(HUB_TENANT, claims),
  });
}
