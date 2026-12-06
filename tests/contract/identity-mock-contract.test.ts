// FR-020, FR-021, FR-022, SIM-MCK-01, SIM-MCK-04, SIM-MCK-07, SIM-MCK-13, SIM-MCK-16, SIM-MCK-17, SIM-M365-01, SIM-M365-02, SIM-M365-05:
// every identity-mock reply validates against identity-mock.openapi.yaml, and the refusals are the ones the contract lists.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { compileOpenApiSchema, loadOpenApi } from "../helpers/contract-validator";
import {
  makePkcePair,
  openAuthorize,
  formBody,
  readSignInHandle,
  startIdentityMockForTest,
  submitSignIn,
  CONNECTOR_CLIENT_ID,
  CONNECTOR_CREDENTIAL_VALUE,
  type IdentityMockHarness,
} from "../helpers/identity-mock-harness";
import { miniAccountObjectId } from "../helpers/mini-identity-seed";

const contract = loadOpenApi("identity-mock.openapi.yaml");
const schema = (name: string) => compileOpenApiSchema(contract, name);

let harness: IdentityMockHarness;
let applicationJwt: string;
const evo = (path: string) => `/runs/default/evo-sim${path}`;
const graph = (path: string, token?: string) =>
  harness.request(`/runs/default/graph/v1.0${path}`, { headers: token ? { authorization: `Bearer ${token}` } : undefined });

async function redeemApplicationToken(): Promise<string> {
  const reply = await harness.request(evo("/oauth2/v2.0/token"), {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: formBody({
      grant_type: "client_credentials",
      client_id: CONNECTOR_CLIENT_ID,
      "client_secret": CONNECTOR_CREDENTIAL_VALUE,
      scope: "https://graph.microsoft.com/.default",
    }),
  });
  return reply.json().access_token as string;
}

async function userToken(): Promise<string> {
  const reply = await harness.request("/runs/default/test-tokens", {
    method: "POST",
    headers: { authorization: `Bearer ${harness.controlCredential}`, "content-type": "application/json" },
    body: JSON.stringify({ userPrincipalName: "test.user01@evo-sim.example" }),
  });
  return reply.json().accessToken as string;
}

beforeAll(async () => {
  harness = await startIdentityMockForTest();
  applicationJwt = await redeemApplicationToken();
});
afterAll(async () => { await harness.close(); });

