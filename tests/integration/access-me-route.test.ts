// T039 (T-ROLE-01, T-ROLE-03, T-AREA-01, T-LOG-10; FR-001, FR-002, FR-007, FR-015, FR-032, FS-ACC-01, NFR-SEC-A04):
// GET /api/v1/me/access for every seeded user. A user with roles gets the answer key's roles and menu areas, in a
// reply that matches access-bff.openapi.yaml (undeclared properties refused) and holds no mapping row. A user with no
// role (the board report readers and the no_hub_group account) gets 403 not_allowed with no hub data, one `refused`
// entry written by the service identity (receipt `role`, recordCount 0, actingUser their own object id) and one
// access.denied event.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { RECORDS_SERVICE_PERSONA_ID } from "../../mocks/shared/persona";
import { buildAccessEvents } from "../../services/bff/src/access/security-events";
import { validateSchema } from "../support/contract-validator";
import { fakeTokenFor, startAccessBackend, type AccessBackend } from "../support/access-backend";

const CONTRACT = "specs/006-access-model/contracts/access-bff.openapi.yaml";
const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
  seededHubUsers: SeededHubUserEntry[];
  accessExpectations: { menuAreas: Array<{ hubUserId: string; areas: string[] }> };
};
const areasOf = new Map(key.accessExpectations.menuAreas.map((entry) => [entry.hubUserId, entry.areas]));
const withRoles = key.seededHubUsers.filter((user) => user.roles.length > 0);
const withoutRoles = key.seededHubUsers.filter((user) => user.roles.length === 0);

let world: AccessBackend;
beforeAll(async () => { world = await startAccessBackend(); });
afterAll(async () => { await world.close(); });

const myAccess = (user: SeededHubUserEntry) =>
  world.backend.request("/api/v1/me/access", { headers: { authorization: `Bearer ${fakeTokenFor(user)}` } });

describe("T-ROLE-01 and T-AREA-01 the roles and areas of every seeded user with a role", () => {
  it("gives each the answer key's roles and menu areas, in a reply the contract accepts", async () => {
    expect(withRoles.length).toBeGreaterThan(30);
    for (const user of withRoles) {
      const reply = await myAccess(user);
      expect(reply.status, user.personaKey).toBe(200);
      const body = reply.json();
      expect(validateSchema(CONTRACT, "MyAccess", body), user.personaKey).toEqual([]);
      expect([...body.roles].sort(), user.personaKey).toEqual([...user.roles].sort());
      expect([...body.areas].sort(), user.personaKey).toEqual([...(areasOf.get(user.hubUserId) ?? [])].sort());
      expect(reply.headers["cache-control"]).toBe("no-store");
      // No mapping row reaches the browser: no group id the settings hold is in the reply.
      for (const groupId of user.groupIds) expect(reply.text).not.toContain(groupId);
    }
  }, 120_000);

  it("refuses a reply property the contract does not declare", () => {
    expect(validateSchema(CONTRACT, "MyAccess", { roles: ["engager"], areas: ["home"], actions: {}, groupIds: [] })).not.toEqual([]);
  });

});

describe("T-ROLE-03 and T-LOG-10 a user with no role", () => {
  it("gets 403 not_allowed with no hub data, one refused entry by the service identity and one access.denied", async () => {
    expect(withoutRoles.map((user) => user.personaKey).sort()).toEqual(["board-report-reader", "board-report-reader", "connections-manager"]);
    for (const user of withoutRoles) {
      const eventsBefore = world.events.length;
      const reply = await myAccess(user);
      expect(reply.status, user.personaKey).toBe(403);
      expect(reply.json().type).toBe("urn:srih:problem:not_allowed");
      expect(validateSchema(CONTRACT, "Problem", reply.json())).toEqual([]);
      expect(reply.text).not.toContain("roles");

      const sent = world.events.slice(eventsBefore);
      expect(sent, user.personaKey).toHaveLength(1);
      const [facts] = sent;
      expect(facts).toMatchObject({ actingUser: user.hubUserId, outcome: "refused", receipt: "role", recordCount: 0, door: "backend-for-frontend" });
      expect(buildAccessEvents(facts, new Date().toISOString()).map((built) => built.event.type)).toEqual(["access.denied"]);

      const row = world.records.mock.readRow(world.records.run.runId, "srih_accesslogentries", facts.logEntryId);
      expect(row, user.personaKey).toBeDefined();
      expect(row).toMatchObject({ srih_actinguser: user.hubUserId, srih_recordcount: 0, srih_receipt: "role", srih_outcome: "refused" });
      // Written by the service identity, whatever the caller's own rights (AM-13).
      expect(row?._createdby_value).toBe(RECORDS_SERVICE_PERSONA_ID);
    }
  }, 60_000);
});
