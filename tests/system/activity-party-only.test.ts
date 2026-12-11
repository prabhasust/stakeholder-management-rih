// F-035 T052 (TS-08 system part; FR-008, FR-020, SC-004, SC-005): a follow, a mention and a mark are party-only rows. Another user's
// follow is not readable by a non-party through F-013's generic record doors, which refuse the four activity tables whatever the
// caller's role; and the same follow written by its follower is not in the non-party's own Following list.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { followId } from "../../services/bff/src/activity/activity-ids";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend, listDoor, recordDoor } from "../helpers/record-doors";
import { ACTIVITY_BASE } from "../support/activity-doors";
import { seedTable, sweepProfilePath, userMayOpen } from "../support/register-doors";
import { pathOf, usersWithRoles } from "../support/register-owners";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
afterEach(() => { system.records.reset(); });

const ACTIVITY_TABLES = ["activity", "follow", "mention", "noted-mark"] as const;

/** Two users who may both open one external person, so only the row's party rule can keep one from the other's follow. */
function twoUsersOfOnePerson(): { follower: string; other: string; person: string } {
  const users = [...usersWithRoles(["se_lead"]), ...usersWithRoles(["relationship_owner"]), ...usersWithRoles(["data_steward"])];
  for (const row of seedTable("contacts")) {
    if (row.row.srih_persontype === "internal") continue;
    const readers = users.filter((user) => userMayOpen(user, row));
    if (readers.length >= 2) return { follower: readers[0], other: readers[1], person: row.id };
  }
  throw new Error("No external person has two readers.");
}

describe("TS-08 party-only rows", () => {
  it("fr_008 a non-party cannot read another user's follow row by its id through F-013's record door", async () => {
    const { follower, other, person } = twoUsersOfOnePerson();
    const put = await callBackend(system, await system.tokenFor(follower), "PUT", `${ACTIVITY_BASE}/records/people/${person}/follow`, { headers: { "idempotency-key": randomUUID() } });
    expect(put.status, put.text).toBe(200);
    const row = followId({ follower, recordTable: "person", record: person });
    const asOther = await recordDoor(system, await system.tokenFor(other), "follow", row, ["following"]);
    expect(asOther.status).not.toBe(200);
    expect(asOther.text.includes(follower)).toBe(false);
  });

  it("fr_008 F-013's generic list and record doors refuse the four activity tables for a user with a business role", async () => {
    const { other } = twoUsersOfOnePerson();
    const token = await system.tokenFor(other);
    for (const table of ACTIVITY_TABLES) {
      const list = await listDoor(system, token, table, { fields: ["id"] });
      expect(list.status, `${table} list`).not.toBe(200);
      const one = await recordDoor(system, token, table, randomUUID(), []);
      expect(one.status, `${table} record`).not.toBe(200);
    }
  });

  it("fr_008 a follow made by one user is not in another user's Following list", async () => {
    const { follower, other, person } = twoUsersOfOnePerson();
    await callBackend(system, await system.tokenFor(follower), "PUT", `${ACTIVITY_BASE}/records/people/${person}/follow`, { headers: { "idempotency-key": randomUUID() } });
    const list = await callBackend(system, await system.tokenFor(other), "GET", `${ACTIVITY_BASE}/following?pageSize=100`);
    expect(list.status).toBe(200);
    expect(list.body.records.map((one: { record: { id: string } }) => one.record.id)).not.toContain(person);
    expect(pathOf(seedTable("contacts")[0])).toBe("people");
  });
});
