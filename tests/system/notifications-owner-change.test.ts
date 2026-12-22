// F-032 T093 (FR-005, FR-046, FS-NOT-07, FS-REG-06, BRU-08; T-OWN-01): a primary owner change gives the old and the new primary owner one
// notification entry each, in the same change set as the change; a secondary owner change gives none; the reply carries `notNotifiedCount`.
// Run through the started system as the register owner tests are (tests/system/register-owners.test.ts). Who may be told is read from the
// pack's seeded access (`userMayOpen`), never from the hub's code. What is checked is the entry (the row the store holds); the Teams message
// "Relationship owner changed" is the `notification-send` job's work on a pending row and is not claimed here.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { isArchived, seedTable, sweepProfilePath, userMayOpen, type SeedRow } from "../support/register-doors";
import { factsOfSeed, mayDo } from "../support/register-writes";
import { ownerDoors, ownersWhoMayOpen, pageOf, pathOf, usersWithRoles } from "../support/register-owners";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

type Row = Record<string, unknown>;
const notificationsOf = (stakeholderId: string): Row[] => system.records.readRows("srih_notifications").filter((row) => row.srih_record === stakeholderId);
const stakeholders = () => [...seedTable("contacts"), ...seedTable("accounts")].filter((row) => !isArchived(row) && (row.entitySet !== "contacts" || row.row.srih_persontype !== "internal"));

/** A stakeholder the user may open and update whose page shows a current primary owner. */
async function ownedStakeholderFor(user: string, token: string): Promise<{ row: SeedRow; page: Record<string, any> }> { // eslint-disable-line @typescript-eslint/no-explicit-any -- a page body
  for (const row of stakeholders().filter((candidate) => userMayOpen(user, candidate) && mayDo(user, "edit", factsOfSeed(candidate)))) {
    const page = await pageOf(system, token, row);
    if (page.status === 200 && page.body.owners?.primary) return { row, page: page.body };
  }
  throw new Error(`No stakeholder with a primary owner that ${user} may update.`);
}

describe("T093 a primary owner change tells the old and the new primary owner (T-OWN-01; FR-005, FR-046)", () => {
  it("fr_005 the old and the new owner each get one owner-changed entry that holds ids only, and the reply counts who was left out", async () => {
    const changer = usersWithRoles(["se_lead"])[0];
    expect(changer, "the pack seeds an S&E lead").toBeDefined();
    const token = await system.tokenFor(changer);
    const { row, page } = await ownedStakeholderFor(changer, token);
    const earlier = page.owners.primary.user.id as string;
    const newOwner = ownersWhoMayOpen(row, [earlier])[0];
    const named = [...new Set([earlier, newOwner])];
    const mayBeTold = named.filter((user) => userMayOpen(user, row));

    const reply = await ownerDoors.changePrimaryOwner(system, token, pathOf(row), row.id, newOwner, { version: page.version });
    expect(reply.status, reply.text).toBe(200);
    const rows = notificationsOf(row.id);
    expect(rows.map((entry) => String(entry.srih_recipient)).sort()).toEqual([...mayBeTold].sort());
    expect(reply.body.notNotifiedCount).toBe(named.length - mayBeTold.length);
    for (const entry of rows) {
      expect(entry).toMatchObject({ srih_kind: "owner-changed", srih_teamsstate: "pending" });
      expect(String(entry.srih_eventkey)).toMatch(new RegExp(`^owner-change:${row.id}:`));
    }
    expect(new Set(rows.map((entry) => entry.srih_eventkey)).size, "one event, one key").toBe(1);
    // Nothing of the stakeholder's name or the owners' names is in a row.
    expect(Object.keys(rows[0]).filter((column) => /name|title|note/.test(column))).toEqual([]);
  });

  it("fr_005 a change that is refused tells nobody", async () => {
    const engager = usersWithRoles(["engager"])[0];
    const token = await system.tokenFor(engager);
    const row = stakeholders().find((candidate) => userMayOpen(engager, candidate))!;
    const page = await pageOf(system, token, row);
    const refused = await ownerDoors.changePrimaryOwner(system, token, pathOf(row), row.id, ownersWhoMayOpen(row, [engager])[0], { version: page.body.version });
    expect(refused.status).toBe(403);
    expect(notificationsOf(row.id)).toHaveLength(0);
  });
});

describe("T093 a secondary owner change tells nobody (T-OWN-01; FR-005)", () => {
  it("fr_005 adding a secondary owner raises no entry", async () => {
    const changer = usersWithRoles(["se_lead"])[0];
    const token = await system.tokenFor(changer);
    const { row, page } = await ownedStakeholderFor(changer, token);
    const added = await ownerDoors.addSecondaryOwner(system, token, pathOf(row), row.id, ownersWhoMayOpen(row, [page.owners.primary.user.id])[0]);
    expect(added.status, added.text).toBe(200);
    expect(notificationsOf(row.id)).toHaveLength(0);
    expect(added.body.notNotifiedCount).toBeUndefined();
  });
});
