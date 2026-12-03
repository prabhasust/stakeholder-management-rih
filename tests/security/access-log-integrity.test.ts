// T081 (T-LOG-05, T-LOG-06, T-LOG-11, SC-007; FR-017, NFR-DAT-02, NFR-SEC-L04, AM-13, DEC-F006-20): the access log
// cannot be changed or deleted by anyone, and the backend service identity can do nothing but its two operations.
//
// Who is tried: for every hub role, the seeded user with the lowest id who holds it (the compliance reviewer and the
// hub administrator included), and the service identity. Through the store, each is refused update and delete of a
// written entry and the entry is unchanged. Through the backend-for-frontend, the contract declares no change or
// delete of an entry, so the route does not exist (404) and the entry is unchanged.
//
// Why the records mock is called directly here: the store's refusal is the control (RS-15, RS-17), and the backend
// cannot send a change it has no route for. The mock is a copy of the store's rules, so this is early warning; the
// real privileges are proved in sandbox (T107 hand-off). Synthetic data only.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { ROLE_IDS, type RoleId } from "../../packages/access-model";
import { fakeTokenFor, startAccessBackend, type AccessBackend } from "../support/access-backend";
import { API, type MockReply } from "../support/records-mock-client";

const LOG = `${API}/srih_accesslogentries`;
const BFF_LOG_ENTRIES = "/api/v1/access-log/entries";

// Every business and configuration table the records contract declares (F-005), so "every other table" is a list
// a reader can check against the contract rather than a loop over whatever the mock happens to hold.
const OTHER_TABLES = [
  "srih_aifieldmodes", "srih_aisuggestions", "srih_assessments", "srih_briefingpacks", "srih_briefingsources",
  "srih_captureitems", "srih_categories", "srih_commitments", "srih_documents", "srih_interactions", "srih_issues",
  "srih_knowledgesessions", "srih_links", "srih_migrationbatches", "srih_migrationrows", "srih_positions",
  "srih_positionversions", "srih_relationshipassignments", "srih_risks", "srih_roles", "srih_settings",
  "srih_stakeholdergroups", "srih_topics",
] as const;

const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
  seededHubUsers: SeededHubUserEntry[];
};

/** The seeded user with the lowest id who holds `role`: one person per role is enough, since the store refuses all. */
function holderOf(role: RoleId): SeededHubUserEntry {
  const holder = key.seededHubUsers
    .filter((user) => user.roles.includes(role))
    .sort((first, second) => first.hubUserId.localeCompare(second.hubUserId))[0];
  if (!holder) throw new Error(`no seeded user holds ${role}`);
  return holder;
}

const holders = ROLE_IDS.map((role) => ({ role, user: holderOf(role) }));

function entryBody(id: string = randomUUID()): Record<string, unknown> {
  return {
    srih_accesslogentryid: id, srih_requestid: "r-integrity", srih_actinguser: holders[0].user.hubUserId,
    srih_action: "read", srih_outcome: "refused", srih_receipt: "scope", srih_recordtable: "srih_interaction",
  };
}

let world: AccessBackend;
beforeAll(async () => { world = await startAccessBackend(); });
afterAll(async () => { await world.close(); });
beforeEach(() => { world.records.mock.resetRun(world.records.run.runId); });

function asService(method: string, path: string, body?: unknown): Promise<MockReply> {
  return world.records.call(undefined, method, path, { credential: world.records.run.serviceToken, body });
}

function asUser(user: SeededHubUserEntry, method: string, path: string, body?: unknown): Promise<MockReply> {
  return world.records.call(user.hubUserId, method, path, { body });
}

function storedEntry(id: string) {
  return world.records.mock.readRow(world.records.run.runId, "srih_accesslogentries", id);
}

/** Writes one entry as the service identity, the only writer, and returns its id. */
async function writtenEntry(): Promise<string> {
  const id = randomUUID();
  expect((await asService("POST", LOG, entryBody(id))).status).toBe(204);
  return id;
}

describe("T-LOG-06 SC-007: no role and not the service identity changes or deletes an entry (NFR-DAT-02)", () => {
  it("has a seeded holder for every one of the hub's roles", () => {
    expect(holders.map((holder) => holder.role)).toEqual([...ROLE_IDS]);
    for (const { role, user } of holders) expect(world.records.run.tokens[user.hubUserId], role).toBeTruthy();
  });

  it.each(ROLE_IDS)("nfr_dat_02 through the store, %s is refused update and delete (403) and the entry is unchanged", async (role) => {
    const user = holderOf(role);
    const id = await writtenEntry();
    const before = storedEntry(id);
    const update = await asUser(user, "PATCH", `${LOG}(${id})`, { srih_outcome: "allowed" });
    const remove = await asUser(user, "DELETE", `${LOG}(${id})`);
    expect([update.status, remove.status]).toEqual([403, 403]);
    expect(storedEntry(id)).toEqual(before);
  });

  it("nfr_dat_02 through the store, the service identity is refused update and delete (403) and the entry is unchanged", async () => {
    const id = await writtenEntry();
    const before = storedEntry(id);
    const update = await asService("PATCH", `${LOG}(${id})`, { srih_outcome: "allowed" });
    const remove = await asService("DELETE", `${LOG}(${id})`);
    expect([update.status, remove.status]).toEqual([403, 403]);
    expect(storedEntry(id)).toEqual(before);
  });

  it.each(ROLE_IDS)("fr_017 through the backend, %s finds no way to change or delete an entry and it is unchanged", async (role) => {
    const user = holderOf(role);
    const id = await writtenEntry();
    const before = storedEntry(id);
    const headers = { authorization: `Bearer ${fakeTokenFor(user)}`, "content-type": "application/json" };
    // The BFF contract declares no change or delete of an entry, so neither exists: the reply is 404, not a write.
    for (const method of ["PATCH", "PUT", "DELETE"]) {
      const reply = await world.backend.request(`${BFF_LOG_ENTRIES}/${id}`, { method, headers, body: JSON.stringify({ outcome: "allowed" }) });
      expect(reply.status, `${role} ${method}`).toBe(404);
    }
    expect(storedEntry(id)).toEqual(before);
  });
});

