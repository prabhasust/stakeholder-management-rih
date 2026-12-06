// F-014 T020 (TS-44 door part; FR-012, FR-021, FR-025, DEC-F014-13, T-21, T-23): the audited values of a change are
// never shown to a business user. After a primary-owner change, a rename and a confirmation, every key user who may
// open the record reads its change history through F-006's `readChangeHistory` and gets action, user and time only,
// with no `changes`. No register door's reply carries a history entry's values (`changes`, `earlier`).
// The rename and the confirmation are made through CON-08 as the user here: their own doors are T026's and T033's,
// and the history entry the store keeps is the same. The primary-owner change goes through its door (T021).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { isArchived, keyUsers, registerDoors, seedTable, sweepProfilePath, userMayOpen, type SeedRow } from "../support/register-doors";
import { factsOfSeed, mayDo } from "../support/register-writes";
import { auditedHistoryOf, changeAsUser, historyAsUser, ownerDoors, ownersWhoMayOpen, pageOf, pathOf, tableOf, usersWithRoles } from "../support/register-owners";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Every key in a JSON value, at any depth. */
function keysOf(value: unknown, into: Set<string> = new Set()): Set<string> {
  if (Array.isArray(value)) for (const item of value) keysOf(item, into);
  else if (value !== null && typeof value === "object") {
    for (const [key, inner] of Object.entries(value)) { into.add(key); keysOf(inner, into); }
  }
  return into;
}

describe("TS-44 the audited values are not shown (door part)", () => {
  it("t_23 after an owner change, a rename and a confirmation, business users get history without changes, and no register door shows them", async () => {
    const lead = usersWithRoles(["se_lead"])[0];
    const steward = usersWithRoles(["data_steward"])[0];
    const leadToken = await system.tokenFor(lead);

    // 1. A primary-owner change through its door, on an organisation the lead may update.
    const organisation = seedTable("accounts").find((row) => !isArchived(row) && userMayOpen(lead, row) && mayDo(lead, "edit", factsOfSeed(row)))!;
    const page = await pageOf(system, leadToken, organisation);
    const newOwner = ownersWhoMayOpen(organisation, [lead, page.body.owners.primary?.user.id ?? ""])[0];
    const changed = await ownerDoors.changePrimaryOwner(system, leadToken, pathOf(organisation), organisation.id, newOwner, { version: page.body.version });
    expect(changed.status, changed.text).toBe(200);

    // 2. A rename of the same organisation (FR-021).
    const earlierName = String(organisation.row.name);
    await changeAsUser(system, lead, "organisation", organisation.id, { name: `${earlierName} renamed`, earlierName, nameChangedOn: "2026-12-06" });

    // 3. A confirmation of an unverified stakeholder by the Data Steward (FR-025).
    const unverified = [...seedTable("contacts"), ...seedTable("accounts")].find((row) => !isArchived(row) && row.row.srih_verified === false
      && userMayOpen(steward, row) && mayDo(steward, "edit", factsOfSeed(row)));
    expect(unverified, "the pack plants an unverified stakeholder the Data Steward may update").toBeDefined();
    await changeAsUser(system, steward, tableOf(unverified!), unverified!.id, { verified: true });

    const changedRecords: SeedRow[] = [organisation, unverified!];
    // The values are kept (the audit call context reads them), so their absence below is not because nothing was stored.
    expect((await auditedHistoryOf(system, "organisation", organisation.id)).some((entry) => entry.changes.length > 0)).toBe(true);

    let readers = 0;
    for (const record of changedRecords) {
      for (const user of keyUsers().filter((candidate) => userMayOpen(candidate, record))) {
        const history = await historyAsUser(system, user, tableOf(record), record.id);
        expect(history.length, `${user} ${record.id}`).toBeGreaterThan(0);
        for (const entry of history) expect(Object.keys(entry).sort(), `${user} ${record.id}`).toEqual(["action", "at", "by"]);

        // No register door the user reaches for this record carries a history entry's values.
        const token = await system.tokenFor(user);
        const replies = [
          await pageOf(system, token, record),
          await registerDoors.listStakeholders(system, token, { includeArchived: true }),
          await registerDoors.searchStakeholders(system, token, { keyword: tableOf(record) === "organisation" ? `${earlierName} renamed` : String(record.row.lastname) }),
        ];
        for (const reply of replies) {
          const keys = keysOf(reply.body);
          expect(keys.has("changes"), `${user} ${reply.text.slice(0, 120)}`).toBe(false);
          expect(keys.has("earlier"), `${user} ${reply.text.slice(0, 120)}`).toBe(false);
        }
        readers += 1;
      }
    }
    expect(readers).toBeGreaterThan(0);
  }, 300_000);
});
