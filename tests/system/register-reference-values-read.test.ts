// F-014 T015 (FR-026, data-model §1.5): `listReferenceValues` on the started system, for each of the five lists.
// - Without includeRetired, the list gives exactly the active values (the ones offered for a new choice).
// - With includeRetired, retired values come back too, each marked `active: false`.
// Every expected value comes from the records seed. The two category parents ("Organisation type", "Organisation
// status", named in the register plan) and their children belong to the two organisation lists, not to `category`.
// ASSUMPTION: the two parent rows themselves are values of no list.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { usersWithRole } from "../support/admin-doors";
import { PATHS } from "../support/register-pack";
import {
  allReferenceValues, keyUsers, REFERENCE_LISTS, registerContractErrors, registerDoors, seedTable, type ReferenceList, type SeedRow,
} from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface Expected { id: string; name: string; active: boolean }

const plan = () => JSON.parse(readFileSync(PATHS.registerPlan, "utf8")) as { referenceValues: { organisationTypeParent: string; organisationStatusParent: string } };

/** Seed rows once each (the seed may hold a row twice for the fault fixtures). */
const unique = (rows: SeedRow[]) => [...new Map(rows.map((row) => [row.id, row])).values()];
const asExpected = (row: SeedRow): Expected => ({ id: row.id, name: String(row.row.srih_name), active: row.row.srih_active !== false });

/** The seed's values of one list. */
function seedValues(list: ReferenceList): Expected[] {
  const categories = unique(seedTable("srih_categories"));
  const parentId = (name: string) => categories.find((row) => row.row.srih_name === name && row.row._srih_parent_value === undefined)?.id;
  const typeParent = parentId(plan().referenceValues.organisationTypeParent);
  const statusParent = parentId(plan().referenceValues.organisationStatusParent);
  // F-023 CR-F023-05: the risk categories are the risk register's, so `category` leaves them out too.
  const ownLists = [typeParent, statusParent, parentId("Risk category")];
  switch (list) {
    case "stakeholder-group": return unique(seedTable("srih_stakeholdergroups")).map(asExpected);
    case "role": return unique(seedTable("srih_roles")).map(asExpected);
    case "organisation-type": return categories.filter((row) => row.row._srih_parent_value === typeParent).map(asExpected);
    case "organisation-status": return categories.filter((row) => row.row._srih_parent_value === statusParent).map(asExpected);
    case "category": return categories
      .filter((row) => !ownLists.includes(row.id) && !ownLists.includes(row.row._srih_parent_value as string | undefined))
      .map(asExpected);
  }
}

const byId = (values: readonly Expected[]) => [...values].sort((first, second) => first.id.localeCompare(second.id));

describe("FR-026 listReferenceValues", () => {
  it("fr_026 the seed holds a retired value in at least one list", () => {
    expect(REFERENCE_LISTS.some((list) => seedValues(list).some((value) => !value.active))).toBe(true);
  });

  it("fr_026 without includeRetired each list gives exactly its active values", async () => {
    const token = await system.tokenFor(keyUsers()[0]);
    for (const list of REFERENCE_LISTS) {
      const values = await allReferenceValues(system, token, list, false);
      const shown = values.map(({ id, name, active }) => ({ id, name, active }));
      expect(byId(shown), list).toEqual(byId(seedValues(list).filter((value) => value.active)));
      for (const value of values) expect(value.list, list).toBe(list);
    }
  }, 120_000);

  // F-034 CR-13 (D-13 item 5): retired values are the hub administrator's, so these reads are made as the administrator.
  it("fr_026 with includeRetired each list gives every value, retired ones marked active false", async () => {
    const token = await system.tokenFor(usersWithRole("hub_administrator")[0]);
    for (const list of REFERENCE_LISTS) {
      const values = await allReferenceValues(system, token, list, true);
      expect(byId(values.map(({ id, name, active }) => ({ id, name, active }))), list).toEqual(byId(seedValues(list)));
    }
  }, 120_000);

  // F-016 CR-F016-07 (FR-015): the interaction form offers a person only the roles of their side.
  it("fr_015 each role carries the side the seed gives it, and no other list carries a side", async () => {
    const token = await system.tokenFor(usersWithRole("hub_administrator")[0]);
    const seededSides = new Map(seedTable("srih_roles").map((row) => [row.id, row.row.srih_side]));
    const roles = await allReferenceValues(system, token, "role", true);
    expect(roles.map((role) => (role as { side?: string }).side)).toEqual(roles.map((role) => seededSides.get(role.id)));
    expect(roles.some((role) => (role as { side?: string }).side === "client")).toBe(true);
    const groups = await allReferenceValues(system, token, "stakeholder-group", true);
    expect(groups.filter((group) => "side" in group)).toEqual([]);
  }, 60_000);

  it("fr_026 each page is valid against the contract", async () => {
    const token = await system.tokenFor(usersWithRole("hub_administrator")[0]);
    for (const list of REFERENCE_LISTS) {
      const reply = await registerDoors.listReferenceValues(system, token, list, { includeRetired: true });
      expect(reply.status, list).toBe(200);
      expect(registerContractErrors("ReferenceValuePage", reply.body), list).toEqual([]);
    }
  });

  it("fr_026 an unknown list is 400", async () => {
    const reply = await registerDoors.listReferenceValues(system, await system.tokenFor(keyUsers()[0]), "not-a-list");
    expect(reply.status).toBe(400);
  });
});
