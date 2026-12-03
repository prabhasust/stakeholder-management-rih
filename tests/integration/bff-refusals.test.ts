// FR-003, FR-005, FR-010, FR-034, FR-037, FS-ACC-01, NFR-SEC-A12, SIM-TEN-02 (SC-002, SC-008, SC-012; threats T-02, T-03, T-04, T-06, T-07, T-29):
// the backend against the running identity mock. Every refused kind gets its answer, and no hub data.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { JoseTokenVerifier } from "../../services/bff/src/auth/jose-token-verifier";
import type { TokenVerifier, UnverifiedToken, VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { readFileSync } from "node:fs";
import { compileOpenApiSchema, F010_CONTRACT_FOLDER, loadOpenApi } from "../helpers/contract-validator";
import { bearer, issueToken, simulatedProfileJson, startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import { readClaims, startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { parseEnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import { HUB_GROUP_ID, miniAccountObjectId } from "../helpers/mini-identity-seed";

// F-010 supersedes F-004's 1.0.0 contract with 1.1.0 (roles, environmentMode), which restates every F-004 rule.
const document = loadOpenApi("bff-me.openapi.yaml", F010_CONTRACT_FOLDER);
const problem = compileOpenApiSchema(document, "Problem");
const signedInUser = compileOpenApiSchema(document, "SignedInUser");

const HUB_USER = "test.user01@evo-sim.example";
const NO_HUB_GROUP_USER = "test.user02@evo-sim.example";

/** Counts how many times the real verifier is asked to check a token. */
class CountingVerifier implements TokenVerifier {
  public verifyCalls = 0;
  public constructor(private readonly inner: TokenVerifier) {}
  public inspect(jwt: string): UnverifiedToken { return this.inner.inspect(jwt); }
  public async verify(jwt: string): Promise<VerifiedClaims> { this.verifyCalls += 1; return this.inner.verify(jwt); }
  public isReady(): Promise<boolean> { return this.inner.isReady(); }
}

let identity: IdentityMockHarness;
let backend: BackendHarness;
let counting: CountingVerifier;

beforeAll(async () => {
  identity = await startIdentityMockForTest();
  const profile = parseEnvironmentProfile(simulatedProfileJson(identity));
  counting = new CountingVerifier(new JoseTokenVerifier(profile, { trustedCertificate: readFileSync(".local/tls/cert.pem") }));
  backend = await startBackendForTest({ identity, verifier: counting });
});
afterAll(async () => {
  await backend.close();
  await identity.close();
});

const me = (headers?: Record<string, string>) => backend.request("/api/me", { headers });
const lastReason = () => backend.log.entries.at(-1)?.reason;

/** The reply is a 401 not_signed_in problem and holds nothing of the hub. */
function expectNotSignedIn(reply: Awaited<ReturnType<typeof me>>): void {
  expect(reply.status).toBe(401);
  expect(reply.json().type).toBe("urn:srih:problem:not_signed_in");
  expect(problem(reply.json())).toBe(true);
  expect(reply.text).not.toContain(HUB_GROUP_ID);
  expect(reply.text).not.toContain("objectId");
}

describe("401 not_signed_in", () => {
  it("a missing token", async () => {
    expectNotSignedIn(await me());
    expect(lastReason()).toBe("token_missing");
  });

  it("a malformed token", async () => {
    expectNotSignedIn(await me(bearer("not-a-jwt")));
    expect(lastReason()).toBe("token_malformed");
  });

  it("an altered token", async () => {
    const jwt = await issueToken(identity, { userPrincipalName: HUB_USER });
    const [head, body, signature] = jwt.split(".");
    // Change one character of the claims; the signature no longer fits.
    const altered = `${head}.${body.slice(0, -2)}${body.endsWith("AA") ? "BB" : "AA"}.${signature}`;
    expectNotSignedIn(await me(bearer(altered)));
    expect(["token_signature_invalid", "token_malformed"]).toContain(lastReason());
  });

  it("an expired token", async () => {
    expectNotSignedIn(await me(bearer(await issueToken(identity, { userPrincipalName: HUB_USER, lifetimeSeconds: -120 }))));
    expect(lastReason()).toBe("token_expired");
  });

  it("a token for another audience", async () => {
    expectNotSignedIn(await me(bearer(await issueToken(identity, { userPrincipalName: HUB_USER, audience: "api://another-service" }))));
    expect(lastReason()).toBe("token_wrong_audience");
  });

  it("a token with no scope", async () => {
    expectNotSignedIn(await me(bearer(await issueToken(identity, { userPrincipalName: HUB_USER, omitScope: true }))));
    expect(lastReason()).toBe("token_wrong_audience");
  });

  it("a Gov-Sim-issued token for an Evo-Sim account, so no SignedInUser", async () => {
    const reply = await me(bearer(await issueToken(identity, { userPrincipalName: HUB_USER, tenantKey: "gov-sim" })));
    expectNotSignedIn(reply);
  });
});

describe("403 not_allowed", () => {
  it("an account that holds no hub group", async () => {
    const reply = await me(bearer(await issueToken(identity, { userPrincipalName: NO_HUB_GROUP_USER })));
    expect(reply.status).toBe(403);
    expect(reply.json().type).toBe("urn:srih:problem:not_allowed");
    expect(problem(reply.json())).toBe(true);
    expect(lastReason()).toBe("no_hub_group");
  });

  it("a token with no groups claim is refused, with its own log reason", async () => {
    const reply = await me(bearer(await issueToken(identity, { userPrincipalName: HUB_USER, omitGroupsClaim: true })));
    expect(reply.status).toBe(403);
    expect(lastReason()).toBe("group_claim_missing");
  });

  it("a guest account is refused, and the same account without the override gets 200", async () => {
    const guest = await me(bearer(await issueToken(identity, { userPrincipalName: HUB_USER, guestAccount: true })));
    expect(guest.status).toBe(403);
    expect(guest.json().type).toBe("urn:srih:problem:not_allowed");
    expect(lastReason()).toBe("guest_account");
    const member = await me(bearer(await issueToken(identity, { userPrincipalName: HUB_USER })));
    expect(member.status).toBe(200);
  });
});

describe("200 for a valid token", () => {
  it("returns exactly that account's own groups, and accepts a token that carries no multi-factor claim", async () => {
    const jwt = await issueToken(identity, { userPrincipalName: HUB_USER });
    const claims = readClaims(jwt);
    expect(claims.amr).toBeUndefined();
    expect(claims.acr).toBeUndefined();
    const reply = await me(bearer(jwt));
    expect(reply.status).toBe(200);
    const user = reply.json();
    expect(signedInUser(user)).toBe(true);
    expect(user.objectId).toBe(miniAccountObjectId(1));
    expect(user.groupIds).toEqual([HUB_GROUP_ID]);
    expect(user.hubGroupIds).toEqual([HUB_GROUP_ID]);
    expect(user.simulated).toBe(true);
    expect(reply.text).not.toContain(miniAccountObjectId(2));
  });

  it("checks the same token again on a second request", async () => {
    const jwt = await issueToken(identity, { userPrincipalName: HUB_USER });
    const before = counting.verifyCalls;
    expect((await me(bearer(jwt))).status).toBe(200);
    expect((await me(bearer(jwt))).status).toBe(200);
    expect(counting.verifyCalls - before).toBe(2);
  });
});