describe("identity mock contract: sign-in operations", () => {
  it("getOpenIdConfiguration returns the discovery document", async () => {
    const reply = await harness.request(evo("/v2.0/.well-known/openid-configuration"));
    expect(reply.status).toBe(200);
    expect(schema("OpenIdConfiguration")(reply.json())).toBe(true);
    expect(reply.json().issuer).toBe(`${harness.baseUrl}/runs/default/evo-sim/v2.0`);
  });

  it("getSigningKeys returns public keys only, with MOCK-KEY- identifiers", async () => {
    const reply = await harness.request(evo("/discovery/v2.0/keys"));
    expect(reply.status).toBe(200);
    expect(schema("JsonWebKeySet")(reply.json())).toBe(true);
    expect(reply.text).not.toMatch(/"(d|p|q|dp|dq|qi)"\s*:/);
  });

  it("an unknown tenant key is 404 with the copied error body", async () => {
    const reply = await harness.request("/runs/default/not-a-tenant/v2.0/.well-known/openid-configuration");
    expect(reply.status).toBe(404);
    expect(schema("OAuthError")(reply.json())).toBe(true);
  });

  it("an unknown run is 404 with the copied error body", async () => {
    const reply = await harness.request("/runs/no-such-run/evo-sim/v2.0/.well-known/openid-configuration");
    expect(reply.status).toBe(404);
    expect(schema("OAuthError")(reply.json())).toBe(true);
  });

  it("showSignInPage returns a page marked SIMULATED DATA with no password field", async () => {
    const reply = await openAuthorize(harness, "evo-sim", makePkcePair().challenge);
    expect(reply.status).toBe(200);
    expect(String(reply.headers["content-type"])).toContain("text/html");
    expect(reply.text).toContain("SIMULATED DATA");
    expect(reply.text).not.toMatch(/type="password"/i);
  });

  it("an invalid client_id or redirect_uri is 400 and never redirects", async () => {
    const badClient = await openAuthorize(harness, "evo-sim", makePkcePair().challenge, { client_id: "someone-else" });
    expect(badClient.status).toBe(400);
    expect(badClient.headers.location).toBeUndefined();
    expect(schema("OAuthError")(badClient.json())).toBe(true);
    const badRedirect = await openAuthorize(harness, "evo-sim", makePkcePair().challenge, { redirect_uri: "https://other.example/" });
    expect(badRedirect.status).toBe(400);
    expect(badRedirect.headers.location).toBeUndefined();
  });

  it("submitSignIn redirects with a code and the state", async () => {
    const page = await openAuthorize(harness, "evo-sim", makePkcePair().challenge);
    const { response, location } = await submitSignIn(harness, "evo-sim", readSignInHandle(page), {
      action: "sign_in",
      userPrincipalName: "test.user01@evo-sim.example",
    });
    expect(response.status).toBe(302);
    expect(location.searchParams.get("state")).toBe("state-1");
    expect(location.searchParams.get("code")).toBeTruthy();
  });

  it("redeemToken refuses a bad request with the copied error body", async () => {
    const reply = await harness.request(evo("/oauth2/v2.0/token"), {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: formBody({ grant_type: "password", client_id: CONNECTOR_CLIENT_ID }),
    });
    expect(reply.status).toBe(400);
    expect(schema("OAuthError")(reply.json())).toBe(true);
    expect(reply.json().error).toBe("unsupported_grant_type");
  });

  it("redeemToken returns a response that matches TokenResponse", async () => {
    const reply = await harness.request(evo("/oauth2/v2.0/token"), {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: formBody({ grant_type: "client_credentials", client_id: CONNECTOR_CLIENT_ID, "client_secret": CONNECTOR_CREDENTIAL_VALUE }),
    });
    expect(reply.status).toBe(200);
    expect(schema("TokenResponse")(reply.json())).toBe(true);
  });

  it("signOut redirects to a registered post-logout address and refuses another", async () => {
    const ok = await harness.request(evo("/oauth2/v2.0/logout?post_logout_redirect_uri=https%3A%2F%2F127.0.0.1%3A5173%2Fsigned-out"));
    expect(ok.status).toBe(302);
    expect(ok.headers.location).toBe("https://127.0.0.1:5173/signed-out");
    const bad = await harness.request(evo("/oauth2/v2.0/logout?post_logout_redirect_uri=https%3A%2F%2Fother.example%2F"));
    expect(bad.status).toBe(400);
    expect(schema("OAuthError")(bad.json())).toBe(true);
  });
});

