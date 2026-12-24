// The token verifier adapter (FR-005, FR-008, NFR-SEC-A12, NFR-INT-03). It is the only file that imports `jose`.
//
// It checks signature, issuer and tenant, audience, and the times (with the profile's clock skew). The issuer's
// signing keys are read from the discovery document named in the profile:
//   - kept for 10 minutes;
//   - read again when a token names a key we do not hold, but at most once per `keyRefetchCooldownSeconds`, so a
//     caller sending tokens with made-up key names cannot make the backend call the issuer on every request (T-28);
//   - never waited on longer than `keyFetchTimeLimitSeconds`;
//   - if they cannot be read and none are held, the request is refused with IdentityUnavailable, never accepted.
import { decodeJwt, decodeProtectedHeader, errors, importJWK, jwtVerify, type JWK, type CryptoKey } from "jose";
import type { EnvironmentProfile } from "../config/environment-profile";
import { CLIENT_ID } from "./caller-application";
import { createFetchJson, type FetchJson } from "./fetch-json";
import { IdentityUnavailable, TokenRefused, type TokenVerifier, type UnverifiedToken, type VerifiedClaims } from "./token-verifier";

const KEY_CACHE_MILLISECONDS = 10 * 60 * 1000;

/**
 * The client a token was issued to. A version 2 token names it in `azp`. A version 1 token has no `azp` and names it in
 * `appid` instead (F-029 CR-F029-03), so that one is read, but only if it is shaped like a client id: anything else
 * is dropped, and a caller with no client is refused by the BFF's caller rule. `appid` is ignored on a version 2 token.
 */
function clientOf(ver: unknown, azp: unknown, appid: unknown): string | undefined {
  if (ver === "1.0") return typeof appid === "string" && CLIENT_ID.test(appid) ? appid : undefined;
  return typeof azp === "string" ? azp : undefined;
}

export interface JoseVerifierOptions {
  /** The identity mock's local certificate; given only in simulated mode. */
  trustedCertificate?: Buffer;
  /** Tests replace this to count or fail the key reads. */
  fetchJson?: FetchJson;
  now?: () => number;
}

export class JoseTokenVerifier implements TokenVerifier {
  private readonly fetchJson: FetchJson;
  private readonly now: () => number;
  private keys = new Map<string, CryptoKey | Uint8Array>();
  private keysLoadedAt = 0;
  private lastReadAt = Number.NEGATIVE_INFINITY;
  private jwksUri: string | undefined;
  // One read at a time: requests that arrive while it runs wait for the same answer.
  private reading: Promise<boolean> | undefined;

  public constructor(private readonly profile: EnvironmentProfile, options: JoseVerifierOptions = {}) {
    this.fetchJson = options.fetchJson ?? createFetchJson(options.trustedCertificate);
    this.now = options.now ?? Date.now;
  }

  public inspect(jwt: string): UnverifiedToken {
    // These two read the token and verify nothing. The mock-token guard uses them and only ever refuses.
    const header = decodeProtectedHeader(jwt);
    const claims = decodeJwt(jwt);
    return { header: { kid: typeof header.kid === "string" ? header.kid : undefined, alg: header.alg }, claims: { simulated: claims.simulated } };
  }

  public async isReady(): Promise<boolean> {
    return this.keys.size > 0 || this.readKeys();
  }

  public async verify(jwt: string): Promise<VerifiedClaims> {
    const { kid } = decodeProtectedHeader(jwt);
    const key = await this.keyFor(typeof kid === "string" ? kid : undefined);
    const { identity } = this.profile;
    try {
      const { payload } = await jwtVerify(jwt, key, {
        issuer: identity.trustedIssuer,
        audience: identity.backendAudience,
        algorithms: ["RS256"],
        clockTolerance: identity.clockSkewSeconds,
        currentDate: new Date(this.now()),
      });
      // The same issuer address can serve more than one tenant, so the tenant is checked as well (FR-005).
      if (payload.tid !== identity.tenantId) throw new TokenRefused("token_wrong_issuer");
      return this.readClaims(payload);
    } catch (error) {
      throw this.refusalFor(error);
    }
  }

