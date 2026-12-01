// Shared check for mock tokens (FR-007, FR-022, SIM-M365-04, SIM-MCK-18, NFR-INT-10).
// A mock accepts a token only if this run's own in-memory key signed it, the issuer and tenant are this run's,
// and it says it is simulated. Keys are KeyObjects held in memory; nothing here reads or writes a file.
// It accepts any audience (`aud`) on purpose: each caller (the backend, the identity mock's Graph routes)
// knows which audience it serves and must judge it after this check passes.
import { createVerify, type KeyObject } from "node:crypto";

export interface MockTrust {
  /** The one issuer this mock signs for, such as https://127.0.0.1:<port>/runs/<runId>/<tenantKey>/v2.0 */
  issuer: string;
  /** The synthetic tenant identifier of that issuer. */
  tenantId: string;
  /** Public keys of this run, by key identifier (`MOCK-KEY-...`). */
  publicKeys: ReadonlyMap<string, KeyObject>;
}

export type MockClaims = Record<string, unknown>;

/** The reason is for the mock's own log; callers show only a 401. */
export class MockTokenRefused extends Error {
  public readonly status = 401;
}

function refuse(reason: string): never {
  throw new MockTokenRefused(`Mock token refused: ${reason}`);
}

function readPart(part: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
    if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  } catch {
    // fall through to the refusal below
  }
  return refuse("a part of the token cannot be read");
}

/** Returns the claims of a valid mock token, or throws MockTokenRefused. */
export function verifyMockToken(jwt: string, trust: MockTrust, nowSeconds = Math.floor(Date.now() / 1000)): MockClaims {
  const parts = jwt.split(".");
  if (parts.length !== 3 || parts.some((part) => part === "")) return refuse("the token does not have three parts");
  const [headPart, bodyPart, signaturePart] = parts;
  const head = readPart(headPart);
  const claims = readPart(bodyPart);

  if (head.alg !== "RS256") return refuse("the signing method is not RS256");
  const keyId = head.kid;
  if (typeof keyId !== "string" || !keyId.startsWith("MOCK-KEY-")) return refuse("the key identifier is not a mock key");
  const publicKey = trust.publicKeys.get(keyId);
  if (!publicKey) return refuse("the key is not one of this run's keys");

  const signatureIsValid = createVerify("RSA-SHA256")
    .update(`${headPart}.${bodyPart}`)
    .verify(publicKey, Buffer.from(signaturePart, "base64url"));
  if (!signatureIsValid) return refuse("the signature is not valid");

  if (claims.iss !== trust.issuer) return refuse("the issuer is not this mock");
  if (claims.tid !== trust.tenantId) return refuse("the tenant is not this mock's tenant");
  if (claims.simulated !== true) return refuse("the token is not marked simulated");
  if (typeof claims.exp !== "number" || claims.exp <= nowSeconds) return refuse("the token has expired");
  if (typeof claims.nbf === "number" && claims.nbf > nowSeconds) return refuse("the token is not valid yet");
  return claims;
}
