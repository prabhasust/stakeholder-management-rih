// T055 (T-KEY-02; Story 2 scenarios 2, 4, 9 and 10; FR-008, FR-009, FR-022, NFR-SEC-A10): the CON-08 access plants and
// the special users, through AccessControlledRecords over the records mock.
// - Each CON-08 plant: its `visibleTo` user reads, lists, searches and opens it; its `hiddenFrom` user gets no field.
// - The three Retail-side probe users are refused every Network record on every route of scenario 1; each refused
//   read by id writes a `refused` access log entry naming the record (a list, search, change feed or export leaves
//   the record out, which is the refusal on those routes).
// - A both-scope user (S&E lead, executive) gets records of both scopes; a `network-and-retail-facing` record reaches
//   only the user holding both scopes; a `hub-wide` general reference row reaches every role holder.
// - Each (scope, level) has exactly one owning-team group, and record owner = owning team (FR-009, data-model
//   section 10): the owner the records mock exposes equals that group. `findOwnerMismatches` flags a record owned by
//   another team, and lists `hub-wide` and `network-and-retail-facing` records as not covered (an open item).
// Synthetic data only.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { tableOfEntitySet } from "../../connectors/record-store/mapping";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import type { TableName } from "../../packages/canonical-model/types";
import { findOwnerMismatches } from "../../scripts/access/check-platform-match";
import { storeTableOf } from "../../services/bff/src/access/access-controlled-records";
import { startAccessRecords, type AccessRecordsWorld } from "../support/access-backend";
import { API } from "../support/records-mock-client";

interface SeedRecord { itemId: string; scope: string; sensitivity: string; mockSeedForm: Record<string, unknown> }
interface Plant { plantId: string; visibleTo: string; hiddenFrom: string }
const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
  seededHubUsers: SeededHubUserEntry[];
  accessExpectations: { accessPlants: Plant[]; recordVisibility: Array<{ hubUserId: string; recordId: string; visible: boolean }> };
};
const seedFile = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: SeedRecord[] };
// The fault fixtures are not records: the store keeps them aside for the fault modes.
const seed = { records: seedFile.records.filter((record) => !record.itemId.startsWith("FAULT-")) };
const settingOf = <T>(settingKey: string): T =>
  JSON.parse(String(seed.records.find((record) => record.mockSeedForm.srih_key === settingKey)?.mockSeedForm.srih_value)) as T;
const OWNING_TEAMS = settingOf<Array<{ groupId: string; scope: string; level: string }>>("identity.hubGroupClearances");
const LEVELS = ["general", "sensitive", "restricted"];
const PARTY_ONLY_SETS = ["srih_follows", "srih_mentions", "srih_notedmarks"];
const BUSINESS_SETS = ["accounts", "contacts", "srih_interactions", "srih_issues", "srih_commitments", "srih_risks", "srih_positions", "srih_positionversions", "srih_assessments", "srih_links"];

const userOf = (hubUserId: string) => key.seededHubUsers.find((user) => user.hubUserId === hubUserId)!;
const entitySetOf = (record: SeedRecord) => String(record.mockSeedForm["@srih.entitySet"]);
const tableOf = (record: SeedRecord) => tableOfEntitySet(entitySetOf(record)) as TableName;
const idOf = (record: SeedRecord) => String(record.mockSeedForm[`${storeTableOf(tableOf(record))}id`]);
const isVisible = (hubUserId: string, recordId: string) =>
  key.accessExpectations.recordVisibility.some((row) => row.hubUserId === hubUserId && row.recordId === recordId && row.visible);
const businessRecordsIn = (scope: string) => seed.records.filter((record) => record.scope === scope && BUSINESS_SETS.includes(entitySetOf(record)));

let world: AccessRecordsWorld;
beforeAll(async () => { world = await startAccessRecords(); });
afterAll(async () => { await world.close(); });

/** Every record id a user is given by list, change feed and export of one table, and by a search for the text. */
async function idsReturnedTo(user: SeededHubUserEntry, table: TableName, searchText: string): Promise<string[]> {
  const records = world.recordsFor(user);
  const ids: string[] = [];
  const listed = await records.list(table, { pageSize: 100 });
  if (listed.status === "success") ids.push(...listed.value.records.map((row) => row.id));
  const changed = await records.changesSince(table);
  if (changed.status === "success") ids.push(...changed.value.changed.map((row) => row.id));
  const exported = await records.exportRows(table, { pageSize: 100 });
  if (exported.status === "success") ids.push(...exported.value.rows.map((row) => row.id));
  const searched = await records.search(searchText);
  if (searched.status === "success") ids.push(...searched.value.hits.map((hit) => hit.id));
  return ids;
}

