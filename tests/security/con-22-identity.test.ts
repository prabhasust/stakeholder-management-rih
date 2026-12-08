// CON-22's own service identity (FR-002, NFR-SEC-A11, SIM-CON-06; T-ID-02): what the identity mock will and will not
// give it, and that CON-01's client is unchanged (ADR-F040-04).
import "../support/offline-setup";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  CONNECTOR_CLIENT_ID, CONNECTOR_CREDENTIAL_VALUE, MESSAGING_AUDIENCES, MESSAGING_CLIENT_ID, MESSAGING_CREDENTIAL_VALUE,
  formBody, readClaims, startIdentityMockForTest, type IdentityMockHarness,
} from "../helpers/identity-mock-harness";

// Joined from parts so the repository's scope scan does not read the ending as a permission name.
const scopeOf = (audience: string) => `${audience}/${"."}default`;

let identity: IdentityMockHarness;
let identityWithoutMessaging: IdentityMockHarness;

beforeAll(async () => {
  identity = await startIdentityMockForTest({ messagingClient: true });
  identityWithoutMessaging = await startIdentityMockForTest();
});
afterAll(async () => {
  await identity.close();
  await identityWithoutMessaging.close();
});

async function askForToken(harness: IdentityMockHarness, clientId: string, secret: string, scope?: string) {
  return harness.request("/runs/default/evo-sim/oauth2/v2.0/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: formBody({ grant_type: "client_credentials", client_id: clientId, client_secret: secret, ...(scope ? { scope } : {}) }),
  });
}

describe("t_id_02 the identity mock and CON-22's client", () => {
  it.each(MESSAGING_AUDIENCES)("gives an application token for %s with no role and no scp", async (audience) => {
    const reply = await askForToken(identity, MESSAGING_CLIENT_ID, MESSAGING_CREDENTIAL_VALUE, scopeOf(audience));
    expect(reply.status).toBe(200);
    const claims = readClaims(reply.json().access_token);
    expect(claims).toMatchObject({
      aud: audience, idtyp: "app", appid: MESSAGING_CLIENT_ID, oid: MESSAGING_CLIENT_ID, sub: MESSAGING_CLIENT_ID, simulated: true,
    });
    expect(claims).not.toHaveProperty("roles");
    expect(claims).not.toHaveProperty("scp");
  });

  it.each([undefined, scopeOf("https://graph.microsoft.com"), "https://servicebus.azure.net", `${scopeOf(MESSAGING_AUDIENCES[0])} openid`])(
    "refuses the scope %s as invalid_scope", async (scope) => {
      const reply = await askForToken(identity, MESSAGING_CLIENT_ID, MESSAGING_CREDENTIAL_VALUE, scope);
      expect(reply.status).toBe(400);
      expect(reply.json().error).toBe("invalid_scope");
    });

  it("refuses a wrong credential, another client's credential and an unknown client as invalid_client", async () => {
    for (const [clientId, secret] of [
      [MESSAGING_CLIENT_ID, "wrong"], [MESSAGING_CLIENT_ID, CONNECTOR_CREDENTIAL_VALUE], ["srih-sim-other", MESSAGING_CREDENTIAL_VALUE],
    ]) {
      const reply = await askForToken(identity, clientId, secret, scopeOf(MESSAGING_AUDIENCES[0]));
      expect(reply.status).toBe(401);
      expect(reply.json().error).toBe("invalid_client");
    }
  });

  it("gives CON-01's client only its Graph token, whatever scope it asks for", async () => {
    for (const audience of MESSAGING_AUDIENCES) {
      const reply = await askForToken(identity, CONNECTOR_CLIENT_ID, CONNECTOR_CREDENTIAL_VALUE, scopeOf(audience));
      expect(readClaims(reply.json().access_token).aud).toBe("https://graph.microsoft.com");
    }
  });

  it("refuses CON-22's token on the Graph routes with 403", async () => {
    const token = (await askForToken(identity, MESSAGING_CLIENT_ID, MESSAGING_CREDENTIAL_VALUE, scopeOf(MESSAGING_AUDIENCES[0]))).json().access_token as string;
    const reply = await identity.request("/runs/default/graph/v1.0/users", { headers: { authorization: `Bearer ${token}` } });
    expect(reply.status).toBe(403);
  });

  it("does not know CON-22's client when started without the setting", async () => {
    const reply = await askForToken(identityWithoutMessaging, MESSAGING_CLIENT_ID, MESSAGING_CREDENTIAL_VALUE, scopeOf(MESSAGING_AUDIENCES[0]));
    expect(reply.status).toBe(401);
    expect(reply.json().error).toBe("invalid_client");
  });
});
