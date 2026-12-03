// FR-005, FR-006, NFR-SEC-A11 (threats T-07, PV-03): every backend reply matches bff-auth.openapi.yaml, undeclared properties refused.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { compileOpenApiSchema, F010_CONTRACT_FOLDER, loadOpenApi } from "../helpers/contract-validator";
import { bearer, issueToken, startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { miniAccountObjectId } from "../helpers/mini-identity-seed";

// F-010 supersedes F-004's 1.0.0 contract with 1.1.0 (roles, environmentMode), which restates every F-004 rule.
const document = loadOpenApi("bff-me.openapi.yaml", F010_CONTRACT_FOLDER);
const check = (name: string) => compileOpenApiSchema(document, name);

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

describe("backend contract", () => {
  it("/api/me matches SignedInUser, carries no-store, and an undeclared property would be refused", async () => {
    const reply = await backend.request("/api/me", { headers: bearer(await issueToken(identity, { userPrincipalName: "test.user01@evo-sim.example" })) });
    expect(reply.status).toBe(200);
    expect(check("SignedInUser")(reply.json())).toBe(true);
    expect(reply.headers["cache-control"]).toBe("no-store");
    expect(check("SignedInUser")({ ...reply.json(), extra: "x" })).toBe(false);
  });

  it("/api/me for one user holds no object identifier of another user", async () => {
    const reply = await backend.request("/api/me", { headers: bearer(await issueToken(identity, { userPrincipalName: "test.user01@evo-sim.example" })) });
    for (const number of [2, 3, 4]) expect(reply.text).not.toContain(miniAccountObjectId(number));
  });

  it("/health/live and /health/ready match Health", async () => {
    const live = await backend.request("/health/live");
    expect(live.status).toBe(200);
    expect(check("Health")(live.json())).toBe(true);
    const ready = await backend.request("/health/ready");
    expect(ready.status).toBe(200);
    expect(check("Health")(ready.json())).toBe(true);
    expect(ready.json().dependencies).toEqual([
      { name: "environment_profile", status: "ok" },
      { name: "issuer_keys", status: "ok" },
    ]);
  });

  it("every error reply matches Problem, with no undeclared property and the declared headers", async () => {
    const replies = [
      await backend.request("/api/me"),
      await backend.request("/api/me", { headers: { "x-request-id": "bad" } }),
      await backend.request("/api/me", { headers: bearer(await issueToken(identity, { userPrincipalName: "test.user02@evo-sim.example" })) }),
    ];
    for (const reply of replies) {
      expect(check("Problem")(reply.json())).toBe(true);
      expect(String(reply.headers["content-type"])).toContain("application/problem+json");
      expect(String(reply.headers["x-request-id"])).toBe(reply.json().requestId);
    }
    expect(replies[0].headers["www-authenticate"]).toBe('Bearer error="invalid_token"');
  });

  it("an error body never holds a stack, a path or a token", async () => {
    const reply = await backend.request("/api/me", { headers: bearer("a.b.c") });
    expect(reply.text).not.toMatch(/at \S+ \(|\/Users\/|node_modules|eyJ|Error:/);
  });
});
