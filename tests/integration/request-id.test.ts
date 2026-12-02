// FR-017, SIM-MCK-12: segment 1 of the request-identifier chain. The identifier a caller sends to the backend is in the
// backend's log line for that request and in the reply header. (Segment 2, backend to mock, is T094; the whole chain is F-005's.)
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

describe("request identifier at the backend", () => {
  it("appears in the log line and the reply header, for a request that is accepted and one that is refused", async () => {
    const accepted = crypto.randomUUID();
    const refused = crypto.randomUUID();
    const good = await backend.request("/api/me", { headers: { ...bearer(await issueToken(identity, { userPrincipalName: "test.user01@evo-sim.example" })), "x-request-id": accepted } });
    const bad = await backend.request("/api/me", { headers: { "x-request-id": refused } });
    expect(good.headers["x-request-id"]).toBe(accepted);
    expect(bad.headers["x-request-id"]).toBe(refused);
    expect(backend.log.entries.filter((entry) => entry.requestId === accepted)).toHaveLength(1);
    expect(backend.log.entries.filter((entry) => entry.requestId === refused)).toHaveLength(1);
  });
});
