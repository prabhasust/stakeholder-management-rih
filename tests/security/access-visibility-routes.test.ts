// T051 (T-VIS-01, T-VIS-02, T-VIS-03; FR-008, FR-009, NFR-RF-01): what each user finds through AccessControlledRecords
// over the records mock, checked against the answer key's recordVisibility.
// - A `network` and a `retail-facing` engager open by id, list, search, ask for changes and export: no record of the
//   other scope, or above their clearance, reaches them; a hidden record's reply equals a nonexistent id's.
// - The two hub-wide canaries (`sensitive`, `restricted`): the hub administrator, the compliance reviewer, a support
//   administrator and a `general`-cleared engager get the missing-record reply; cleared users get the record.
// - A `general` hub-wide reference row reaches every role holder.
// - A record the store returns with no readable scope or level reaches no user and writes one `access.mismatch`.
// Synthetic data only.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { tableOfEntitySet } from "../../connectors/record-store/mapping";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import type { TableName } from "../../packages/canonical-model/types";
import { storeTableOf } from "../../services/bff/src/access/access-controlled-records";
import { startAccessRecords, type AccessRecordsWorld } from "../support/access-backend";
import { accessCallerFor, AccessWorld } from "../support/access-world";

interface SeedRecord { itemId: string; mockSeedForm: Record<string, unknown> }
const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
  seededHubUsers: SeededHubUserEntry[];
  accessExpectations: { recordVisibility: Array<{ hubUserId: string; recordId: string; visible: boolean }> };
};
const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: SeedRecord[] };
const BUSINESS_SETS = new Set(["accounts", "contacts", "srih_interactions", "srih_issues", "srih_commitments", "srih_risks", "srih_positions", "srih_positionversions", "srih_assessments", "srih_links"]);

/** Each business record of the seed: its table and id. */
const businessRecords = seed.records.flatMap((record) => {
  const entitySet = String(record.mockSeedForm["@srih.entitySet"]);
  if (!BUSINESS_SETS.has(entitySet)) return [];
  const table = tableOfEntitySet(entitySet) as TableName;
  return [{ table, id: String(record.mockSeedForm[`${storeTableOf(table)}id`]), itemId: record.itemId }];
});
const visibleTo = (user: SeededHubUserEntry) => new Set(key.accessExpectations.recordVisibility.filter((row) => row.hubUserId === user.hubUserId && row.visible).map((row) => row.recordId));
const onlyRole = (role: string) => key.seededHubUsers.find((user) => user.roles.length === 1 && user.roles[0] === role)!;
const engagerIn = (scope: string) => key.seededHubUsers.find((user) => user.roles.join() === "engager" && user.scopes.join() === scope)!;
const NONEXISTENT_ID = "5eed0003-0000-4000-8000-00000000ffff";

let world: AccessRecordsWorld;
beforeAll(async () => { world = await startAccessRecords(); });
afterAll(async () => { await world.close(); });

/** The reply without the timing, which differs call to call. */
const replyShape = (result: { status: string; error?: unknown }) => ({ status: result.status, error: result.error });