describe("identity mock contract: directory operations", () => {
  it("listUsers pages with @odata.nextLink and every page matches UserPage", async () => {
    const first = await graph("/users?$top=2", applicationJwt);
    expect(first.status).toBe(200);
    expect(schema("UserPage")(first.json())).toBe(true);
    expect(first.json().value).toHaveLength(2);
    const nextLink = first.json()["@odata.nextLink"] as string;
    // Graph's own links keep the literal `$` in the paging parameter.
    expect(nextLink).toMatch(/[?&]\$skip\w+=/);
    const second = await harness.request(nextLink, { headers: { authorization: `Bearer ${applicationJwt}` } });
    expect(schema("UserPage")(second.json())).toBe(true);
    expect(second.json().value).toHaveLength(1);
    expect(second.json()["@odata.nextLink"]).toBeUndefined();
  });

  it("listUsers lists only the Evo-Sim tenant's users", async () => {
    const reply = await graph("/users", applicationJwt);
    const ids = reply.json().value.map((user: { id: string }) => user.id);
    expect(ids).toContain(miniAccountObjectId(1));
    expect(ids).not.toContain(miniAccountObjectId(4));
  });

  it("$select returns only the chosen properties, and the id", async () => {
    const reply = await graph("/users?$select=displayName,mail", applicationJwt);
    expect(schema("UserPage")(reply.json())).toBe(true);
    for (const user of reply.json().value) expect(Object.keys(user).sort()).toEqual(["displayName", "id", "mail"]);
  });

  it("an invalid query option is 400 with the Graph error body", async () => {
    for (const query of ["?$top=0", "?$top=1000", "?$select=passwordProfile"]) {
      const reply = await graph(`/users${query}`, applicationJwt);
      expect(reply.status).toBe(400);
      expect(schema("GraphError")(reply.json())).toBe(true);
    }
  });

  it("listGroups and listGroupMembers match their page schemas", async () => {
    const groups = await graph("/groups", applicationJwt);
    expect(schema("GroupPage")(groups.json())).toBe(true);
    expect(groups.json().value.every((group: { displayName: string }) => group.displayName.startsWith("SIM "))).toBe(true);
    const groupId = groups.json().value[0].id as string;
    const members = await graph(`/groups/${groupId}/members`, applicationJwt);
    expect(members.status).toBe(200);
    expect(schema("MemberPage")(members.json())).toBe(true);
  });

  it("an unknown group is 404 with the Graph error body", async () => {
    const reply = await graph("/groups/0e5a1000-0000-5000-8000-0000000000ff/members", applicationJwt);
    expect(reply.status).toBe(404);
    expect(schema("GraphError")(reply.json())).toBe(true);
  });

  it("a request with no token gets 401, and so does a token that is not this run's", async () => {
    const none = await graph("/users");
    expect(none.status).toBe(401);
    expect(schema("GraphError")(none.json())).toBe(true);
    const altered = await graph("/users", `${applicationJwt.slice(0, -4)}AAAA`);
    expect(altered.status).toBe(401);
  });

  it("a directory listing with a user token gets 403", async () => {
    const reply = await graph("/users", await userToken());
    expect(reply.status).toBe(403);
    expect(schema("GraphError")(reply.json())).toBe(true);
  });

  it("carries a client-request-id from the caller into the error body", async () => {
    const id = "6f1d6a3e-5b0e-4a63-8f0c-0d3a8a5d9c11";
    const reply = await harness.request("/runs/default/graph/v1.0/users", { headers: { "client-request-id": id } });
    expect(reply.json().error.innerError["client-request-id"]).toBe(id);
  });
});

describe("identity mock contract: throttled reply and status page", () => {
  it("a throttled run answers 429 with Retry-After and the copied error body", async () => {
    harness.manager.setFault("default", "throttled");
    try {
      const reply = await graph("/users", applicationJwt);
      expect(reply.status).toBe(429);
      expect(reply.headers["retry-after"]).toBe("30");
      expect(schema("GraphError")(reply.json())).toBe(true);
    } finally {
      harness.manager.setFault("default", "none");
    }
  });

  it("the status page states the mock version, the copied interface version and what is left out", async () => {
    const reply = await harness.request("/runs/default/status", { headers: { authorization: `Bearer ${harness.controlCredential}` } });
    expect(reply.status).toBe(200);
    const status = reply.json();
    // F-009 (identity mock 1.1.0, FR-016, ADR-005) changes the version, takes the joiner, mover or leaver line out of
    // leftOut and adds cannotProve. Everything else still matches this 1.0.0 contract.
    const { cannotProve, ...unchangedPart } = status;
    expect(schema("IdentityMockStatus")({ ...unchangedPart, mockVersion: "1.0.0" })).toBe(true);
    expect(status.mockVersion).toBe("1.1.0");
    expect(cannotProve).toHaveLength(2);
    expect(status.copiesInterface.identityPlatform).toBe("Microsoft identity platform v2.0 endpoints");
    expect(status.leftOut.join(" ").toLowerCase()).not.toMatch(/joiner, mover or leaver/);
  });

  it("the status page needs the mock-control credential: 401 without, 403 for another run's", async () => {
    const none = await harness.request("/runs/default/status");
    expect(none.status).toBe(401);
    expect(schema("ControlError")(none.json())).toBe(true);
    const other = harness.manager.create("MOCK-TEST-PERSONA", "sys-002");
    const wrong = await harness.request("/runs/default/status", { headers: { authorization: `Bearer ${other.credential.credential}` } });
    expect(wrong.status).toBe(403);
    expect(schema("ControlError")(wrong.json())).toBe(true);
  });

  it("an unknown run on the status page is 404", async () => {
    const reply = await harness.request("/runs/no-such-run/status", { headers: { authorization: `Bearer ${harness.controlCredential}` } });
    expect(reply.status).toBe(404);
  });
});
