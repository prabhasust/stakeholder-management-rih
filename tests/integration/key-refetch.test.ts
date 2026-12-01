// FR-005, NFR-SEC-A12 (threat T-28): tokens with made-up key names cannot make the backend call the issuer again and again.
import { createSign, generateKeyPairSync, randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bearer, issueToken, startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";

let identity: IdentityMockHarness;
let backend: BackendHarness;
beforeAll(async () => {
  identity = await startIdentityMockForTest();
  backend = await startBackendForTest({ identity });
});
afterAll(async () => {
  await backend.close();
  await identity.close();
});

const keyReads = async () => {
  const status = await identity.request("/runs/default/status", { headers: { authorization: `Bearer ${identity.controlCredential}` } });
  return (status.json().requestLog as Array<{ operationId: string }>).filter((entry) => entry.operationId === "getSigningKeys").length;
};

describe("signing-key refetch", () => {
  it("50 tokens with distinct random key names cause at most one key refetch, and each gets 401 token_signature_invalid", async () => {
    // A first valid request loads the keys, so what follows is a refetch if it happens at all.
    expect((await backend.request("/api/me", { headers: bearer(await issueToken(identity, { userPrincipalName: "test.user01@evo-sim.example" })) })).status).toBe(200);
    const readsBefore = await keyReads();

    const stranger = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    for (let index = 0; index < 50; index += 1) {
      const head = encode({ alg: "RS256", typ: "JWT", kid: `random-${randomBytes(6).toString("hex")}` });
      const body = encode({ iss: backend.profile.identity.trustedIssuer, aud: backend.profile.identity.backendAudience });
      const signature = createSign("RSA-SHA256").update(`${head}.${body}`).sign(stranger.privateKey).toString("base64url");
      const reply = await backend.request("/api/me", { headers: bearer(`${head}.${body}.${signature}`) });
      expect(reply.status).toBe(401);
      expect(backend.log.entries.at(-1)?.reason).toBe("token_signature_invalid");
    }

    expect((await keyReads()) - readsBefore).toBeLessThanOrEqual(1);
  }, 30_000);
});
