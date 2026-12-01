// FR-008, FR-021, SIM-MCK-05, SIM-M365-02: each fault mode changes every identity-mock operation except status.
import { afterEach, beforeAll, afterAll, describe, expect, it } from "vitest";
import { SLOW_DELAY_MILLISECONDS } from "../../mocks/identity/faults";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";

const SLOW_FOR_TEST = 300;
let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest({ slowDelayMilliseconds: SLOW_FOR_TEST }); });
afterAll(async () => { await identity.close(); });
afterEach(() => { identity.manager.setFault("default", "none"); });

const setFault = (mode: "down" | "slow" | "throttled" | "bad_data" | "duplicate") => identity.manager.setFault("default", mode);
const discovery = "/runs/default/evo-sim/v2.0/.well-known/openid-configuration";
const keys = "/runs/default/evo-sim/discovery/v2.0/keys";
const tokenPath = "/runs/default/evo-sim/oauth2/v2.0/token";

async function applicationToken(): Promise<string> {
  const reply = await identity.request(tokenPath, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials&client_id=00000000-0000-4000-8000-0000000000d1&client_secret=test-only-connector-credential-value&scope=https%3A%2F%2Fgraph.microsoft.com%2F.default",
  });
  return reply.json().access_token as string;
}

describe("down", () => {
  it("gives 503 with the copied error body on the OAuth, Graph and control operations", async () => {
    setFault("down");
    const oauth = await identity.request(discovery);
    expect(oauth.status).toBe(503);
    expect(oauth.json().error).toBeTruthy();
    const graph = await identity.request("/runs/default/graph/v1.0/users");
    expect(graph.status).toBe(503);
    expect(graph.json().error.code).toBe("ServiceUnavailable");
    const control = await identity.request("/runs/default/test-tokens", { method: "POST", body: "{}" });
    expect(control.status).toBe(503);
    expect(control.json().category).toBe("unavailable");
  });

  it("leaves the status operation answering", async () => {
    setFault("down");
    const status = await identity.request("/runs/default/status", { headers: { authorization: `Bearer ${identity.controlCredential}` } });
    expect(status.status).toBe(200);
  });
});

describe("slow", () => {
  it("uses a 10-second delay by default", () => {
    expect(SLOW_DELAY_MILLISECONDS).toBe(10_000);
  });

  it("replies, after the delay, with the normal answer", async () => {
    setFault("slow");
    const started = Date.now();
    const reply = await identity.request(discovery);
    expect(Date.now() - started).toBeGreaterThanOrEqual(SLOW_FOR_TEST - 20);
    expect(reply.status).toBe(200);
    expect(reply.json().issuer).toContain("/evo-sim/v2.0");
  });
});

describe("throttled", () => {
  it("gives 429 with Retry-After 30 on every family", async () => {
    setFault("throttled");
    for (const path of [discovery, "/runs/default/graph/v1.0/users"]) {
      const reply = await identity.request(path);
      expect(reply.status).toBe(429);
      expect(reply.headers["retry-after"]).toBe("30");
    }
  });
});

describe("bad_data", () => {
  it("gives 502 with a body that is not the 200 body", async () => {
    setFault("bad_data");
    for (const path of [discovery, keys, "/runs/default/graph/v1.0/users"]) {
      const reply = await identity.request(path);
      expect(reply.status).toBe(502);
      expect(reply.json().issuer).toBeUndefined();
      expect(reply.json().keys).toBeUndefined();
      expect(reply.json().value).toBeUndefined();
    }
  });
});

describe("duplicate", () => {
  it("lists each directory item twice", async () => {
    const application = await applicationToken();
    const headers = { authorization: `Bearer ${application}` };
    const normal = (await identity.request("/runs/default/graph/v1.0/users", { headers })).json().value as Array<{ id: string }>;
    setFault("duplicate");
    const doubled = (await identity.request("/runs/default/graph/v1.0/users", { headers })).json().value as Array<{ id: string }>;
    expect(normal.length).toBeGreaterThan(0);
    expect(doubled).toHaveLength(normal.length * 2);
    expect(doubled.filter((item) => item.id === normal[0].id)).toHaveLength(2);
  });

  it("doubles a single-object reply into an array, which fails that reply's schema", async () => {
    setFault("duplicate");
    const reply = await identity.request(discovery);
    expect(reply.status).toBe(200);
    expect(Array.isArray(reply.json())).toBe(true);
    expect(reply.json()).toHaveLength(2);
    const keyReply = await identity.request(keys);
    expect(Array.isArray(keyReply.json())).toBe(true);
  });

  it("does not change an error reply", async () => {
    setFault("duplicate");
    const reply = await identity.request("/runs/default/graph/v1.0/users");
    expect(reply.status).toBe(401);
    expect(Array.isArray(reply.json())).toBe(false);
  });
});
