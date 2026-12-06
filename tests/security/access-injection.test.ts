// T042 (T-INJ-01, T-TOK-01, T-TOK-02; FR-003, FR-032, NFR-SEC-A12, NFR-SEC-A04, FS-ACC-09): who a request is for and
// what it may do come from the verified token only.
// - A role, scope, clearance, user id, acting user or writer sent in the query or the body is refused 400 and never
//   reaches a decision or a log entry; a refusal's entry names the token's own object id.
// - A token with no `groups` claim is refused on every route.
// - A decision follows the groups in the token it is made with: a token with changed groups is decided on them, and a
//   token issued before a group removal in the identity mock keeps its groups.
// - No decision asks the directory: the identity mock's directory-call counter stays at 0 (its counter is T045's).
// Synthetic data only.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { bearer, issueToken, startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import { readClaims, startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { HUB_GROUP_ID, miniAccountObjectId } from "../helpers/mini-identity-seed";
import { fakeTokenFor, startAccessBackend, type AccessBackend } from "../support/access-backend";

const users = (JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;
const engager = users.find((user) => user.personaKey === "engager" && user.roles.length === 1)!;
const owner = users.find((user) => user.roles.includes("relationship_owner") && user.scopes.join() === engager.scopes.join())!;
const INJECTED = ["role", "scope", "clearance", "userId", "actingUser", "writer"];
const OTHER_USER = "0e5a1000-0000-5000-8000-0000000000aa";

let world: AccessBackend;
beforeAll(async () => { world = await startAccessBackend(); });
afterAll(async () => { await world.close(); });

const ROUTES = ["/api/v1/me/access", "/api/me"];
/** The identity mock's Microsoft Graph operations (mocks/identity/identity-mock-server.ts, family `graph`). */
const DIRECTORY_OPERATIONS = ["listUsers", "listGroups", "listGroupMembers"];

describe("T-INJ-01 a role, scope, clearance or user sent by the caller", () => {
  it("is refused 400 in the query, and nothing is decided or logged", async () => {
    for (const name of INJECTED) {
      const eventsBefore = world.events.length;
      const reply = await world.backend.request(`/api/v1/me/access?${name}=${OTHER_USER}`, { headers: bearer(fakeTokenFor(engager)) });
      expect(reply.status, name).toBe(400);
      expect(reply.json().type).toBe("urn:srih:problem:bad_request");
      expect(world.events.length).toBe(eventsBefore);
    }
  });

  it("is refused 400 in a body, where the route takes none, and nothing is decided or logged", async () => {
    for (const name of INJECTED) {
      const eventsBefore = world.events.length;
      const reply = await world.backend.request("/api/v1/me/access", {
        headers: { ...bearer(fakeTokenFor(engager)), "content-type": "application/json" },
        body: JSON.stringify({ [name]: OTHER_USER }),
      });
      expect(reply.status, name).toBe(400);
      expect(reply.text).not.toContain(OTHER_USER);
      expect(world.events.length).toBe(eventsBefore);
    }
  });

  it("names the token's own object id in a refusal's entry", async () => {
    const noRole = users.find((user) => user.roles.length === 0)!;
    const reply = await world.backend.request("/api/v1/me/access", { headers: { ...bearer(fakeTokenFor(noRole)), "x-request-id": "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b99" } });
    expect(reply.status).toBe(403);
    expect(world.events.at(-1)?.actingUser).toBe(noRole.hubUserId);
  });
});

describe("T-TOK-02 the groups of the token are the only groups", () => {
  it("refuses a token with no groups claim on every route, and logs each refusal", async () => {
    for (const route of ROUTES) {
      const eventsBefore = world.events.length;
      const reply = await world.backend.request(route, { headers: bearer(fakeTokenFor(engager, { groups: undefined })) });
      expect(reply.status, route).toBe(403);
      expect(reply.json().type).toBe("urn:srih:problem:not_allowed");
      const sent = world.events.slice(eventsBefore);
      expect(sent.map((facts) => [facts.actingUser, facts.outcome, facts.receipt]), route).toEqual([[engager.hubUserId, "refused", "role"]]);
    }
  });

  it("decides a token with changed groups on those groups", async () => {
    expect(owner.roles).toContain("relationship_owner");
    const before = await world.backend.request("/api/v1/me/access", { headers: bearer(fakeTokenFor(owner)) });
    expect(before.json().roles).toContain("relationship_owner");
    // The same person, a new token whose groups no longer give the relationship owner role.
    const after = await world.backend.request("/api/v1/me/access", { headers: bearer(fakeTokenFor({ hubUserId: owner.hubUserId, groupIds: engager.groupIds })) });
    expect(after.status).toBe(200);
    expect(after.json().roles).toEqual(["engager"]);
  });
});

describe("T-TOK-01 and T-TOK-02 against the identity mock", () => {
  let identity: IdentityMockHarness;
  let backend: BackendHarness;
  const account = { userPrincipalName: "test.user01@evo-sim.example" };

  beforeAll(async () => {
    identity = await startIdentityMockForTest();
    backend = await startBackendForTest({ identity });
  });
  afterAll(async () => {
    await backend.close();
    await identity.close();
  });

  it("keeps the old token's groups after a group removal, and issues the next token without the group", async () => {
    const oldToken = await issueToken(identity, account);
    expect(readClaims(oldToken).groups).toContain(HUB_GROUP_ID);

    // A person removes the account from the hub group in the directory.
    const state = identity.mock.stateFor(identity.runId);
    state.memberships = state.memberships.filter((membership) => !(membership.memberObjectId === miniAccountObjectId(1) && membership.groupObjectId === HUB_GROUP_ID));
    const newToken = await issueToken(identity, account);
    expect(readClaims(newToken).groups ?? []).not.toContain(HUB_GROUP_ID);

    expect((await backend.request("/api/me", { headers: bearer(oldToken) })).json().hubGroupIds).toContain(HUB_GROUP_ID);
    expect((await backend.request("/api/me", { headers: bearer(newToken) })).status).toBe(403);
  });

  // T045: the directory calls are counted from the identity mock's own request log (its status view, F-004's contract),
  // which names each call's operation; a Graph operation there is a directory call. No new status field is needed.
  it("decides without a directory call: no Graph operation appears in the identity mock's request log (T045)", async () => {
    const token = await issueToken(identity, { userPrincipalName: "test.user01@evo-sim.example" });
    await backend.request("/api/me", { headers: bearer(token) });
    await backend.request("/api/v1/me/access", { headers: bearer(token) });
    const status = await identity.request(`/runs/${identity.runId}/status`, { headers: { authorization: `Bearer ${identity.controlCredential}` } });
    const operations = (status.json().requestLog as Array<{ operationId: string }>).map((entry) => entry.operationId);
    // The log is the right one: it holds the token this test was issued.
    expect(operations).toContain("issueTestToken");
    expect(operations.filter((operation) => DIRECTORY_OPERATIONS.includes(operation))).toEqual([]);
  });
});