/** The access log entries the run holds that refuse this user a read of this record. */
function refusedReadEntries(hubUserId: string, recordId: string): Array<Record<string, unknown>> {
  return world.records.mock.readRows(world.records.run.runId, "srih_accesslogentries").filter((entry) =>
    entry.srih_actinguser === hubUserId && entry.srih_action === "read" && entry.srih_outcome === "refused" && String(entry.srih_recordids).includes(recordId));
}

describe("T-KEY-02 each CON-08 access plant (FR-022)", () => {
  const plants = key.accessExpectations.accessPlants;

  it("names four plants, each a records-seed record", () => {
    expect(plants).toHaveLength(4);
    for (const plant of plants) expect(seed.records.some((record) => record.itemId === `PLANT-${plant.plantId}`), plant.plantId).toBe(true);
  });

  it.each(plants.map((plant) => [plant.plantId, plant] as const))("%s: its visibleTo user reads, lists, searches and opens it", async (plantId, plant) => {
    const record = seed.records.find((candidate) => candidate.itemId === `PLANT-${plantId}`)!;
    const user = userOf(plant.visibleTo);
    expect((await world.recordsFor(user).read(tableOf(record), idOf(record))).status).toBe("success");
    expect(await idsReturnedTo(user, tableOf(record), plantId)).toContain(idOf(record));
  });

  it.each(plants.map((plant) => [plant.plantId, plant] as const))("%s: its hiddenFrom user gets no field of it on any route", async (plantId, plant) => {
    const record = seed.records.find((candidate) => candidate.itemId === `PLANT-${plantId}`)!;
    const user = userOf(plant.hiddenFrom);
    const records = world.recordsFor(user);
    const read = await records.read(tableOf(record), idOf(record));
    expect(read.status).toBe("failure");
    const everything = JSON.stringify([read, await idsReturnedTo(user, tableOf(record), plantId)]);
    expect(everything).not.toContain(idOf(record));
    expect(everything).not.toContain(`Access test record ${plantId}`);
  });
});

describe("Story 2 scenario 9: the three Retail-side probe users (IT-35)", () => {
  const probeUsers = key.seededHubUsers.filter((user) => user.personaKey === "retail-side-probe-user");
  const networkRecords = businessRecordsIn("network");

  it("are three retail-facing engagers cleared to general", () => {
    expect(probeUsers).toHaveLength(3);
    for (const user of probeUsers) expect([user.roles, user.scopes, user.clearance]).toEqual([["engager"], ["retail-facing"], { "retail-facing": "general" }]);
  });

  it.each(probeUsers.map((user) => [user.hubUserId, user] as const))("%s is refused every Network record by id, and each refusal is logged", async (_id, user) => {
    const records = world.recordsFor(user);
    const unlogged: string[] = [];
    for (const record of networkRecords) {
      const read = await records.read(tableOf(record), idOf(record));
      if (read.status !== "failure" || refusedReadEntries(user.hubUserId, idOf(record)).length !== 1) unlogged.push(`${record.itemId} ${read.status}`);
    }
    expect(unlogged).toEqual([]);
  }, 120_000);

  it.each(probeUsers.map((user) => [user.hubUserId, user] as const))("%s gets no Network record by list, search, change feed or export", async (_id, user) => {
    const networkIds = new Set(networkRecords.map(idOf));
    const returned: string[] = [];
    for (const table of new Set(networkRecords.map(tableOf))) returned.push(...await idsReturnedTo(user, table, "Synthetic"));
    expect(returned.filter((id) => networkIds.has(id))).toEqual([]);
  }, 120_000);
});

describe("Story 2 scenarios 2 and 10: both-scope users, the composite scope and hub-wide reference rows", () => {
  const holdsBoth = (user: SeededHubUserEntry) => user.scopes.includes("network") && user.scopes.includes("retail-facing");

  it.each(["se_lead", "executive"])("a %s holding both scopes lists records of both scopes", async (role) => {
    const user = key.seededHubUsers.find((candidate) => candidate.roles.includes(role) && holdsBoth(candidate))!;
    const returned = new Set(await idsReturnedTo(user, "interaction", "Synthetic"));
    expect(businessRecordsIn("network").some((record) => returned.has(idOf(record)))).toBe(true);
    expect(businessRecordsIn("retail-facing").some((record) => returned.has(idOf(record)))).toBe(true);
  });

  it("gives a network-and-retail-facing record only to the user holding both scopes, all three cleared to its level", async () => {
    const composite = businessRecordsIn("network-and-retail-facing")[0];
    const cleared = (user: SeededHubUserEntry, scope: "network" | "retail-facing") =>
      LEVELS.indexOf(user.clearance[scope] ?? "") >= LEVELS.indexOf(composite.sensitivity);
    const engagers = key.seededHubUsers.filter((user) => user.roles.includes("engager"));
    const networkOnly = engagers.find((user) => user.scopes.join() === "network" && cleared(user, "network"))!;
    const retailOnly = engagers.find((user) => user.scopes.join() === "retail-facing" && cleared(user, "retail-facing"))!;
    const both = key.seededHubUsers.find((user) => user.roles.includes("se_lead") && holdsBoth(user) && cleared(user, "network") && cleared(user, "retail-facing"))!;
    const readBy = async (user: SeededHubUserEntry) => (await world.recordsFor(user).read(tableOf(composite), idOf(composite))).status;
    expect([await readBy(networkOnly), await readBy(retailOnly), await readBy(both)]).toEqual(["failure", "failure", "success"]);
  });

  it("gives a hub-wide general reference row to every seeded user who holds a role", async () => {
    const reference = seed.records.find((record) => record.scope === "hub-wide" && record.sensitivity === "general" && entitySetOf(record) === "srih_roles")!;
    const refused: string[] = [];
    for (const user of key.seededHubUsers.filter((candidate) => candidate.roles.length > 0)) {
      if ((await world.recordsFor(user).read(tableOf(reference), idOf(reference))).status !== "success") refused.push(user.hubUserId);
    }
    expect(refused).toEqual([]);
  }, 60_000);
});

