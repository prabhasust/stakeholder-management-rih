// FR-004, SIM-DIR-01: the browser's sign-in client reads the mock's discovery, keys and token endpoints from the web
// app's origin, as it does with Entra ID. The mock allows that origin (the registered redirect address) and no other.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { REDIRECT_URI, startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";

const webOrigin = new URL(REDIRECT_URI).origin;
const issuerPath = "/runs/default/evo-sim/v2.0";
let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest(); });
afterAll(async () => { await identity.close(); });

describe("identity mock and the browser's origin", () => {
  it.each([
    [`${issuerPath}/.well-known/openid-configuration`],
    ["/runs/default/evo-sim/discovery/v2.0/keys"],
  ])("%s allows the web app's origin", async (path) => {
    const reply = await identity.request(path, { headers: { Origin: webOrigin } });
    expect(reply.status).toBe(200);
    expect(reply.headers["access-control-allow-origin"]).toBe(webOrigin);
  });

  it("answers the token endpoint's preflight for the web app's origin", async () => {
    const reply = await identity.request("/runs/default/evo-sim/oauth2/v2.0/token", {
      method: "OPTIONS",
      headers: { Origin: webOrigin, "Access-Control-Request-Method": "POST" },
    });
    expect(reply.status).toBe(204);
    expect(reply.headers["access-control-allow-origin"]).toBe(webOrigin);
    expect(String(reply.headers["access-control-allow-methods"])).toContain("POST");
  });

  it("a token reply (even a refusal) carries the allowed origin, so the browser can read the error", async () => {
    const reply = await identity.request("/runs/default/evo-sim/oauth2/v2.0/token", {
      method: "POST",
      headers: { Origin: webOrigin, "content-type": "application/x-www-form-urlencoded" },
      body: "grant_type=authorization_code&code=not-a-code",
    });
    expect(reply.status).toBeGreaterThanOrEqual(400);
    expect(reply.headers["access-control-allow-origin"]).toBe(webOrigin);
  });

  it("lets the browser read Retry-After on a throttled reply", async () => {
    identity.manager.setFault("default", "throttled");
    const reply = await identity.request(`${issuerPath}/.well-known/openid-configuration`, { headers: { Origin: webOrigin } });
    identity.manager.setFault("default", "none");
    expect(reply.status).toBe(429);
    expect(String(reply.headers["access-control-expose-headers"])).toContain("Retry-After");
  });

  it("gives no allowance to any other origin", async () => {
    const reply = await identity.request(`${issuerPath}/.well-known/openid-configuration`, {
      headers: { Origin: "https://other.example.invalid" },
    });
    expect(reply.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
