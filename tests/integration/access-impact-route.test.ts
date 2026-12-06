// T067 (T-IMP-01, T-IMP-02; FR-012, FR-032): POST /api/v1/access/settings/impact, through the backend over the real
// records mock. Four totals and nothing else: no id, name, scope or level breakdown; the record totals come from
// count-only calls by the service persona; user totals are null outside simulated mode; a non-administrator is 403;
// a count that fails (slow past the budget, throttled past the budget) gives 503 unavailable with no totals and
// nothing saved. The equality with the answer key's totals waits on the regenerated pack (T035): see
// implementation-notes.md. Synthetic data only.
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { previewSettingsImpact, type AccessSettings } from "../../packages/access-model";
import { validateSchema } from "../support/contract-validator";
import { fakeTokenFor, startAccessBackend, type AccessBackend } from "../support/access-backend";

const CONTRACT = "specs/006-access-model/contracts/access-bff.openapi.yaml";
const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] };
const administrator = key.seededHubUsers.find((user) => user.personaKey === "hub-administrator")!;
const NETWORK_SCOPE_GROUP = "0e5a1000-0000-5000-8000-5e85b7a10b63";

let world: AccessBackend;
// One attempt is cut off at 500 ms and the slow fault waits 2 s, so a slow count times out; a throttled reply asks
// for a wait (120 s) longer than the whole call budget, so it is not retried.
beforeAll(async () => {
  world = await startAccessBackend({ mock: { slowDelayMilliseconds: 2_000, retryAfterSeconds: 120 }, connector: { attemptTimeoutMilliseconds: 500 } });
});
afterAll(async () => { await world.close(); });
afterEach(() => { world.records.setFault("none"); });

const bearerOf = (user: Pick<SeededHubUserEntry, "hubUserId" | "groupIds">) => `Bearer ${fakeTokenFor(user)}`;
const preview = (body: unknown, user: Pick<SeededHubUserEntry, "hubUserId" | "groupIds"> = administrator) =>
  world.backend.request("/api/v1/access/settings/impact", {
    method: "POST", headers: { authorization: bearerOf(user), "content-type": "application/json" }, body: JSON.stringify(body),
  });

async function seededSettings(): Promise<{ settings: AccessSettings; versions: Record<string, string> }> {
  const reply = await world.backend.request("/api/v1/access/settings", { headers: { authorization: bearerOf(administrator) } });
  expect(reply.status).toBe(200);
  return reply.json();
}

function networkTeamMoved(settings: AccessSettings) {
  return settings["identity.hubGroupScopes"].map((entry) => entry.groupId === NETWORK_SCOPE_GROUP ? { ...entry, scope: "retail-facing" as const } : entry);
}

describe("T-IMP-01 a team moved to the other scope", () => {
  it("returns four totals only, counted by the service persona, matching the pure preview over the same counts", async () => {
    const { settings } = await seededSettings();
    const reply = await preview({ key: "identity.hubGroupScopes", value: networkTeamMoved(settings) });
    expect(reply.status).toBe(200);
    expect(reply.headers["cache-control"]).toBe("no-store");
    const body = reply.json();
    expect(validateSchema(CONTRACT, "ImpactCounts", body)).toEqual([]);
    expect(Object.keys(body).sort()).toEqual(["recordsBecomingHidden", "recordsBecomingVisible", "usersGainingAccess", "usersLosingAccess"]);
    // Moving the network scope group hides every network record from the network team and loses its members access.
    expect(body.recordsBecomingHidden).toBeGreaterThan(0);
    expect(body.usersLosingAccess).toBeGreaterThan(0);
    // No id, group or name of any kind is in the reply.
    expect(reply.text).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/);

    const users = key.seededHubUsers.map((user) => ({ groupIds: user.groupIds }));
    const expectedUsers = previewSettingsImpact(settings, { ...settings, "identity.hubGroupScopes": networkTeamMoved(settings) }, users, []);
    expect(body.usersGainingAccess).toBe(expectedUsers.usersGainingAccess);
    expect(body.usersLosingAccess).toBe(expectedUsers.usersLosingAccess);
  }, 60_000);

  it("refuses a non-administrator with 403 and a key or body outside the contract with 400", async () => {
    const { settings } = await seededSettings();
    const engineer = key.seededHubUsers.find((user) => user.personaKey === "network-planning-engineer")!;
    expect((await preview({ key: "identity.hubGroupScopes", value: networkTeamMoved(settings) }, engineer)).status).toBe(403);
    expect((await preview({ key: "access.sensitivityLevels", value: ["general"] })).status).toBe(400);
    expect((await preview({ key: "identity.hubGroupScopes", value: [], extra: 1 })).status).toBe(400);
  }, 60_000);
});

describe("T-IMP-01 outside simulated mode there is no user list", () => {
  it("returns null for both user totals and still counts the records", async () => {
    const production = await startAccessBackend({ impactUsers: null });
    try {
      const view = await production.backend.request("/api/v1/access/settings", { headers: { authorization: bearerOf(administrator) } });
      const { settings } = view.json() as { settings: AccessSettings };
      const reply = await production.backend.request("/api/v1/access/settings/impact", {
        method: "POST", headers: { authorization: bearerOf(administrator), "content-type": "application/json" },
        body: JSON.stringify({ key: "identity.hubGroupScopes", value: networkTeamMoved(settings) }),
      });
      expect(reply.status).toBe(200);
      const body = reply.json();
      expect(validateSchema(CONTRACT, "ImpactCounts", body)).toEqual([]);
      expect(body).toMatchObject({ usersGainingAccess: null, usersLosingAccess: null });
      expect(body.recordsBecomingHidden).toBeGreaterThan(0);
    } finally {
      await production.close();
    }
  }, 60_000);
});

describe("T-IMP-02 a count that fails gives no totals", () => {
  it("answers 503 unavailable with no totals when the store is slow past the budget, then throttled past it", async () => {
    const { settings, versions } = await seededSettings();
    for (const fault of ["slow", "throttled"] as const) {
      // The fault starts at the first count, after the settings were read, so it is the count that fails.
      world.faultCountsWith(fault);
      const reply = await preview({ key: "identity.hubGroupScopes", value: networkTeamMoved(settings) });
      world.records.setFault("none");
      expect(reply.status, fault).toBe(503);
      expect(reply.json().type).toBe("urn:srih:problem:unavailable");
      expect(reply.text).not.toContain("records");
      // One count was asked and failed; the route stopped there and asked for no other.
      expect(world.countCalls(), fault).toBe(1);
    }
    expect((await seededSettings()).versions).toEqual(versions);
  }, 180_000);
});