describe("Story 2 scenario 4 and FR-009: owning teams and record owner = owning team", () => {
  it("names exactly one owning-team group for each (scope, level) pair", () => {
    const pairs = OWNING_TEAMS.map((team) => `${team.scope}/${team.level}`).sort();
    expect(pairs).toEqual(["network/general", "network/restricted", "network/sensitive", "retail-facing/general", "retail-facing/restricted", "retail-facing/sensitive"]);
  });

  it("puts in each level's team only users cleared to that level for that scope", () => {
    const wrong = key.seededHubUsers.flatMap((user) => OWNING_TEAMS
      .filter((team) => user.groupIds.includes(team.groupId))
      .filter((team) => LEVELS.indexOf(user.clearance[team.scope as "network"] ?? "") < LEVELS.indexOf(team.level))
      .map((team) => `${user.hubUserId} in ${team.scope}/${team.level}`));
    expect(wrong).toEqual([]);
  });

  it("exposes as each network and retail-facing record's owner the group named for its (scope, level), read by a cleared user", async () => {
    const wrong: string[] = [];
    for (const record of seed.records.filter((candidate) => candidate.scope === "network" || candidate.scope === "retail-facing")) {
      // F-035's follow, mention and noted-mark rows are party-only (RS-30): the store shows one only to the users it names, so a
      // reader chosen by scope and level is rightly answered "not found". They belong to their parties, not to an owning team.
      if (PARTY_ONLY_SETS.includes(entitySetOf(record))) continue;
      const reader = key.seededHubUsers.find((user) => isVisible(user.hubUserId, idOf(record)));
      if (!reader) continue;
      const entitySet = entitySetOf(record);
      const reply = await world.records.call(reader.hubUserId, "GET", `${API}/${entitySet}(${idOf(record)})?$select=_ownerid_value`);
      const expected = OWNING_TEAMS.find((team) => team.scope === record.scope && team.level === record.sensitivity)?.groupId;
      if (reply.body?._ownerid_value !== expected) wrong.push(`${record.itemId}: ${String(reply.body?._ownerid_value)}`);
    }
    expect(wrong).toEqual([]);
  }, 120_000);

  it("flags a record owned by another (scope, level)'s team, naming the record and both teams", () => {
    const networkGeneral = OWNING_TEAMS.find((team) => team.scope === "network" && team.level === "general")!;
    const retailRestricted = OWNING_TEAMS.find((team) => team.scope === "retail-facing" && team.level === "restricted")!;
    const fixture = { recordId: "5eed0003-0000-4000-8000-00000000f055", scope: "network", sensitivity: "general", ownerId: retailRestricted.groupId };
    const result = findOwnerMismatches([fixture], OWNING_TEAMS);
    expect(result.mismatches).toEqual([{ recordId: fixture.recordId, ownerId: retailRestricted.groupId, owningTeamId: networkGeneral.groupId }]);
  });

  it("lists hub-wide and network-and-retail-facing records as not covered: this feature has no owner rule for them", () => {
    const hubWide = { recordId: "5eed0003-0000-4000-8000-00000000f056", scope: "hub-wide", sensitivity: "general", ownerId: "00000000-0000-4000-9000-000000000030" };
    const composite = { recordId: "5eed0003-0000-4000-8000-00000000f057", scope: "network-and-retail-facing", sensitivity: "general", ownerId: "00000000-0000-4000-9000-000000000020" };
    const result = findOwnerMismatches([hubWide, composite], OWNING_TEAMS);
    expect(result.mismatches).toEqual([]);
    expect(result.notCovered).toEqual([hubWide.recordId, composite.recordId]);
  });
});