describe("T-LOG-05 NFR-SEC-L04: the store, not the writer, sets an entry's time and writer", () => {
  it.each(["createdon", "createdby"])("nfr_sec_l04 a create that sends %s is 400 and nothing is kept", async (column) => {
    const reply = await asService("POST", LOG, { ...entryBody(), [column]: "2026-12-03T00:00:00Z" });
    expect(reply.status).toBe(400);
    expect(world.records.mock.rowCount(world.records.run.runId, "srih_accesslogentries")).toBe(0);
  });

  it("nfr_sec_l04 a create without them is kept with createdon and createdby set by the store", async () => {
    const id = await writtenEntry();
    const stored = storedEntry(id);
    expect(typeof stored?.createdon).toBe("string");
    expect(typeof stored?._createdby_value).toBe("string");
  });
});

describe("T-LOG-11 AM-13, DEC-F006-20: the service identity does its two operations and nothing else", () => {
  it("am_13 creating a log entry and counting records by scope and level succeed", async () => {
    expect((await asService("POST", LOG, entryBody())).status).toBe(204);
    const filter = encodeURIComponent("srih_scope eq 'network' and srih_sensitivity eq 'general'");
    const count = await asService("GET", `${API}/srih_interactions/$count?$filter=${filter}`);
    expect(count.status).toBe(200);
    expect(Number(count.body)).toBeGreaterThanOrEqual(0);
  });

  it("am_13 reading the log is refused (403)", async () => {
    await writtenEntry();
    const reply = await asService("GET", LOG);
    expect(reply.status).toBe(403);
    expect(JSON.stringify(reply.body)).not.toContain("r-integrity");
  });

  it.each(OTHER_TABLES)("dec_f006_20 on %s: list, read, update, delete and link are each 403", async (table) => {
    const id = randomUUID();
    const attempts = [
      await asService("GET", `${API}/${table}`),
      await asService("GET", `${API}/${table}(${id})`),
      await asService("PATCH", `${API}/${table}(${id})`, { srih_name: "changed" }),
      await asService("DELETE", `${API}/${table}(${id})`),
      await asService("POST", `${API}/${table}(${id})/srih_links/$ref`, { "@odata.id": `${API}/srih_links(${randomUUID()})` }),
    ];
    expect(attempts.map((reply) => reply.status)).toEqual([403, 403, 403, 403, 403]);
  });

  // Kept apart from the table cases: the bound action is RS-14 (T074), so until the mock serves it this one case fails
  // with 404, and a reader sees exactly which part waits.
  it("dec_f006_20 the bound scope action is 403 for the service identity on every table", async () => {
    const statuses: Record<string, number> = {};
    for (const table of OTHER_TABLES) {
      const reply = await asService("POST", `${API}/${table}(${randomUUID()})/Microsoft.Dynamics.CRM.srih_ChangeScopeAndSensitivity`, { scope: "network", sensitivity: "general" });
      statuses[table] = reply.status;
    }
    expect(statuses).toEqual(Object.fromEntries(OTHER_TABLES.map((table) => [table, 403])));
  });

  it("dec_f006_20 the service identity's refusals changed nothing: no table but the log gained or lost a row", async () => {
    const runId = world.records.run.runId;
    const before = OTHER_TABLES.map((table) => world.records.mock.rowCount(runId, table));
    for (const table of OTHER_TABLES) {
      await asService("PATCH", `${API}/${table}(${randomUUID()})`, { srih_name: "changed" });
    }
    expect(OTHER_TABLES.map((table) => world.records.mock.rowCount(runId, table))).toEqual(before);
  });
});

describe("T-LOG-11 a user token of any role is refused the service identity's two operations", () => {
  it.each(ROLE_IDS)("fr_017 %s: createAccessLogEntry and the count query are each 403 and no entry is written", async (role) => {
    const user = holderOf(role);
    const filter = encodeURIComponent("srih_scope eq 'network' and srih_sensitivity eq 'general'");
    const create = await asUser(user, "POST", LOG, entryBody());
    const count = await asUser(user, "GET", `${API}/srih_interactions/$count?$filter=${filter}`);
    expect([create.status, count.status]).toEqual([403, 403]);
    expect(world.records.mock.rowCount(world.records.run.runId, "srih_accesslogentries")).toBe(0);
  });
});
