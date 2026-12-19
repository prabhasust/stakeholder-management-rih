// A person's token for one target's audience, simulated mode only (research.md "Where the tokens come from";
// DEC-F042-15). Covers FR-015, NFR-INT-08, SIM-M365-04; supports T-ID-02 and T-ID-03.
import { describe, expect, it } from "vitest";
import { SigningKeys } from "../../mocks/identity/signing-keys";
import { verifyMockToken } from "../../mocks/shared/mock-token-verifier";
import { personTokenFor, TARGET_AUDIENCES, type PersonTokenSigner } from "../../mocks/shared/person-token";
import { seededUsers } from "../../data/synthetic/seeded-users";

const TENANT = "gov-sim";
const keys = new SigningKeys();
const signer: PersonTokenSigner = {
  issuer: "https://127.0.0.1:3000/runs/test-run/gov-sim/v2.0",
  tenantId: "00000000-0000-4000-8000-000000000001",
  sign: (claims) => keys.sign(TENANT, claims),
};
const trust = { issuer: signer.issuer, tenantId: signer.tenantId, publicKeys: keys.publicKeys(TENANT) };
const seededOid = seededUsers()[0].hubUserId;

describe("personTokenFor", () => {
  it.each([
    ["warehouse", "urn:srih:mock:warehouse"],
    ["database", "urn:srih:mock:database"],
    ["reporting", "urn:srih:mock:reporting"],
  ] as const)("a token for a seeded oid carries the %s audience and simulated: true", (target, audience) => {
    const claims = verifyMockToken(personTokenFor(signer, seededOid, target), trust);
    expect(claims.aud).toBe(audience);
    expect(claims.oid).toBe(seededOid);
    expect(claims.simulated).toBe(true);
    expect(claims.idtyp).toBeUndefined(); // a person, never a service (no application identity, Q7)
  });

  it("names the three audiences once", () => {
    expect(TARGET_AUDIENCES).toEqual({
      warehouse: "urn:srih:mock:warehouse",
      database: "urn:srih:mock:database",
      reporting: "urn:srih:mock:reporting",
    });
  });

  it("refuses an oid that is not in seeded-hub-users.json", () => {
    expect(() => personTokenFor(signer, "00000000-0000-4000-8000-00000000dead", "warehouse")).toThrow(/not a seeded hub user/);
  });

  it("refuses the background-service persona", () => {
    expect(() => personTokenFor(signer, "MOCK-BACKGROUND-SERVICE-PERSONA", "database")).toThrow(/not a seeded hub user/);
  });

  it("gives a token another run's keys do not accept", () => {
    const otherRun = { ...trust, publicKeys: new SigningKeys().publicKeys(TENANT) };
    expect(() => verifyMockToken(personTokenFor(signer, seededOid, "reporting"), otherRun)).toThrow();
  });
});
