// F-014 T025 (TS-23; FR-019, FR-020, NFR-DAT-01): moving an organisation with `updateOrganisation`
// (`parentOrganisation`) on the started system.
// - A moved branch keeps its units and people under it: only its own parent changes (A-08).
// - A move under itself or one of its descendants → 400 naming `parentOrganisation`, and nothing changes.
// - Each seeded user who may open the organisation but whom F-006 refuses `edit` on it → 403 `not_allowed`, the
//   parent unchanged (reread).
// - A branch moved under an organisation of the other scope keeps its own scope and level, and so do its units and
//   people (reread).
import { afterEach, beforeAll, afterAll, describe, expect, it, vi } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { registerDoors, seedTable, userMayOpen, type SeedRow } from "../support/register-doors";
import { childrenInSeed, editorOf, organisationNamed, openersWhoMayNotEdit } from "../support/register-hierarchy";
import { factsOfSeed, mayDo, registerWrites, storedOrganisation, storedPerson } from "../support/register-writes";
import { seededUsers } from "../../data/synthetic/seeded-users";

// F-016: the pack holds many more links, so every list read is slower; the default five seconds is too tight.
vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
// Each test starts from the seed again; the tokens made before stay good.
afterEach(() => { system.records.reset(); });

const accounts = () => seedTable("accounts");
const peopleUnder = (ids: readonly string[]) => seedTable("contacts").filter((row) => ids.includes(String(row.row._parentcustomerid_value)));

/** Every organisation below one in the seed, at any depth. */
function allBelow(id: string): SeedRow[] {
  return accounts().filter((row) => row.row._parentaccountid_value === id).flatMap((child) => [child, ...allBelow(child.id)]);
}

/** Moves an organisation as a user with the version its page gave. */
async function move(user: string, organisation: SeedRow, newParent: string | null) {
  const token = await system.tokenFor(user);
  const page = await registerDoors.getOrganisationRecord(system, token, organisation.id);
  expect(page.status, `${user} opens ${organisation.id}`).toBe(200);
  return registerWrites.updateOrganisation(system, token, organisation.id, { parentOrganisation: newParent }, { version: page.body.version });
}

const parentStored = (id: string) => storedOrganisation(system, id)?.parentOrganisation;

describe("TS-23 a move keeps people and units (FR-019)", () => {
  it("fr_019 a moved branch keeps its units and people under it; only its parent changes", async () => {
    const branch = organisationNamed("Energy Policy Branch");
    const editor = editorOf(branch)!;
    expect(editor, "a seeded user who may edit the branch").toBeDefined();
    const oldParent = String(branch.row._parentaccountid_value);
    // A new parent the editor may open, of the same scope, that is not the branch, below it, or its parent now.
    const below = allBelow(branch.id).map((row) => row.id);
    const newParent = accounts().find((row) => row.id !== branch.id && row.id !== oldParent && !below.includes(row.id)
      && row.record.scope === branch.record.scope && userMayOpen(editor, row) && row.row.statecode !== 1)!;
    expect(newParent, "a new parent in the same scope").toBeDefined();

    const reply = await move(editor, branch, newParent.id);
    expect(reply.status, reply.text).toBe(200);
    expect(parentStored(branch.id)).toBe(newParent.id);
    for (const unit of allBelow(branch.id)) {
      expect(parentStored(unit.id), `unit ${unit.id}`).toBe(unit.row._parentaccountid_value);
    }
    for (const person of peopleUnder([branch.id, ...below])) {
      expect(storedPerson(system, person.id)?.organisation, `person ${person.id}`).toBe(person.row._parentcustomerid_value);
    }
  });

  it("fr_019 a move under itself or a descendant → 400 naming parentOrganisation, nothing changed", async () => {
    const branch = organisationNamed("City and Environment Directorate");
    const editor = editorOf(branch)!;
    const before = parentStored(branch.id);
    for (const target of [branch, ...allBelow(branch.id).filter((row) => userMayOpen(editor, row))]) {
      const reply = await move(editor, branch, target.id);
      expect(reply.status, `${target.id}: ${reply.text}`).toBe(400);
      expect(reply.body.field).toBe("parentOrganisation");
      expect(parentStored(branch.id)).toBe(before);
    }
  });

  it("fs_reg_07 every user who may open it but may not edit it → 403 not_allowed, parent unchanged", async () => {
    const branch = organisationNamed("Energy Policy Branch");
    const target = childrenInSeed(String(branch.row._parentaccountid_value)).find((row) => row.id !== branch.id) ?? organisationNamed("ACT Government");
    const users = openersWhoMayNotEdit(branch);
    expect(users.length, "seeded users who may open the branch but not edit it").toBeGreaterThan(0);
    const before = parentStored(branch.id);
    for (const user of users) {
      const reply = await move(user, branch, target.id);
      expect(reply.status, `${user}: ${reply.text}`).toBe(403);
      expect(reply.body.type).toBe("urn:srih:problem:not_allowed");
      expect(parentStored(branch.id), user).toBe(before);
    }
  });
});

describe("TS-23 a move across scopes keeps each record's own scope (NFR-DAT-01)", () => {
  it("nfr_dat_01 a branch moved under an organisation of the other scope keeps its scope and level, and so do its units and people", async () => {
    // A branch with units, and a user who may edit it and open an organisation of the other scope.
    const candidates = accounts().filter((row) => allBelow(row.id).length > 0 && row.record.scope !== "hub-wide" && row.row.statecode !== 1);
    let chosen: { branch: SeedRow; user: string; target: SeedRow } | undefined;
    for (const branch of candidates) {
      const below = allBelow(branch.id).map((row) => row.id);
      for (const user of seededUsers().map((seeded) => seeded.hubUserId).filter((id) => userMayOpen(id, branch) && mayDo(id, "edit", factsOfSeed(branch)))) {
        const target = accounts().find((row) => row.record.scope !== branch.record.scope && row.record.scope !== "hub-wide"
          && !below.includes(row.id) && row.row.statecode !== 1 && userMayOpen(user, row));
        if (target) { chosen = { branch, user, target }; break; }
      }
      if (chosen) break;
    }
    expect(chosen, "the pack has a branch with units and an editor who may open an organisation of the other scope").toBeDefined();
    const { branch, user, target } = chosen!;
    const below = allBelow(branch.id);
    const people = peopleUnder([branch.id, ...below.map((row) => row.id)]);

    const reply = await move(user, branch, target.id);
    expect(reply.status, reply.text).toBe(200);
    expect(parentStored(branch.id)).toBe(target.id);
    for (const row of [branch, ...below]) {
      const stored = storedOrganisation(system, row.id)!;
      expect([stored.scope, stored.sensitivity], `organisation ${row.id}`).toEqual([row.record.scope, row.record.sensitivity]);
    }
    for (const person of people) {
      const stored = storedPerson(system, person.id)!;
      expect([stored.scope, stored.sensitivity], `person ${person.id}`).toEqual([person.record.scope, person.record.sensitivity]);
    }
  });
});
