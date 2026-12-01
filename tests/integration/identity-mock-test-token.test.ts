// FR-020, FR-037, SIM-MCK-04 (threat T-24): issueTestToken honours its overrides and needs the run's mock-control credential.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BACKEND_AUDIENCE, readClaims, startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { HUB_GROUP_ID, miniAccountObjectId } from "../helpers/mini-identity-seed";

let harness: IdentityMockHarness;
beforeAll(async () => { harness = await startIdentityMockForTest(); });
afterAll(async () => { await harness.close(); });

const issue = (body: Record<string, unknown>, credential = harness.controlCredential) =>
  harness.request("/runs/default/test-tokens", {
    method: "POST",
    headers: { ...(credential ? { authorization: `Bearer ${credential}` } : {}), "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const hubUser = { userPrincipalName: "test.user01@evo-sim.example" };

describe("identity mock test tokens", () => {
  it("issues a token for the account with its own oid, groups, scope and acct 0 by default", async () => {
    const reply = await issue(hubUser);
    expect(reply.status).toBe(201);
    const claims = readClaims(reply.json().accessToken);
    expect(claims).toMatchObject({ oid: miniAccountObjectId(1), groups: [HUB_GROUP_ID], scp: "access_as_user", acct: 0, aud: BACKEND_AUDIENCE, simulated: true });
    expect(reply.json().tenantKey).toBe("evo-sim");
  });

  it("lifetimeSeconds sets the lifetime, and a negative one gives an expired token", async () => {
    const short = readClaims((await issue({ ...hubUser, lifetimeSeconds: 120 })).json().accessToken);
    expect(short.exp - short.iat).toBe(120);
    const expired = readClaims((await issue({ ...hubUser, lifetimeSeconds: -120 })).json().accessToken);
    expect(expired.exp).toBeLessThan(Math.floor(Date.now() / 1000));
  });

  it("audience, omitScope, omitGroupsClaim and guestAccount each change the token as asked", async () => {
    expect(readClaims((await issue({ ...hubUser, audience: "api://another-service" })).json().accessToken).aud).toBe("api://another-service");
    expect(readClaims((await issue({ ...hubUser, omitScope: true })).json().accessToken).scp).toBeUndefined();
    expect(readClaims((await issue({ ...hubUser, omitGroupsClaim: true })).json().accessToken).groups).toBeUndefined();
    expect(readClaims((await issue({ ...hubUser, guestAccount: true })).json().accessToken).acct).toBe(1);
  });

  it("tenantKey gov-sim signs for the other tenant: another issuer and tenant, the same account", async () => {
    const evo = readClaims((await issue(hubUser)).json().accessToken);
    const reply = await issue({ ...hubUser, tenantKey: "gov-sim" });
    const gov = readClaims(reply.json().accessToken);
    expect(reply.json().tenantKey).toBe("gov-sim");
    expect(gov.iss).toContain("/gov-sim/");
    expect(gov.iss).not.toBe(evo.iss);
    expect(gov.tid).not.toBe(evo.tid);
  });

  it("an unknown account is 404, a disabled one is 409, an undeclared property is 400", async () => {
    expect((await issue({ userPrincipalName: "nobody.here@evo-sim.example" })).status).toBe(404);
    expect((await issue({ userPrincipalName: "test.user03@evo-sim.example" })).status).toBe(409);
    expect((await issue({ ...hubUser, extra: true })).status).toBe(400);
    expect((await issue({ ...hubUser, lifetimeSeconds: 99999 })).status).toBe(400);
  });

  it("a call without the mock-control credential gets 401", async () => {
    expect((await issue(hubUser, "")).status).toBe(401);
    expect((await issue(hubUser, "not-a-mock-credential")).status).toBe(401);
  });

  it("a call with another run's credential gets 403", async () => {
    const other = harness.manager.create("MOCK-TEST-PERSONA", "sys-002");
    const reply = await issue(hubUser, other.credential.credential);
    expect(reply.status).toBe(403);
    expect(reply.json()).toEqual({ category: "forbidden", retryable: false });
  });
});
