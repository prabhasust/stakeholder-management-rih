// FR-005, FR-008, NFR-INT-03 (threat T-10): when the identity service has a problem, the backend refuses with 503
// identity_unavailable and gives no data. A valid token is still checked, and accepted, while a cached key can check it.
import { afterEach, describe, expect, it } from "vitest";
import { bearer, issueToken, startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";

type Fault = "down" | "slow" | "throttled" | "bad_data" | "duplicate";
const open: Array<{ close: () => Promise<void> }> = [];
afterEach(async () => { for (const item of open.splice(0)) await item.close(); });

async function start(slowDelayMilliseconds?: number, keyFetchTimeLimitSeconds = 5): Promise<{ identity: IdentityMockHarness; backend: BackendHarness }> {
  const identity = await startIdentityMockForTest({ slowDelayMilliseconds });
  const backend = await startBackendForTest({
    identity,
    changeProfile: (profile) => { profile.identity.keyFetchTimeLimitSeconds = keyFetchTimeLimitSeconds; },
    // The profile check wants a cool-down of at least a second; the test sets none, after the check, so a key the
    // backend does not know is looked for at once.
    changeCheckedProfile: (profile) => ({ ...profile, identity: { ...profile.identity, keyRefetchCooldownSeconds: 0 } }),
  });
  open.push(backend, identity);
  return { identity, backend };
}

const hubUser = { userPrincipalName: "test.user01@evo-sim.example" };

describe("the identity service has a problem and the backend holds no keys", () => {
  it.each(["down", "throttled", "bad_data", "duplicate"] as Fault[])("%s: every request gets 503 identity_unavailable and no data", async (fault) => {
    const { identity, backend } = await start();
    const token = await issueToken(identity, hubUser);
    identity.manager.setFault("default", fault);
    const reply = await backend.request("/api/me", { headers: bearer(token) });
    expect(reply.status).toBe(503);
    expect(reply.json().type).toBe("urn:srih:problem:identity_unavailable");
    expect(reply.json().objectId).toBeUndefined();
  });

  it("slow: the key read ends at keyFetchTimeLimitSeconds, and the reply is 503", async () => {
    const { identity, backend } = await start(4000, 1);
    const token = await issueToken(identity, hubUser);
    identity.manager.setFault("default", "slow");
    const started = Date.now();
    const reply = await backend.request("/api/me", { headers: bearer(token) });
    expect(reply.status).toBe(503);
    expect(Date.now() - started).toBeLessThan(3000);
  });
});

describe("the identity service goes down after the backend has read the keys", () => {
  it("still checks a valid token against the cached keys and accepts it until it expires", async () => {
    const { identity, backend } = await start();
    const token = await issueToken(identity, hubUser);
    expect((await backend.request("/api/me", { headers: bearer(token) })).status).toBe(200);
    identity.manager.setFault("default", "down");
    expect((await backend.request("/api/me", { headers: bearer(token) })).status).toBe(200);
  });

  it("an altered token is still refused with 401 while the keys are cached", async () => {
    const { identity, backend } = await start();
    const token = await issueToken(identity, hubUser);
    await backend.request("/api/me", { headers: bearer(token) });
    identity.manager.setFault("default", "down");
    const altered = `${token.slice(0, -4)}AAAA`;
    expect((await backend.request("/api/me", { headers: bearer(altered) })).status).toBe(401);
  });

  it("answers 503 once no cached key can check the token (the issuer has new keys and cannot be read)", async () => {
    const { identity, backend } = await start();
    const first = await issueToken(identity, hubUser);
    await backend.request("/api/me", { headers: bearer(first) });
    identity.manager.reset("default", "MOCK-TEST-PERSONA"); // new signing keys
    const second = await issueToken(identity, hubUser);
    identity.manager.setFault("default", "down");
    const reply = await backend.request("/api/me", { headers: bearer(second) });
    expect(reply.status).toBe(503);
    expect(reply.json().type).toBe("urn:srih:problem:identity_unavailable");
  });
});
