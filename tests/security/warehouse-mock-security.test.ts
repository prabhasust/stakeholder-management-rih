// F-042 T011 (NFR-INT-09, SIM-M365-04, FS-ACC-02): T-ID-02 for the warehouse mock (WM-01). Only an identity-mock token for a
// seeded person, signed by this run's keys, marked simulated and for the warehouse audience is accepted.
import { createSign, generateKeyPairSync } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TARGET_AUDIENCES } from "../../mocks/shared/person-token";
import { callWider, personWithNoRole, someSeededPerson, startWarehouseMock, type StartedWarehouseMock } from "../helpers/wider-mock-harness";

const PATH = "/warehouse/loads/LOAD-1";
const person = someSeededPerson();
let m: StartedWarehouseMock;
beforeAll(async () => { m = await startWarehouseMock(); });
afterAll(async () => { await m.close(); });

/** A token with the mock's header shape but signed by a key the run does not know (a "real-looking" token). */
function tokenSignedBy(claims: Record<string, unknown>, kid = "MOCK-KEY-NOT-THIS-RUN"): string {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const head = part({ alg: "RS256", kid });
  const body = part(claims);
  return `${head}.${body}.${createSign("RSA-SHA256").update(`${head}.${body}`).sign(privateKey).toString("base64url")}`;
}

describe("T-ID-02 WM-01: who may call the warehouse mock", () => {
  it("a seeded person with the warehouse token gets past the identity check (404: no such load)", async () => {
    expect((await callWider(m.target, "GET", PATH, { person })).status).toBe(404);
  });

  it("401 for no token", async () => { expect((await callWider(m.target, "GET", PATH)).status).toBe(401); });

  it("401 for a token whose key is not a MOCK-KEY- key", async () => {
    const claims = { aud: TARGET_AUDIENCES.warehouse, oid: person, simulated: true, exp: Math.floor(Date.now() / 1000) + 600 };
    expect((await callWider(m.target, "GET", PATH, { token: tokenSignedBy(claims, "real-key-1") })).status).toBe(401);
    expect((await callWider(m.target, "GET", PATH, { token: tokenSignedBy(claims) })).status).toBe(401);
  });

  it("401 for a token without simulated: true", async () => {
    const signer = m.target.identity.signer();
    const issuedAt = Math.floor(Date.now() / 1000);
    const token = signer.sign({ iss: signer.issuer, aud: TARGET_AUDIENCES.warehouse, tid: signer.tenantId, oid: person, iat: issuedAt, nbf: issuedAt, exp: issuedAt + 600 });
    expect((await callWider(m.target, "GET", PATH, { token })).status).toBe(401);
  });

  it("401 for the hub sign-in token and for another target's token", async () => {
    const signer = m.target.identity.signer();
    const issuedAt = Math.floor(Date.now() / 1000);
    const hubToken = signer.sign({ iss: signer.issuer, aud: "api://srih-hub", tid: signer.tenantId, oid: person, simulated: true, iat: issuedAt, nbf: issuedAt, exp: issuedAt + 600 });
    expect((await callWider(m.target, "GET", PATH, { token: hubToken })).status).toBe(401);
    for (const other of ["database", "reporting"] as const) {
      expect((await callWider(m.target, "GET", PATH, { token: m.target.identity.tokenFor(person, other) })).status).toBe(401);
    }
  });

  it("401 for the background-service persona and for an oid that is not seeded", async () => {
    const signer = m.target.identity.signer();
    const issuedAt = Math.floor(Date.now() / 1000);
    for (const oid of ["MOCK-BACKGROUND-SERVICE-PERSONA", "00000000-0000-4000-8000-00000000dead"]) {
      const token = signer.sign({ iss: signer.issuer, aud: TARGET_AUDIENCES.warehouse, tid: signer.tenantId, oid, simulated: true, iat: issuedAt, nbf: issuedAt, exp: issuedAt + 600 });
      expect((await callWider(m.target, "GET", PATH, { token })).status).toBe(401);
    }
  });

  it("401 for a run credential that is not this mock's", async () => {
    expect((await callWider(m.target, "GET", PATH, { person, runCredential: "MOCK-TOKEN-not-a-secret" })).status).toBe(401);
  });

  it("403 for a seeded person who holds no hub role", async () => {
    const roleless = personWithNoRole();
    expect(roleless, "the pack has seeded users with no role").toBeDefined();
    expect((await callWider(m.target, "GET", PATH, { person: roleless })).status).toBe(403);
  });
});
