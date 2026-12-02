// FR-004, FR-009, FR-036, SIM-M365-01 (threat T-12): the sign-in journey against the identity mock.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  BACKEND_AUDIENCE,
  CONNECTOR_CLIENT_ID,
  CONNECTOR_CREDENTIAL_VALUE,
  REDIRECT_URI,
  SESSION_TIMEOUT_MINUTES,
  WEB_CLIENT_ID,
  formBody,
  makePkcePair,
  openAuthorize,
  readClaims,
  readSignInHandle,
  startIdentityMockForTest,
  submitSignIn,
  type IdentityMockHarness,
} from "../helpers/identity-mock-harness";
import { HUB_GROUP_ID, miniAccountObjectId } from "../helpers/mini-identity-seed";

let harness: IdentityMockHarness;
beforeAll(async () => { harness = await startIdentityMockForTest(); });
afterAll(async () => { await harness.close(); });

const tokenEndpoint = (tenantKey = "evo-sim") => `/runs/default/${tenantKey}/oauth2/v2.0/token`;
const redeem = (values: Record<string, string>, tenantKey = "evo-sim") =>
  harness.request(tokenEndpoint(tenantKey), {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: formBody(values),
  });

/** Signs in as an account and returns the code, the verifier and the session cookie. */
async function signInAs(userPrincipalName: string, tenantKey = "evo-sim") {
  const pkce = makePkcePair();
  const page = await openAuthorize(harness, tenantKey, pkce.challenge);
  const { response, location } = await submitSignIn(harness, tenantKey, readSignInHandle(page), { action: "sign_in", userPrincipalName });
  return { pkce, response, location, cookie: String(response.headers["set-cookie"] ?? "").split(";")[0] };
}

const codeGrant = (code: string, verifier: string) => ({
  grant_type: "authorization_code",
  client_id: WEB_CLIENT_ID,
  code,
  redirect_uri: REDIRECT_URI,
  code_verifier: verifier,
});

describe("identity mock sign-in journey", () => {
  it("issues a token that carries the account's oid and groups, acct 0 and the session lifetime", async () => {
    const { pkce, location } = await signInAs("test.user01@evo-sim.example");
    const reply = await redeem(codeGrant(location.searchParams.get("code") ?? "", pkce.verifier));
    expect(reply.status).toBe(200);
    const claims = readClaims(reply.json().access_token);
    expect(claims.oid).toBe(miniAccountObjectId(1));
    expect(claims.groups).toEqual([HUB_GROUP_ID]);
    expect(claims.acct).toBe(0);
    expect(claims.aud).toBe(BACKEND_AUDIENCE);
    expect(claims.scp).toBe("access_as_user");
    expect(claims.exp - claims.iat).toBe(SESSION_TIMEOUT_MINUTES * 60);
    expect(reply.json().expires_in).toBe(SESSION_TIMEOUT_MINUTES * 60);
    expect(reply.json().refresh_token).toBeUndefined();
    const idClaims = readClaims(reply.json().id_token);
    expect(idClaims.aud).toBe(WEB_CLIENT_ID);
    expect(idClaims.nonce).toBe("nonce-1");
  });

  it("a wrong verifier gives 400 invalid_grant", async () => {
    const { location } = await signInAs("test.user01@evo-sim.example");
    const reply = await redeem(codeGrant(location.searchParams.get("code") ?? "", makePkcePair().verifier));
    expect(reply.status).toBe(400);
    expect(reply.json().error).toBe("invalid_grant");
  });

  it("a code works once", async () => {
    const { pkce, location } = await signInAs("test.user01@evo-sim.example");
    const grant = codeGrant(location.searchParams.get("code") ?? "", pkce.verifier);
    expect((await redeem(grant)).status).toBe(200);
    const again = await redeem(grant);
    expect(again.status).toBe(400);
    expect(again.json().error).toBe("invalid_grant");
  });

  const refusals: Array<[string, string, string, number]> = [
    ["a disabled account", "test.user03@evo-sim.example", "evo-sim", 50057],
    ["an account of another tenant", "test.user04@gov-sim.example", "evo-sim", 50020],
    ["an unknown account", "nobody.here@evo-sim.example", "evo-sim", 50034],
  ];
  for (const [name, upn, tenantKey, errorCode] of refusals) {
    it(`${name} gets no code (${errorCode})`, async () => {
      const { response, location } = await signInAs(upn, tenantKey);
      expect(response.status).toBe(302);
      expect(location.searchParams.get("error")).toBe("access_denied");
      expect(location.searchParams.get("code")).toBeNull();
      expect(location.searchParams.get("state")).toBe("state-1");
      expect(location.searchParams.get("error_codes")).toBe(String(errorCode));
    });
  }

  it("Cancel gives no code", async () => {
    const page = await openAuthorize(harness, "evo-sim", makePkcePair().challenge);
    const { location } = await submitSignIn(harness, "evo-sim", readSignInHandle(page), { action: "cancel" });
    expect(location.searchParams.get("error")).toBe("access_denied");
    expect(location.searchParams.get("code")).toBeNull();
  });

  it("refresh_token is refused", async () => {
    const reply = await redeem({ grant_type: "refresh_token", client_id: WEB_CLIENT_ID, "refresh_token": "test-only-anything" });
    expect(reply.status).toBe(400);
    expect(reply.json().error).toBe("invalid_grant");
  });

  it("an application token carries the role Directory.Read.All", async () => {
    const reply = await redeem({ grant_type: "client_credentials", client_id: CONNECTOR_CLIENT_ID, "client_secret": CONNECTOR_CREDENTIAL_VALUE });
    expect(reply.status).toBe(200);
    expect(readClaims(reply.json().access_token).roles).toEqual(["Directory.Read.All"]);
  });

  it("client_credentials with a wrong credential gets 401 invalid_client and no token", async () => {
    const reply = await redeem({ grant_type: "client_credentials", client_id: CONNECTOR_CLIENT_ID, "client_secret": "test-only-wrong-credential" });
    expect(reply.status).toBe(401);
    expect(reply.json().error).toBe("invalid_client");
    expect(reply.json().access_token).toBeUndefined();
  });

  it("after signOut the next authorize asks for an account again", async () => {
    const { cookie } = await signInAs("test.user01@evo-sim.example");
    expect(cookie).toContain("MOCK-SESSION=");
    const sso = await openAuthorize(harness, "evo-sim", makePkcePair().challenge, {}, cookie);
    expect(sso.status).toBe(302);
    expect(new URL(String(sso.headers.location)).searchParams.get("code")).toBeTruthy();
    await harness.request("/runs/default/evo-sim/oauth2/v2.0/logout", { headers: { cookie } });
    const asked = await openAuthorize(harness, "evo-sim", makePkcePair().challenge, {}, cookie);
    expect(asked.status).toBe(200);
    expect(asked.text).toContain("signInRequest");
  });

  it("prompt=login asks for an account even when a session exists", async () => {
    const { cookie } = await signInAs("test.user01@evo-sim.example");
    const asked = await openAuthorize(harness, "evo-sim", makePkcePair().challenge, { prompt: "login" }, cookie);
    expect(asked.status).toBe(200);
  });
});
