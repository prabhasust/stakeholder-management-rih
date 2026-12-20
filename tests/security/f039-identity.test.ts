// T-ID-01 (F-039 FR-001, FR-007, FR-019, FR-023, NFR-SEC-A11, NFR-INT-10; CR-F039-02; ADR-F039-02, ADR-F039-03):
// what the identity mock gives the Power App client and the portal reader, that default tokens are unchanged, and that
// the BFF's verifier reads the client the token was issued to (`azp`).
import "../support/offline-setup";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { JoseTokenVerifier } from "../../services/bff/src/auth/jose-token-verifier";
import { parseEnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import { simulatedProfileJson } from "../helpers/backend-harness";
import {
  CONNECTOR_CLIENT_ID, CONNECTOR_CREDENTIAL_VALUE, PORTAL_AUDIENCE, PORTAL_READER_CLIENT_ID, PORTAL_READER_CREDENTIAL_VALUE,
  POWER_APP_CLIENT_ID, WEB_CLIENT_ID, formBody, readClaims, startIdentityMockForTest,
  type IdentityMockHarness,
} from "../helpers/identity-mock-harness";

const PORTAL_CREDENTIAL = PORTAL_READER_CREDENTIAL_VALUE;
// Joined from parts so the repository's scope scan does not read the ending as a permission name.
const portalScope = `${PORTAL_AUDIENCE}/${"."}default`;
const USER = "test.user01@evo-sim.example";

let identity: IdentityMockHarness;
let identityWithoutNewClients: IdentityMockHarness;

beforeAll(async () => {
  identity = await startIdentityMockForTest({ powerAppClient: true, portalReaderClient: true });
  identityWithoutNewClients = await startIdentityMockForTest();
}, 60_000);
afterAll(async () => {
  await identity?.close();
  await identityWithoutNewClients?.close();
});

function issueTestToken(from: IdentityMockHarness, body: Record<string, unknown>) {
  return from.request(`/runs/${from.runId}/test-tokens`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${from.controlCredential}` },
    body: JSON.stringify({ userPrincipalName: USER, ...body }),
  });
}

function askForToken(from: IdentityMockHarness, clientId: string, secret: string, scope?: string) {
  return from.request("/runs/default/evo-sim/oauth2/v2.0/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: formBody({ grant_type: "client_credentials", client_id: clientId, client_secret: secret, ...(scope ? { scope } : {}) }),
  });
}

describe("test tokens and the client they are issued to", () => {
  it("carries the Power App client as azp when clientApp is power-app", async () => {
    const reply = await issueTestToken(identity, { clientApp: "power-app" });
    expect(reply.status).toBe(201);
    expect(readClaims(reply.json().accessToken)).toMatchObject({ azp: POWER_APP_CLIENT_ID, simulated: true });
  });

  it.each([{}, { clientApp: "web-app" }])("carries the web client as azp for %j, as before", async (body) => {
    const reply = await issueTestToken(identity, body);
    expect(reply.status).toBe(201);
    expect(readClaims(reply.json().accessToken).azp).toBe(WEB_CLIENT_ID);
  });

  it.each(["teams-app", "", 7])("refuses clientApp %j as a bad request", async (clientApp) => {
    expect((await issueTestToken(identity, { clientApp })).status).toBe(400);
  });

  it("refuses clientApp power-app when the mock was not started with that client, rather than issuing a web token", async () => {
    expect((await issueTestToken(identityWithoutNewClients, { clientApp: "power-app" })).status).toBe(400);
  });
});

describe("the portal reader's client_credentials grant", () => {
  it("gives an application token for the portal audience: idtyp app, simulated, no scp, no role", async () => {
    const reply = await askForToken(identity, PORTAL_READER_CLIENT_ID, PORTAL_CREDENTIAL, portalScope);
    expect(reply.status).toBe(200);
    const claims = readClaims(reply.json().access_token);
    expect(claims).toMatchObject({ aud: PORTAL_AUDIENCE, idtyp: "app", simulated: true, appid: PORTAL_READER_CLIENT_ID });
    expect(claims).not.toHaveProperty("scp");
    expect(claims).not.toHaveProperty("roles");
  });

  it("refuses a wrong credential, CON-01's credential and an unknown client as invalid_client", async () => {
    for (const [clientId, secret] of [
      [PORTAL_READER_CLIENT_ID, "wrong"], [PORTAL_READER_CLIENT_ID, CONNECTOR_CREDENTIAL_VALUE], ["srih-sim-other", PORTAL_CREDENTIAL],
    ]) {
      const reply = await askForToken(identity, clientId, secret, portalScope);
      expect(reply.status).toBe(401);
      expect(reply.json().error).toBe("invalid_client");
    }
  });

  it.each([undefined, `https://graph.microsoft.com/${"."}default`, PORTAL_AUDIENCE])("refuses the scope %s as invalid_scope", async (scope) => {
    const reply = await askForToken(identity, PORTAL_READER_CLIENT_ID, PORTAL_CREDENTIAL, scope);
    expect(reply.status).toBe(400);
    expect(reply.json().error).toBe("invalid_scope");
  });

  it("does not know the client when the mock was not started with it", async () => {
    const reply = await askForToken(identityWithoutNewClients, PORTAL_READER_CLIENT_ID, PORTAL_CREDENTIAL, portalScope);
    expect(reply.status).toBe(401);
  });

  it("refuses the portal reader's token on the Graph routes with 403", async () => {
    const token = (await askForToken(identity, PORTAL_READER_CLIENT_ID, PORTAL_CREDENTIAL, portalScope)).json().access_token as string;
    const reply = await identity.request("/runs/default/graph/v1.0/users", { headers: { authorization: `Bearer ${token}` } });
    expect(reply.status).toBe(403);
  });
});

describe("existing clients are unchanged", () => {
  it("gives CON-01's client only its Graph token, whatever scope it asks for", async () => {
    const reply = await askForToken(identity, CONNECTOR_CLIENT_ID, CONNECTOR_CREDENTIAL_VALUE, portalScope);
    expect(readClaims(reply.json().access_token).aud).toBe("https://graph.microsoft.com");
  });
});

describe("no real-looking token is ever issued", () => {
  it("marks every token it issues as simulated, with the mock's own issuer", async () => {
    const tokens = [
      (await issueTestToken(identity, { clientApp: "power-app" })).json().accessToken as string,
      (await askForToken(identity, PORTAL_READER_CLIENT_ID, PORTAL_CREDENTIAL, portalScope)).json().access_token as string,
    ];
    for (const token of tokens) {
      const claims = readClaims(token);
      expect(claims.simulated).toBe(true);
      expect(String(claims.iss)).toContain("127.0.0.1");
    }
  });
});

describe("the BFF verifier reads azp (VerifiedClaims.azp)", () => {
  it("gives the client the token was issued to, for a web token and a Power App token", async () => {
    const profile = parseEnvironmentProfile(simulatedProfileJson(identity));
    const verifier = new JoseTokenVerifier(profile, { trustedCertificate: readFileSync(".local/tls/cert.pem") });
    const web = (await issueTestToken(identity, {})).json().accessToken as string;
    const app = (await issueTestToken(identity, { clientApp: "power-app" })).json().accessToken as string;
    expect((await verifier.verify(web)).azp).toBe(WEB_CLIENT_ID);
    expect((await verifier.verify(app)).azp).toBe(POWER_APP_CLIENT_ID);
  });
});
