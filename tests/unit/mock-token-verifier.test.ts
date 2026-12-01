// FR-007, FR-022, SIM-M365-04, SIM-MCK-18, NFR-INT-10 (threat T-22): mock tokens are trusted only at this run's mock.
import { createSign, generateKeyPairSync, type KeyObject } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MockTokenRefused, verifyMockToken, type MockTrust } from "../../mocks/shared/mock-token-verifier";

const ISSUER = "https://127.0.0.1:3101/runs/default/evo-sim/v2.0";
const TENANT = "0e5a1000-0000-5000-8000-000000000001";
const KEY_ID = "MOCK-KEY-evo-sim-1";
const NOW = 1_800_000_000;

const base64url = (value: object | Buffer) =>
  Buffer.from(value instanceof Buffer ? value : JSON.stringify(value)).toString("base64url");

/** Signs a JWT the way a real issuer would; the unit test needs this because the verifier only reads. */
function sign(privateKey: KeyObject, claims: Record<string, unknown>, header: Record<string, unknown> = {}): string {
  const head = base64url({ alg: "RS256", typ: "JWT", kid: KEY_ID, ...header });
  const body = base64url({ iss: ISSUER, tid: TENANT, simulated: true, exp: NOW + 600, nbf: NOW - 60, ...claims });
  const signature = createSign("RSA-SHA256").update(`${head}.${body}`).sign(privateKey);
  return `${head}.${body}.${base64url(signature)}`;
}

const thisRun = generateKeyPairSync("rsa", { modulusLength: 2048 });
const unrelated = generateKeyPairSync("rsa", { modulusLength: 2048 });
const trust: MockTrust = { issuer: ISSUER, tenantId: TENANT, publicKeys: new Map([[KEY_ID, thisRun.publicKey]]) };

function refusalOf(jwt: string): MockTokenRefused {
  try {
    verifyMockToken(jwt, trust, NOW);
  } catch (error) {
    return error as MockTokenRefused;
  }
  throw new Error("expected the token to be refused");
}

describe("mock token verifier", () => {
  it("accepts a token signed with this run's key and issuer", () => {
    const claims = verifyMockToken(sign(thisRun.privateKey, { oid: "user-1" }), trust, NOW);
    expect(claims.oid).toBe("user-1");
  });

  it("refuses a token signed by an unrelated key with a real-looking issuer, with 401", () => {
    const realLooking = "https://login.microsoftonline.com/11111111-2222-4333-8444-555555555555/v2.0";
    const refusal = refusalOf(sign(unrelated.privateKey, { iss: realLooking }));
    expect(refusal).toBeInstanceOf(MockTokenRefused);
    expect(refusal.status).toBe(401);
  });

  it("refuses a token signed by an unrelated key even when it copies this run's key id and issuer", () => {
    expect(refusalOf(sign(unrelated.privateKey, {})).status).toBe(401);
  });

  it("refuses a token with a real-looking tid, even when signed with this run's key", () => {
    expect(refusalOf(sign(thisRun.privateKey, { tid: "11111111-2222-4333-8444-555555555555" })).status).toBe(401);
  });

  it("refuses a token whose key id does not start with MOCK-KEY-", () => {
    expect(refusalOf(sign(thisRun.privateKey, {}, { kid: "real-key-1" })).status).toBe(401);
  });

  it("refuses a token that is not marked simulated", () => {
    expect(refusalOf(sign(thisRun.privateKey, { simulated: false })).status).toBe(401);
  });

  it("refuses an expired token and an unsigned (alg none) token", () => {
    expect(refusalOf(sign(thisRun.privateKey, { exp: NOW - 1 })).status).toBe(401);
    const unsigned = `${base64url({ alg: "none", kid: KEY_ID })}.${base64url({ iss: ISSUER, tid: TENANT, simulated: true })}.`;
    expect(refusalOf(unsigned).status).toBe(401);
  });

  it("refuses text that is not a three-part token", () => {
    expect(refusalOf("not-a-jwt").status).toBe(401);
  });

  it("holds no key on disk: the source reads no file", () => {
    const source = readFileSync("mocks/shared/mock-token-verifier.ts", "utf8");
    expect(source).not.toMatch(/node:fs|readFile|writeFile/);
  });
});
