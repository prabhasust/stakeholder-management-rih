// F-042: T-ID-02 (WM-01) written once for the database and reporting mocks: who may call a wider-backend mock. Only an
// identity-mock token for a seeded person, signed by this run's keys, marked simulated and for this mock's audience is accepted.
import { createSign, generateKeyPairSync } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TARGET_AUDIENCES, type TargetName } from "../../mocks/shared/person-token";
import { callWider, personWithNoRole, someSeededPerson, type WiderTarget } from "./wider-mock-harness";

/** A token with the mock's header shape but signed by a key the run does not know (a "real-looking" token). */
function tokenSignedBy(claims: Record<string, unknown>, kid: string): string {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const head = part({ alg: "RS256", kid });
  const body = part(claims);
  return `${head}.${body}.${createSign("RSA-SHA256").update(`${head}.${body}`).sign(privateKey).toString("base64url")}`;
}

export interface MockUnderTest {
  target: WiderTarget;
  close(): Promise<void>;
}

/** Registers the T-ID-02 tests for the mock `start` makes, calling `path` (a route that needs no body). */
export function describeIdentityChecks(label: string, name: TargetName, path: string, start: () => Promise<MockUnderTest>): void {
  const person = someSeededPerson();
  let m: MockUnderTest;
  beforeAll(async () => { m = await start(); });
  afterAll(async () => { await m.close(); });

  const claimsFor = (oid: string, extra: Record<string, unknown> = {}) => {
    const signer = m.target.identity.signer();
    const issuedAt = Math.floor(Date.now() / 1000);
    return { iss: signer.issuer, aud: TARGET_AUDIENCES[name], tid: signer.tenantId, oid, simulated: true, iat: issuedAt, nbf: issuedAt, exp: issuedAt + 600, ...extra };
  };
  const call = (options: Parameters<typeof callWider>[3] = {}) => callWider(m.target, "GET", path, options);

  describe(`T-ID-02 WM-01: who may call the ${label}`, () => {
    it("a seeded person with the right token gets past the identity check", async () => {
      expect([200, 404]).toContain((await call({ person })).status);
    });
    it("401 for no token", async () => { expect((await call()).status).toBe(401); });
    it("401 for a token whose key is not a MOCK-KEY- key, or not this run's", async () => {
      expect((await call({ token: tokenSignedBy(claimsFor(person), "real-key-1") })).status).toBe(401);
      expect((await call({ token: tokenSignedBy(claimsFor(person), "MOCK-KEY-NOT-THIS-RUN") })).status).toBe(401);
    });
    it("401 for a token without simulated: true", async () => {
      const token = m.target.identity.signer().sign(claimsFor(person, { simulated: undefined }));
      expect((await call({ token })).status).toBe(401);
    });
    it("401 for the hub sign-in token and for another target's token", async () => {
      const hubToken = m.target.identity.signer().sign(claimsFor(person, { aud: "api://srih-hub" }));
      expect((await call({ token: hubToken })).status).toBe(401);
      for (const other of (Object.keys(TARGET_AUDIENCES) as TargetName[]).filter((candidate) => candidate !== name)) {
        expect((await call({ token: m.target.identity.tokenFor(person, other) })).status, other).toBe(401);
      }
    });
    it("401 for the background-service persona and for an oid that is not seeded", async () => {
      for (const oid of ["MOCK-BACKGROUND-SERVICE-PERSONA", "00000000-0000-4000-8000-00000000dead"]) {
        expect((await call({ token: m.target.identity.signer().sign(claimsFor(oid)) })).status, oid).toBe(401);
      }
    });
    it("401 for a run credential that is not this mock's", async () => {
      expect((await call({ person, runCredential: "MOCK-TOKEN-not-a-secret" })).status).toBe(401);
    });
    it("403 for a seeded person who holds no hub role", async () => {
      const roleless = personWithNoRole();
      expect(roleless, "the pack has seeded users with no role").toBeDefined();
      expect((await call({ person: roleless })).status).toBe(403);
    });
  });
}
