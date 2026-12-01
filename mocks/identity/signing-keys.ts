// In-memory RS256 signing keys, one per tenant per run (FR-007, FR-022, SIM-MCK-18).
// Keys are made at start and again on every reset, so a token issued before a reset stops working.
// Nothing here reads or writes a file; the private key never leaves this object.
import { createSign, generateKeyPairSync, type KeyObject } from "node:crypto";
import type { TenantKey } from "./identity-seed";

export interface PublicJwk {
  kty: "RSA";
  use: "sig";
  kid: string;
  n: string;
  e: string;
  alg: "RS256";
}

interface KeyPair {
  keyId: string;
  privateKey: KeyObject;
  publicKey: KeyObject;
}

const TENANT_KEYS: readonly TenantKey[] = ["evo-sim", "gov-sim"];

export class SigningKeys {
  private readonly current = new Map<TenantKey, KeyPair>();
  // Counts across resets, so a new key never reuses an old key identifier.
  private generation = 0;

  public constructor() {
    this.rotate();
  }

  /** Replaces every tenant's key. Tokens signed with the old keys no longer verify. */
  public rotate(): void {
    this.generation += 1;
    for (const tenantKey of TENANT_KEYS) {
      const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
      this.current.set(tenantKey, { keyId: `MOCK-KEY-${tenantKey}-${this.generation}`, privateKey, publicKey });
    }
  }

  private pairFor(tenantKey: TenantKey): KeyPair {
    const pair = this.current.get(tenantKey);
    if (!pair) throw new Error(`No signing key for tenant ${tenantKey}.`);
    return pair;
  }

  /** The public keys of one tenant by key identifier, for `verifyMockToken`. */
  public publicKeys(tenantKey: TenantKey): ReadonlyMap<string, KeyObject> {
    const pair = this.pairFor(tenantKey);
    return new Map([[pair.keyId, pair.publicKey]]);
  }

  /** The key set the signing-keys operation returns: public parts only. */
  public jwks(tenantKey: TenantKey): { keys: PublicJwk[] } {
    const pair = this.pairFor(tenantKey);
    const { n, e } = pair.publicKey.export({ format: "jwk" });
    return { keys: [{ kty: "RSA", use: "sig", kid: pair.keyId, n: String(n), e: String(e), alg: "RS256" }] };
  }

  /** Signs claims as a compact JWT with this tenant's current key. */
  public sign(tenantKey: TenantKey, claims: Record<string, unknown>): string {
    const pair = this.pairFor(tenantKey);
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const head = encode({ alg: "RS256", typ: "JWT", kid: pair.keyId });
    const body = encode(claims);
    const signature = createSign("RSA-SHA256").update(`${head}.${body}`).sign(pair.privateKey);
    return `${head}.${body}.${signature.toString("base64url")}`;
  }
}
