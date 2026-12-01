// FR-022, SIM-MCK-06, SIM-MCK-15: a reset returns the identity mock to its seed and old tokens stop working.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  REDIRECT_URI,
  WEB_CLIENT_ID,
  formBody,
  makePkcePair,
  openAuthorize,
  readSignInHandle,
  startIdentityMockForTest,
  submitSignIn,
  type IdentityMockHarness,
} from "../helpers/identity-mock-harness";
import { miniAccountObjectId } from "../helpers/mini-identity-seed";

let harness: IdentityMockHarness;
beforeAll(async () => { harness = await startIdentityMockForTest(); });
afterAll(async () => { await harness.close(); });

const control = () => ({ authorization: `Bearer ${harness.controlCredential}`, "content-type": "application/json" });
const issue = (userPrincipalName: string) =>
  harness.request("/runs/default/test-tokens", { method: "POST", headers: control(), body: JSON.stringify({ userPrincipalName }) });
const applicationListing = async () => {
  const reply = await harness.request("/runs/default/evo-sim/oauth2/v2.0/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: "00000000-0000-4000-8000-0000000000d1", "client_secret": "test-only-connector-credential-value" }).toString(),
  });
  const jwt = reply.json()["access_token"] as string;
  const users = await harness.request("/runs/default/graph/v1.0/users", { headers: { authorization: `Bearer ${jwt}` } });
  return { jwt, users: users.json().value as Array<{ id: string; accountEnabled: boolean }> };
};

describe("identity mock reset", () => {
  it("returns users, groups and memberships to the seed after changes", async () => {
    const state = harness.mock.stateFor("default");
    const before = { users: state.users.length, groups: state.groups.length, memberships: state.memberships.length };
    state.setAccountEnabled(miniAccountObjectId(1), false);
    state.removeUser(miniAccountObjectId(2));
    state.removeGroup(state.groups[0].id);
    expect(state.users.length).toBeLessThan(before.users);

    expect(harness.manager.reset("default", "MOCK-TEST-PERSONA")).toBe(true);

    const after = harness.mock.stateFor("default");
    expect({ users: after.users.length, groups: after.groups.length, memberships: after.memberships.length }).toEqual(before);
    expect(after.users.find((user) => user.id === miniAccountObjectId(1))?.accountEnabled).toBe(true);
  });

  it("a token issued before the reset fails after it, at the directory and at the signing keys", async () => {
    const { jwt } = await applicationListing();
    const keysBefore = (await harness.request("/runs/default/evo-sim/discovery/v2.0/keys")).json().keys[0].kid as string;
    const userBefore = (await issue("test.user01@evo-sim.example")).json().accessToken as string;

    expect(harness.manager.reset("default", "MOCK-TEST-PERSONA")).toBe(true);

    const refused = await harness.request("/runs/default/graph/v1.0/users", { headers: { authorization: `Bearer ${jwt}` } });
    expect(refused.status).toBe(401);
    const keysAfter = (await harness.request("/runs/default/evo-sim/discovery/v2.0/keys")).json().keys[0].kid as string;
    expect(keysAfter).not.toBe(keysBefore);
    expect(userBefore.split(".").length).toBe(3);
    const fresh = await applicationListing();
    expect(fresh.users.length).toBeGreaterThan(0);
  });

  it("an authorization code issued before the reset is not accepted after it", async () => {
    const pkce = makePkcePair();
    const page = await openAuthorize(harness, "evo-sim", pkce.challenge);
    const { location } = await submitSignIn(harness, "evo-sim", readSignInHandle(page), { action: "sign_in", userPrincipalName: "test.user01@evo-sim.example" });
    const code = location.searchParams.get("code") ?? "";

    expect(harness.manager.reset("default", "MOCK-TEST-PERSONA")).toBe(true);

    const reply = await harness.request("/runs/default/evo-sim/oauth2/v2.0/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: formBody({ grant_type: "authorization_code", client_id: WEB_CLIENT_ID, code, redirect_uri: REDIRECT_URI, code_verifier: pkce.verifier }),
    });
    expect(reply.status).toBe(400);
    expect(reply.json().error).toBe("invalid_grant");
  });

  it("empties the request log", async () => {
    await harness.request("/runs/default/evo-sim/v2.0/.well-known/openid-configuration");
    expect(harness.manager.reset("default", "MOCK-TEST-PERSONA")).toBe(true);
    const status = await harness.request("/runs/default/status", { headers: control() });
    expect(status.json().requestLog.map((entry: { operationId: string }) => entry.operationId)).toEqual(["getIdentityMockStatus"]);
  });
});
