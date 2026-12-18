// T041 (T-ACT-03, T-ACT-04, T-ACT-05, T-ACT-06 business part; FR-005, FR-006, FS-ACC-10, NFR-RF-03, NFR-SEC-A03):
// the privileged and special roles through AccessControlledRecords, as the seeded users who hold them.
// - The approver who drafted a position version may not approve it (receipt `action`); the other approver may.
// - The hub administrator gets the missing-record reply for every read of a business record (read, list, search,
//   open by id, export), and may create, change and retire a reference value; no other role may, yet all read it.
// - Each UST support administrator, and the compliance reviewer, is refused every business read and action, and
//   each refusal is logged with the service identity.
// Synthetic data only; the store is the in-memory stand-in of tests/support/access-world.ts.
import { describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { seededUsers } from "../../data/synthetic/seeded-users";
import type { TableName } from "../../packages/canonical-model/types";
import { accessCallerFor, AccessWorld } from "../support/access-world";

const usersWith = (role: string): SeededHubUserEntry[] => seededUsers().filter((user) => user.roles.includes(role)) as unknown as SeededHubUserEntry[];
const onlyRole = (role: string) => usersWith(role).filter((user) => user.roles.length === 1);

const BUSINESS_RECORD = { scope: "network", sensitivity: "general", responsiblePerson: "0e5a1000-0000-5000-8000-0000000000aa", status: "confirmed" };
const RESTRICTED_RECORD = { ...BUSINESS_RECORD, sensitivity: "restricted" };
const REFERENCE_VALUE = { scope: "hub-wide", sensitivity: "general", name: "Synthetic topic" };
const REFERENCE_TABLES: TableName[] = ["role", "topic", "category", "setting"];

/** The refusals the log holds, each written by the service identity and naming the caller from the token. */
function refusalsOf(world: AccessWorld, user: SeededHubUserEntry) {
  const refused = world.log.entries.filter((entry) => entry.outcome === "refused");
  for (const entry of refused) {
    expect(entry.writer).toBe("service");
    expect(entry.actingUser).toBe(user.hubUserId);
  }
  return refused;
}

/** Every business read and action a user can ask for, each on its own record. */
async function everyBusinessRequest(world: AccessWorld, user: SeededHubUserEntry) {
  const records = world.recordsFor(accessCallerFor(user));
  const id = world.store.put("interaction", BUSINESS_RECORD);
  const restrictedId = world.store.put("interaction", RESTRICTED_RECORD);
  return {
    read: await records.read("interaction", id),
    readRestricted: await records.read("interaction", restrictedId),
    list: await records.list("interaction", {}),
    search: await records.search("Synthetic"),
    exportRows: await records.exportRows("interaction", {}),
    create: await records.create("interaction", BUSINESS_RECORD),
    update: await records.update("interaction", id, "1", { subject: "Synthetic change" }),
    archive: await records.archive("interaction", id, "1"),
  };
}

describe("T-ACT-03 own-draft approval (FR-005)", () => {
  it("refuses the drafting approver with receipt action and allows the other approver", async () => {
    const [drafter, other] = usersWith("approver");
    expect(other).toBeDefined();
    const world = new AccessWorld();
    // F-022 CR-F022-01 H: a version's facts come from its parent position, which names the approver. The version's audience holds
    // both approvers so the audience step passes and the test is about the own-draft rule alone.
    const versionUnder = (approver: SeededHubUserEntry): string => {
      const position = world.store.put("position", { scope: "network", sensitivity: "general", status: "approved", approver: approver.hubUserId });
      return world.store.put("position-version", {
        scope: "network", sensitivity: "general", status: "in-review", position, submittedBy: drafter.hubUserId,
        authors: [drafter.hubUserId], audience: [drafter.hubUserId, other.hubUserId],
      });
    };

    const own = await world.recordsFor(accessCallerFor(drafter)).approve("position-version", versionUnder(drafter), "1");
    expect(own).toMatchObject({ status: "failure", error: { category: "not_allowed" } });
    expect(refusalsOf(world, drafter).map((entry) => [entry.action, entry.receipt])).toEqual([["approve", "action"]]);

    const theirs = await world.recordsFor(accessCallerFor(other)).approve("position-version", versionUnder(other), "1");
    expect(theirs.status).toBe("success");
    expect(world.store.writeCalls()).toBe(0);
  });
});

describe("T-ACT-04 the hub administrator (FS 2.2, NFR-SEC-A03)", () => {
  const [admin] = onlyRole("hub_administrator");

  it("gets the missing-record reply for every read of a business record, restricted or not, each logged", async () => {
    const world = new AccessWorld();
    const replies = await everyBusinessRequest(world, admin);
    for (const name of ["read", "readRestricted", "list", "search", "exportRows"] as const) {
      expect(replies[name], name).toMatchObject({ status: "failure", error: { category: "not_found" } });
    }
    for (const name of ["create", "update", "archive"] as const) {
      expect(replies[name], name).toMatchObject({ status: "failure" });
    }
    expect(refusalsOf(world, admin)).toHaveLength(8);
    expect(world.store.writeCalls()).toBe(0);
  });

  it("may create, change and retire a reference value", async () => {
    const world = new AccessWorld();
    const records = world.recordsFor(accessCallerFor(admin));
    for (const table of REFERENCE_TABLES) {
      const id = world.store.put(table, REFERENCE_VALUE);
      expect((await records.create(table, REFERENCE_VALUE)).status, `create ${table}`).toBe("success");
      expect((await records.update(table, id, "1", { name: "Synthetic topic renamed" })).status, `update ${table}`).toBe("success");
      expect((await records.archive(table, id, "1")).status, `archive ${table}`).toBe("success");
    }
    expect(world.log.entries.filter((entry) => entry.outcome === "refused")).toEqual([]);
  });
});

describe("T-ACT-05 reference values for every other role (DEC-F005-01)", () => {
  const others = seededUsers().filter((user) => user.roles.length > 0 && !user.roles.includes("hub_administrator")) as unknown as SeededHubUserEntry[];

  it("refuses every other role holder a reference change, and they still read the value", async () => {
    expect(others.length).toBeGreaterThan(10);
    for (const user of others) {
      const world = new AccessWorld();
      const records = world.recordsFor(accessCallerFor(user));
      const id = world.store.put("topic", REFERENCE_VALUE);
      expect((await records.read("topic", id)).status, `${user.personaKey} read`).toBe("success");
      expect((await records.create("topic", REFERENCE_VALUE)).status, `${user.personaKey} create`).toBe("failure");
      expect((await records.update("topic", id, "1", { name: "Synthetic change" })).status, `${user.personaKey} update`).toBe("failure");
      expect((await records.archive("topic", id, "1")).status, `${user.personaKey} archive`).toBe("failure");
      expect(refusalsOf(world, user).map((entry) => entry.receipt)).toEqual(["action", "action", "action"]);
      expect(world.store.writeCalls()).toBe(0);
    }
  });
});

describe("T-ACT-06 the support administrators and the compliance reviewer, business part (FS-ACC-10)", () => {
  const refusedUsers = [...onlyRole("support_admin"), ...onlyRole("compliance_reviewer")];

  it("refuses each of them every business read and action, and logs each refusal", async () => {
    expect(onlyRole("support_admin").length).toBe(2);
    expect(onlyRole("compliance_reviewer").length).toBe(1);
    for (const user of refusedUsers) {
      const world = new AccessWorld();
      const replies = await everyBusinessRequest(world, user);
      for (const [name, reply] of Object.entries(replies)) expect(reply.status, `${user.personaKey} ${name}`).toBe("failure");
      expect(refusalsOf(world, user)).toHaveLength(8);
      expect(world.store.writeCalls()).toBe(0);
    }
  });
});
