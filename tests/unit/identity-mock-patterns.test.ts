// FR-007, FR-032, SIM-DAT-02, SIM-DAT-03, SIM-PRN-01: the patterns that keep the identity mock's data and tokens clearly simulated.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  CONNECTOR_CLIENT_ID,
  CONNECTOR_CREDENTIAL_VALUE,
  formBody,
  readClaims,
  startIdentityMockForTest,
  type IdentityMockHarness,
} from "../helpers/identity-mock-harness";

let harness: IdentityMockHarness;
let applicationJwt: string;

const listing = async (path: string) =>
  (await harness.request(`/runs/default/graph/v1.0${path}`, { headers: { authorization: `Bearer ${applicationJwt}` } })).json();

beforeAll(async () => {
  harness = await startIdentityMockForTest();
  const reply = await harness.request("/runs/default/evo-sim/oauth2/v2.0/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: formBody({ grant_type: "client_credentials", client_id: CONNECTOR_CLIENT_ID, "client_secret": CONNECTOR_CREDENTIAL_VALUE }),
  });
  applicationJwt = reply.json()["access_token"];
});
afterAll(async () => { await harness.close(); });

describe("identity mock patterns", () => {
  it("user principal names and mail use only the two simulation domains", async () => {
    const { value } = await listing("/users");
    expect(value.length).toBeGreaterThan(0);
    for (const user of value) {
      expect(user.userPrincipalName).toMatch(/@(evo-sim|gov-sim)\.example$/);
      expect(user.mail).toMatch(/@(evo-sim|gov-sim)\.example$/);
    }
  });

  it("group names start with SIM ", async () => {
    const { value } = await listing("/groups");
    for (const group of value) expect(group.displayName.startsWith("SIM ")).toBe(true);
  });

  it("signing key identifiers start with MOCK-KEY- for both tenants", async () => {
    for (const tenantKey of ["evo-sim", "gov-sim"]) {
      const reply = await harness.request(`/runs/default/${tenantKey}/discovery/v2.0/keys`);
      for (const key of reply.json().keys) expect(key.kid).toMatch(/^MOCK-KEY-(evo-sim|gov-sim)-[0-9]+$/);
    }
  });

  it("group members are users only", async () => {
    const groups = (await listing("/groups")).value as Array<{ id: string }>;
    for (const group of groups) {
      const { value } = await listing(`/groups/${group.id}/members`);
      for (const member of value) expect(member["@odata.type"]).toBe("#microsoft.graph.user");
    }
  });

  it("tenant identifiers are synthetic: version 5, zero-prefixed, and match no real-tenant shape", async () => {
    for (const tenantKey of ["evo-sim", "gov-sim"]) {
      const issuer = (await harness.request(`/runs/default/${tenantKey}/v2.0/.well-known/openid-configuration`)).json().issuer as string;
      expect(issuer.startsWith("https://127.0.0.1:")).toBe(true);
      expect(issuer).not.toMatch(/microsoftonline|windows\.net|sts\.windows/);
    }
    const tenantId = readClaims(applicationJwt).tid as string;
    expect(tenantId).toMatch(/^0e5a1000-0000-5000-8000-/);
  });

  it("every token carries simulated: true", async () => {
    expect(readClaims(applicationJwt).simulated).toBe(true);
    const issued = await harness.request("/runs/default/test-tokens", {
      method: "POST",
      headers: { authorization: `Bearer ${harness.controlCredential}`, "content-type": "application/json" },
      body: JSON.stringify({ userPrincipalName: "test.user01@evo-sim.example" }),
    });
    expect(readClaims(issued.json().accessToken).simulated).toBe(true);
  });
});
