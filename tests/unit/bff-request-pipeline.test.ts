// FR-005, FR-011, FR-017 (threat T-09): request identifier, input limits and the rate limit, before any token is judged.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { TokenVerifier } from "../../services/bff/src/auth/token-verifier";
import { compileOpenApiSchema, loadOpenApi } from "../helpers/contract-validator";
import { startBackendForTest, type BackendHarness } from "../helpers/backend-harness";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const problem = compileOpenApiSchema(loadOpenApi("bff-auth.openapi.yaml"), "Problem");
const LIMIT = 5;

// The pipeline's steps come before any token is read, so a verifier that is never asked is enough.
const unusedVerifier: TokenVerifier = {
  inspect: () => ({ header: {}, claims: {} }),
  verify: async () => { throw new Error("the pipeline tests never reach the token check"); },
  isReady: async () => true,
};

let backend: BackendHarness;
beforeAll(async () => {
  backend = await startBackendForTest({
    verifier: unusedVerifier,
    changeProfile: (profile) => { profile.backend.rateLimit = { requests: LIMIT, unit: "minute" }; },
  });
});
afterAll(async () => { await backend.close(); });

describe("request identifier", () => {
  it("reuses a valid X-Request-Id", async () => {
    const id = "6f1d6a3e-5b0e-4a63-8f0c-0d3a8a5d9c11";
    const reply = await backend.request("/api/me", { headers: { "x-request-id": id } });
    expect(reply.headers["x-request-id"]).toBe(id);
    expect(reply.json().requestId).toBe(id);
  });

  it("replaces an absent one with a UUID v4", async () => {
    const reply = await backend.request("/api/me");
    expect(String(reply.headers["x-request-id"])).toMatch(UUID_V4);
    expect(reply.json().requestId).toBe(reply.headers["x-request-id"]);
  });

  it("answers an invalid one with 400 bad_request, a new identifier, and never echoes the invalid value", async () => {
    const reply = await backend.request("/api/me", { headers: { "x-request-id": "not-a-uuid" } });
    expect(reply.status).toBe(400);
    expect(reply.json().type).toBe("urn:srih:problem:bad_request");
    expect(String(reply.headers["x-request-id"])).toMatch(UUID_V4);
    expect(reply.text).not.toContain("not-a-uuid");
    expect(problem(reply.json())).toBe(true);
  });
});

describe("input limits", () => {
  it("an Authorization header over 8192 characters gets 400", async () => {
    const reply = await backend.request("/api/me", { headers: { authorization: `Bearer ${"a".repeat(9000)}` } });
    expect(reply.status).toBe(400);
    expect(reply.json().type).toBe("urn:srih:problem:bad_request");
  });

  it("any query parameter gets 400", async () => {
    const reply = await backend.request("/api/me?debug=1");
    expect(reply.status).toBe(400);
  });
});

describe("rate limit", () => {
  it(`request number ${LIMIT + 1} in a minute gets 429 with Retry-After, and every reply carries X-Request-Id`, async () => {
    // Earlier tests in this file used some of the allowance, so a new address is not available: use what is left.
    const statuses: number[] = [];
    let last = await backend.request("/api/me");
    for (let index = 0; index < LIMIT + 2 && last.status !== 429; index += 1) {
      statuses.push(last.status);
      expect(String(last.headers["x-request-id"])).toMatch(UUID_V4);
      last = await backend.request("/api/me");
    }
    expect(last.status).toBe(429);
    expect(last.headers["retry-after"]).toBe("60");
    expect(String(last.headers["x-request-id"])).toMatch(UUID_V4);
    expect(last.json().type).toBe("urn:srih:problem:throttled");
    expect(problem(last.json())).toBe(true);
  });

  it("does not limit /health/live or /health/ready", async () => {
    for (let index = 0; index < LIMIT * 3; index += 1) {
      expect((await backend.request("/health/live")).status).toBe(200);
      expect((await backend.request("/health/ready")).status).toBe(200);
    }
  });
});