  /** Picks the key that signed the token, reading the issuer's keys again only when the rules above allow. */
  private async keyFor(kid: string | undefined): Promise<CryptoKey | Uint8Array> {
    const now = this.now();
    const empty = this.keys.size === 0;
    const stale = !empty && now - this.keysLoadedAt > KEY_CACHE_MILLISECONDS;
    const unknownKey = kid === undefined || !this.keys.has(kid);
    const cooldownOver = now - this.lastReadAt >= this.profile.identity.keyRefetchCooldownSeconds * 1000;

    if (empty || stale || (unknownKey && cooldownOver)) {
      const read = await this.readKeys();
      // Stale keys that cannot be refreshed are still good for the tokens they signed. But when no held key can
      // check this token, we cannot tell a forged token from one signed with a key we could not read: not
      // available (503), never "not signed in" (FR-008).
      if (!read && (empty || unknownKey)) throw new IdentityUnavailable();
    }
    const key = kid === undefined ? undefined : this.keys.get(kid);
    if (!key) throw new TokenRefused("token_signature_invalid");
    return key;
  }

  /** Reads the discovery document and the keys. True when a usable key set was read. */
  private readKeys(): Promise<boolean> {
    this.reading ??= this.readKeysOnce().finally(() => { this.reading = undefined; });
    return this.reading;
  }

  private async readKeysOnce(): Promise<boolean> {
    this.lastReadAt = this.now();
    const limit = this.profile.identity.keyFetchTimeLimitSeconds * 1000;
    try {
      this.jwksUri ??= await this.discoverKeyAddress(limit);
      const document = await this.fetchJson(this.jwksUri, limit);
      const listed = (document as { keys?: unknown }).keys;
      if (!Array.isArray(listed) || listed.length === 0) return false;
      const next = new Map<string, CryptoKey | Uint8Array>();
      for (const jwk of listed as JWK[]) {
        if (typeof jwk.kid === "string") next.set(jwk.kid, await importJWK(jwk, "RS256"));
      }
      if (next.size === 0) return false;
      this.keys = next;
      this.keysLoadedAt = this.now();
      return true;
    } catch {
      // Whatever went wrong (down, slow, throttled, bad data), no new keys were learned.
      return false;
    }
  }

  private async discoverKeyAddress(limit: number): Promise<string> {
    const metadata = (await this.fetchJson(this.profile.identity.metadataUrl, limit)) as { issuer?: unknown; jwks_uri?: unknown };
    // A discovery document for another issuer is not ours to trust.
    if (metadata.issuer !== this.profile.identity.trustedIssuer || typeof metadata.jwks_uri !== "string") {
      throw new Error("The discovery document is not the trusted issuer's.");
    }
    // The key address must be on the same host as the discovery address in the profile, so a changed discovery
    // document cannot send the backend to call somewhere else.
    if (new URL(metadata.jwks_uri).origin !== new URL(this.profile.identity.metadataUrl).origin) {
      throw new Error("The discovery document names a key address on another host.");
    }
    return metadata.jwks_uri;
  }

  private readClaims(payload: Record<string, unknown>): VerifiedClaims {
    const { oid, tid, name, preferred_username: upn, scp, acct, groups, iat, azp, appid, ver } = payload;
    if (typeof oid !== "string" || typeof tid !== "string" || typeof name !== "string" || typeof upn !== "string") {
      throw new TokenRefused("token_malformed");
    }
    return {
      oid, tid, name, preferred_username: upn,
      scp: typeof scp === "string" ? scp : undefined,
      acct: typeof acct === "number" ? acct : undefined,
      groups: Array.isArray(groups) ? groups.filter((group): group is string => typeof group === "string") : undefined,
      // F-009: with no usable `iat` a directory gain waits for a new token; nothing is widened (data-model §3 rule 4).
      iat: typeof iat === "number" ? iat : undefined,
      // F-039: a token with no usable `azp` has an unknown caller application, which the BFF's caller rule refuses.
      azp: clientOf(ver, azp, appid),
    };
  }

  /** Turns a `jose` error into one of the reasons the rules name. Anything unexpected is a signature failure: refused, never accepted. */
  private refusalFor(error: unknown): Error {
    if (error instanceof TokenRefused || error instanceof IdentityUnavailable) return error;
    if (error instanceof errors.JWTExpired) return new TokenRefused("token_expired");
    if (error instanceof errors.JWTClaimValidationFailed) {
      if (error.claim === "iss") return new TokenRefused("token_wrong_issuer");
      if (error.claim === "aud") return new TokenRefused("token_wrong_audience");
      if (error.claim === "nbf" || error.claim === "exp") return new TokenRefused("token_expired");
    }
    return new TokenRefused("token_signature_invalid");
  }
}
