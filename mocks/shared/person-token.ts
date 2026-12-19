// A signed-in person's token for ONE wider-backend target, simulated mode only (F-042 research.md "Where the tokens
// come from"; DEC-F042-15). The hub never passes its own sign-in token to a target, and it uses no service identity
// (Q7): each target mock accepts only an identity-mock token for its own audience, for a seeded hub user.
// The caller supplies the identity mock's signer, so this file holds no key and reads no file except the seeded users.
import { seededUsers } from "../../data/synthetic/seeded-users";

export const TARGET_AUDIENCES = {
  warehouse: "urn:srih:mock:warehouse",
  database: "urn:srih:mock:database",
  reporting: "urn:srih:mock:reporting",
} as const;

export type TargetName = keyof typeof TARGET_AUDIENCES;

/** What this file needs from the identity mock: its issuer, its tenant and a way to sign claims with this run's key. */
export interface PersonTokenSigner {
  issuer: string;
  tenantId: string;
  sign(claims: Record<string, unknown>): string;
}

const DEFAULT_LIFETIME_SECONDS = 3600;

/**
 * Signs a token for the seeded hub user `oid`, for `target`'s audience. An `oid` that is not a seeded hub user
 * (including the background-service persona) is refused here, so no such token can exist.
 */
export function personTokenFor(signer: PersonTokenSigner, oid: string, target: TargetName, lifetimeSeconds = DEFAULT_LIFETIME_SECONDS): string {
  if (!seededUsers().some((user) => user.hubUserId === oid)) {
    throw new Error(`Person token refused: ${oid} is not a seeded hub user.`);
  }
  const issuedAt = Math.floor(Date.now() / 1000);
  return signer.sign({
    iss: signer.issuer,
    aud: TARGET_AUDIENCES[target],
    tid: signer.tenantId,
    oid,
    sub: oid,
    ver: "2.0",
    simulated: true,
    iat: issuedAt,
    nbf: issuedAt,
    exp: issuedAt + lifetimeSeconds,
  });
}
