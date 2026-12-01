// FR-004, SIM-M365-01: the browser sign-in client (MSAL) sends the extra fields Entra ID accepts with every token
// request (library name and version, capabilities, `claims`, `client_info`, `offline_access`). The mock accepts them
// and still refuses a field Entra does not know.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  BACKEND_SCOPE, REDIRECT_URI, WEB_CLIENT_ID, formBody, makePkcePair, openAuthorize, readSignInHandle, startIdentityMockForTest,
  submitSignIn, type IdentityMockHarness,
} from "../helpers/identity-mock-harness";

let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest(); });
afterAll(async () => { await identity.close(); });

async function signInForCode(verifier: string, challenge: string): Promise<string> {
  const page = await openAuthorize(identity, "evo-sim", challenge);
  const handle = readSignInHandle(page);
  const { location } = await submitSignIn(identity, "evo-sim", handle, { action: "sign_in", userPrincipalName: "test.user01@evo-sim.example" });
  void verifier;
  return location.searchParams.get("code") ?? "";
}

async function redeem(extra: Record<string, string>) {
  const { verifier, challenge } = makePkcePair();
  const code = await signInForCode(verifier, challenge);
  return identity.request("/runs/default/evo-sim/oauth2/v2.0/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: formBody({
      grant_type: "authorization_code", client_id: WEB_CLIENT_ID, redirect_uri: REDIRECT_URI, code, code_verifier: verifier,
      scope: `openid profile ${BACKEND_SCOPE} offline_access`, ...extra,
    }),
  });
}

describe("token endpoint and the fields MSAL sends", () => {
  it("accepts the library, capability, claims and client_info fields", async () => {
    const reply = await redeem({
      "x-client-SKU": "msal.js.browser", "x-client-VER": "5.30.0", "x-ms-lib-capability": "retry-after, h429",
      client_info: "1", claims: JSON.stringify({ id_token: { signin_state: { essential: false } } }),
    });
    expect(reply.status).toBe(200);
    expect(reply.json().access_token).toBeTruthy();
  });

  it("still refuses a field Entra ID does not know", async () => {
    const reply = await redeem({ made_up_field: "x" });
    expect(reply.status).toBe(400);
  });
});
