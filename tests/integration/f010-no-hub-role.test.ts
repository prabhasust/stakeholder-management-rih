// F-010 FR-004, FR-005, FR-010, threats T-05 and T-06: GET /api/me 1.1.0 against the running identity mock.
// A board-reader account is refused as a no-group account is; every other account gets its roles and the mode.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { JoseTokenVerifier } from "../../services/bff/src/auth/jose-token-verifier";
import type { TokenVerifier, VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { parseEnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import { bearer, issueToken, simulatedProfileJson, startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import { compileOpenApiSchema, F010_CONTRACT_FOLDER, loadOpenApi } from "../helpers/contract-validator";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { HUB_GROUP_ID, OTHER_HUB_GROUP_ID } from "../helpers/mini-identity-seed";

const document = loadOpenApi("bff-me.openapi.yaml", F010_CONTRACT_FOLDER);
const signedInUser = compileOpenApiSchema(document, "SignedInUser");

const HUB_USER = "test.user01@evo-sim.example";
const NO_HUB_GROUP_USER = "test.user02@evo-sim.example";

let identity: IdentityMockHarness;
const toClose: BackendHarness[] = [];

beforeAll(async () => {
  identity = await startIdentityMockForTest();
});
afterAll(async () => {
  for (const backend of toClose) await backend.close();
  await identity.close();
});

async function start(options: Parameters<typeof startBackendForTest>[0] = {}): Promise<BackendHarness> {
  const backend = await startBackendForTest({ identity, ...options });
  toClose.push(backend);
  return backend;
}

describe("a board-reader account (hub group, no role)", () => {
  it("gets 403 not_allowed, logged as no_hub_role with the correlation id, and the same body as a no-hub-group account", async () => {
    // The board-reader group grants no role: the first hub group of the fixture is changed to that.
    const backend = await start({
      changeProfile: (profile) => {
        profile.identity.hubGroupRoles.find((entry: { groupId: string }) => entry.groupId === HUB_GROUP_ID).roles = [];
      },
    });
    const boardReader = await backend.request("/api/me", { headers: bearer(await issueToken(identity, { userPrincipalName: HUB_USER })) });
    expect(boardReader.status).toBe(403);
    expect(boardReader.json().type).toBe("urn:srih:problem:not_allowed");
    const logged = backend.log.entries.at(-1);
    expect(logged).toMatchObject({ eventType: "request.refused", reason: "no_hub_role" });
    expect(logged?.requestId).toBe(boardReader.headers["x-request-id"]);

    const noGroup = await backend.request("/api/me", { headers: bearer(await issueToken(identity, { userPrincipalName: NO_HUB_GROUP_USER })) });
    expect(backend.log.entries.at(-1)?.reason).toBe("no_hub_group");
    // The reply does not say which reason applied: only the request identifier differs.
    const withoutRequestId = (text: string) => text.replace(/"requestId":"[^"]*"/, "");
    expect(withoutRequestId(boardReader.text)).toBe(withoutRequestId(noGroup.text));
    expect(boardReader.text).not.toContain(HUB_GROUP_ID);
  });

  // T096 observability: delivery to monitoring is F-008; here, each refusal must leave one clean log line it can count.
  it("writes one request.refused line per no_hub_role refusal, with the correlation id and reason and no token or group id", async () => {
    const backend = await start({
      changeProfile: (profile) => {
        profile.identity.hubGroupRoles.find((entry: { groupId: string }) => entry.groupId === HUB_GROUP_ID).roles = [];
      },
    });
    const refusals: { requestId: string; token: string }[] = [];
    for (let attempt = 0; attempt < 2; attempt++) {
      const token = await issueToken(identity, { userPrincipalName: HUB_USER });
      const reply = await backend.request("/api/me", { headers: bearer(token) });
      expect(reply.status).toBe(403);
      refusals.push({ requestId: String(reply.headers["x-request-id"]), token });
    }

    for (const { requestId, token } of refusals) {
      const lines = backend.log.entries.filter((entry) => entry.requestId === requestId && entry.eventType === "request.refused");
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatchObject({ reason: "no_hub_role" });
      const written = JSON.stringify(lines[0]);
      expect(written).not.toContain(token);
      expect(written).not.toContain(HUB_GROUP_ID);
      expect(written).not.toContain(OTHER_HUB_GROUP_ID);
    }
    expect(backend.log.entries.filter((entry) => entry.reason === "no_hub_role")).toHaveLength(2);
  });
});

describe("an account that holds a role", () => {
  it("gets 200 with the roles in role order, the backend mode and F-004's fields, matching the 1.1.0 contract", async () => {
    const backend = await start();
    const reply = await backend.request("/api/me", { headers: bearer(await issueToken(identity, { userPrincipalName: HUB_USER })) });
    expect(reply.status).toBe(200);
    const body = reply.json();
    expect(signedInUser(body)).toBe(true);
    expect(body.roles).toEqual(["engager"]);
    expect(body.environmentMode).toBe(backend.profile.mode);
    expect(body.userPrincipalName).toBe(HUB_USER);
    expect(body.groupIds).toContain(HUB_GROUP_ID);
  });

  it("refuses to validate a reply that holds a property the contract does not declare", () => {
    expect(signedInUser({ extra: true })).toBe(false);
  });

  it("gets the union of the roles of two hub groups", async () => {
    const claims: VerifiedClaims = {
      oid: "oid-two-groups", tid: "tid-1", name: "Test Two Groups", preferred_username: "two.groups@evo-sim.example",
      scp: "access_as_user", acct: 0, groups: [OTHER_HUB_GROUP_ID, HUB_GROUP_ID],
    };
    const verifier: TokenVerifier = {
      inspect: () => ({ header: { kid: "REAL-KEY-1", alg: "RS256" }, claims: {} }),
      verify: async () => claims,
      isReady: async () => true,
    };
    const backend = await start({ verifier });
    const reply = await backend.request("/api/me", { headers: bearer("a.b.c") });
    expect(reply.status).toBe(200);
    expect(reply.json().roles).toEqual(["engager", "relationship_owner"]);
    expect(signedInUser(reply.json())).toBe(true);
  });
});

describe("the environment mode in the reply", () => {
  it("equals the profile mode", async () => {
    const profile = parseEnvironmentProfile(simulatedProfileJson(identity));
    const verifier = new JoseTokenVerifier(profile, { trustedCertificate: readFileSync(".local/tls/cert.pem") });
    const backend = await start({ verifier });
    const reply = await backend.request("/api/me", { headers: bearer(await issueToken(identity, { userPrincipalName: HUB_USER })) });
    expect(reply.json().environmentMode).toBe("simulated");
  });
});
