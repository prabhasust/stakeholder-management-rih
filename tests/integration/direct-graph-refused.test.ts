// FR-002, NFR-INT-06, SIM-DIR-01, SIM-DIR-03 (threat T-16): the web app cannot list the directory directly. The mock's
// Graph paths refuse a request with no token (401) and a user's token (403).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bearer, issueToken } from "../helpers/backend-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";

let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest(); });
afterAll(async () => { await identity.close(); });

const paths = ["/runs/default/graph/v1.0/users", "/runs/default/graph/v1.0/groups"];

describe("the directory is not for a browser", () => {
  it.each(paths)("%s with no token gets 401", async (path) => {
    expect((await identity.request(path)).status).toBe(401);
  });

  it.each(paths)("%s with a signed-in user's token gets 403", async (path) => {
    const userToken = await issueToken(identity, { userPrincipalName: "test.user01@evo-sim.example" });
    expect((await identity.request(path, { headers: bearer(userToken) })).status).toBe(403);
  });

  it("gives no CORS allowance on a Graph path, even to the web app's origin", async () => {
    const reply = await identity.request(paths[0], { headers: { Origin: "https://127.0.0.1:5173" } });
    expect(reply.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