describe("T-VIS-01 and T-VIS-02 a network and a retail-facing engager", () => {
  for (const scope of ["network", "retail-facing"]) {
    it(`${scope}: opens by id exactly the records the answer key says they may see`, async () => {
      const user = engagerIn(scope);
      const visible = visibleTo(user);
      const records = world.recordsFor(user);
      const wrong: string[] = [];
      for (const record of businessRecords) {
        const reply = await records.read(record.table, record.id);
        if ((reply.status === "success") !== visible.has(record.id)) wrong.push(`${record.itemId}: ${reply.status}`);
      }
      expect(wrong).toEqual([]);
    }, 120_000);

    it(`${scope}: list, search, changes and export return no record the user may not see`, async () => {
      const user = engagerIn(scope);
      const visible = visibleTo(user);
      const records = world.recordsFor(user);
      const returned: string[] = [];
      for (const table of new Set(businessRecords.map((record) => record.table))) {
        const listed = await records.list(table, { pageSize: 100 });
        if (listed.status === "success") returned.push(...listed.value.records.map((row) => row.id));
        const changed = await records.changesSince(table);
        if (changed.status === "success") returned.push(...changed.value.changed.map((row) => row.id));
        const exported = await records.exportRows(table, { pageSize: 100 });
        if (exported.status === "success") returned.push(...exported.value.rows.map((row) => row.id));
      }
      const searched = await records.search("Synthetic");
      if (searched.status === "success") returned.push(...searched.value.hits.map((hit) => hit.id));
      const seeded = new Set(businessRecords.map((record) => record.id));
      expect(returned.filter((id) => seeded.has(id) && visible.has(id)).length).toBeGreaterThan(50);
      expect(returned.filter((id) => seeded.has(id) && !visible.has(id))).toEqual([]);
    }, 120_000);

    it(`${scope}: a hidden record's reply equals a nonexistent id's`, async () => {
      const user = engagerIn(scope);
      const hidden = businessRecords.find((record) => record.table === "interaction" && !visibleTo(user).has(record.id))!;
      const records = world.recordsFor(user);
      expect(replyShape(await records.read("interaction", hidden.id))).toEqual(replyShape(await records.read("interaction", NONEXISTENT_ID)));
    });
  }
});

describe("T-VIS-03 the hub-wide sensitive and restricted records", () => {
  // The seed's option values: hub-wide is 100000003, general 100000000 (data/synthetic/hub-records.ts).
  const formOf = (itemId: string) => seed.records.find((item) => item.itemId === itemId)?.mockSeedForm ?? {};
  const canaries = businessRecords.filter((record) => formOf(record.itemId).srih_scope === 100000003 && formOf(record.itemId).srih_sensitivity !== 100000000);

  it("gives the missing-record reply to every role holder not cleared, and the record to every cleared user", async () => {
    expect(canaries.length).toBeGreaterThanOrEqual(2);
    const refusedRoles = ["hub_administrator", "compliance_reviewer", "support_admin"].map(onlyRole);
    for (const record of canaries) {
      for (const user of [...refusedRoles, ...key.seededHubUsers.filter((candidate) => candidate.roles.length > 0)]) {
        const reply = await world.recordsFor(user).read(record.table, record.id);
        const expected = visibleTo(user).has(record.id);
        expect(reply.status === "success", `${user.personaKey} ${record.itemId}`).toBe(expected);
        if (!expected) expect(reply).toMatchObject({ error: { category: "not_found" } });
      }
    }
  }, 120_000);

  it("gives a general hub-wide reference row to every role holder", async () => {
    const reference = seed.records.find((record) => record.mockSeedForm["@srih.entitySet"] === "srih_roles")!;
    for (const user of key.seededHubUsers.filter((candidate) => candidate.roles.length > 0)) {
      const reply = await world.recordsFor(user).read("role", String(reference.mockSeedForm.srih_roleid));
      expect(reply.status, user.personaKey).toBe("success");
    }
  }, 60_000);
});

describe("constitution 1.2.0 P7: a record with no readable scope or level", () => {
  it("reaches no user on read or list, and each drop writes one access.mismatch diagnostic", async () => {
    const accessWorld = new AccessWorld();
    const user = key.seededHubUsers.find((candidate) => candidate.roles.includes("se_lead"))!;
    const id = accessWorld.store.put("interaction", { subject: "Synthetic record without scope" });
    const records = accessWorld.recordsFor(accessCallerFor(user));
    expect(await records.read("interaction", id)).toMatchObject({ status: "failure", error: { category: "not_found" } });
    const listed = await records.list("interaction", {});
    expect(listed.status === "success" ? listed.value.records.map((row) => row.id) : []).toEqual([]);
    expect(accessWorld.diagnostics.map((line) => JSON.parse(line).diagnostic)).toEqual(["access.mismatch", "access.mismatch"]);
  });
});
