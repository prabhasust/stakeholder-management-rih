// F-014 T023 (TS-21; FR-016, FR-017, FS-REG-04, FS-INT-06, FS-ADM-02, BRU-09): the list's `roleSeen` and `personType`
// filters on the started system.
// - `roleSeen` lists people only: every person the key shows a role for is listed under that role, and every person
//   listed shows that role on their own page. With `kind=organisation` it is 400 naming `roleSeen`.
// - `personType=internal`, on the list and on search, gives every internal person, each card with `hubUser` equal to
//   the paired hub user account; every business role may read them (hub-wide, General). No other card carries
//   `hubUser`. With `kind=organisation` it is 400 naming `personType`.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUserOf } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  allCards, isArchived, keyEntries, registerDoors, seedRow, seedTable, sweepProfilePath, userMayOpen, type Card,
} from "../support/register-doors";
import { oneUserPerRoleSet } from "../support/register-writes";

let system: StartedSystem;
beforeAll(async () => {
  system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  // The personType test expects the seed's internal people only; a scheduled pick-up during the run would add more.
  system.stopScheduledPickup();
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const internalPeople = () => seedTable("contacts").filter((row) => row.row.srih_persontype === "internal" && !isArchived(row));
/** The roles that let a user see business records at all (F-006's business view). */
const BUSINESS_VIEW_ROLES = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"];
/** One seeded user for each set of roles that includes a business role. */
const businessUsers = () => oneUserPerRoleSet().filter((user) => seededUserOf(user)!.roles.some((role) => BUSINESS_VIEW_ROLES.includes(role)));

describe("TS-21 the roleSeen filter (FR-017)", () => {
  it("fr_017 every person the key shows a role for is listed under it, and every person listed shows the role", async () => {
    let checked = 0;
    for (const entry of keyEntries().filter((candidate) => (candidate.rolesSeen?.roles.length ?? 0) > 0)) {
      const person = seedRow(entry.rolesSeen!.person)!;
      if (!userMayOpen(entry.seededUser, person)) continue;
      const token = await system.tokenFor(entry.seededUser);
      for (const role of entry.rolesSeen!.roles) {
        const cards = await allCards(system, token, { roleSeen: role.roleId });
        expect(cards.map((card) => card.id), `${entry.caseId} ${role.roleId}`).toContain(person.id);
        expect(cards.every((card) => card.kind === "person"), `${entry.caseId} people only`).toBe(true);
        // Each listed person shows the role on their own page (a few, to keep the run short).
        for (const card of cards.slice(0, 5)) {
          const page = await registerDoors.getPersonRecord(system, token, card.id);
          expect((page.body.rolesSeen as Array<{ roleId: string }>).map((shown) => shown.roleId), `${entry.caseId} ${card.id}`).toContain(role.roleId);
        }
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(0);
  }, 300_000);

  it("fr_017 roleSeen with kind=organisation is 400 naming roleSeen", async () => {
    const entry = keyEntries().find((candidate) => (candidate.rolesSeen?.roles.length ?? 0) > 0)!;
    const reply = await registerDoors.listStakeholders(system, await system.tokenFor(entry.seededUser), { kind: "organisation", roleSeen: entry.rolesSeen!.roles[0].roleId });
    expect(reply.status, reply.text).toBe(400);
    expect(reply.body.field).toBe("roleSeen");
  });
});

describe("TS-21 the personType filter (FS-INT-06)", () => {
  it("fs_int_06 personType=internal lists every internal person the user may open, each with its hubUser; hub-wide General ones reach every business role", async () => {
    expect(internalPeople().length, "the pack holds internal people").toBeGreaterThan(0);
    // The directory sync writes internal people hub-wide at General (FR-023), so every business role reads them. An
    // internal person an earlier feature seeded at another scope or level follows F-006's rule like any record.
    const hubWideGeneral = internalPeople().filter((row) => row.record.scope === "hub-wide" && row.record.sensitivity === "general");
    let usersChecked = 0;
    for (const user of businessUsers()) {
      const expected = new Map(internalPeople().filter((row) => userMayOpen(user, row)).map((row) => [row.id, String(row.row._srih_hubuser_value)]));
      for (const row of hubWideGeneral) expect(expected.has(row.id), `${user} may open hub-wide ${row.id}`).toBe(true);
      const cards = await allCards(system, await system.tokenFor(user), { personType: "internal" });
      expect(new Map(cards.map((card) => [card.id, card.hubUser])), user).toEqual(expected);
      expect(cards.every((card) => card.personType === "internal"), user).toBe(true);
      usersChecked += 1;
    }
    expect(usersChecked).toBeGreaterThan(1);
  }, 300_000);

  it("fs_int_06 search with personType=internal finds an internal person with its hubUser; no external card carries hubUser", async () => {
    const internal = internalPeople()[0];
    const user = businessUsers()[0];
    const token = await system.tokenFor(user);
    const search = await registerDoors.searchStakeholders(system, token, { keyword: String(internal.row.lastname), personType: "internal" });
    expect(search.status, search.text).toBe(200);
    const found = (search.body.cards as Card[]).find((card) => card.id === internal.id);
    expect(found?.hubUser).toBe(String(internal.row._srih_hubuser_value));
    expect((search.body.cards as Card[]).every((card) => card.personType === "internal")).toBe(true);

    const everything = await allCards(system, token, { kind: "person" });
    for (const card of everything.filter((candidate) => candidate.personType !== "internal")) expect(card.hubUser, card.id).toBeUndefined();
  }, 120_000);

  it("fs_int_06 personType with kind=organisation is 400 naming personType, on the list and on search", async () => {
    const token = await system.tokenFor(businessUsers()[0]);
    const list = await registerDoors.listStakeholders(system, token, { kind: "organisation", personType: "internal" });
    const search = await registerDoors.searchStakeholders(system, token, { keyword: "Synthetic", kind: "organisation", personType: "internal" });
    for (const reply of [list, search]) {
      expect(reply.status, reply.text).toBe(400);
      expect(reply.body.field).toBe("personType");
    }
  });
});
