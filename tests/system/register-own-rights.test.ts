// F-014 T020 (TS-17; FR-013, Story 3 sc. 5, 8): the "own" rights follow the primary owner, on the started system.
// - After a primary change, the new owner (an Engager, whose edit right is "own") may update the stakeholder and the
//   earlier owner may not.
// - A secondary owner gets no "own" rights: a Relationship Owner who is only a secondary owner is refused an update.
// - A stakeholder the pack plants with no primary owner keeps its stored responsible person when a secondary owner is
//   added and when it is updated, until a primary owner is assigned; then the responsible person is the new primary.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { isArchived, seedTable, sweepProfilePath, userMayOpen, type SeedRow } from "../support/register-doors";
import { factsOfSeed, mayDo, registerWrites, storedPerson } from "../support/register-writes";
import { aRelationshipOwner, ownerDoors, ownersWhoMayOpen, pageOf, usersWithRoles } from "../support/register-owners";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const externalPeople = () => seedTable("contacts").filter((row) => !isArchived(row) && row.row.srih_persontype !== "internal");
const lead = () => usersWithRoles(["se_lead"])[0];

/** Updates a person's position title as a user, after reading its version as that user. */
async function updateAs(user: string, person: SeedRow, title: string) {
  const token = await system.tokenFor(user);
  const page = await pageOf(system, token, person);
  return registerWrites.updatePerson(system, token, person.id, { positionTitle: title }, { version: page.body.version });
}

describe("TS-17 own rights follow the primary owner (FR-013)", () => {
  it("fr_013 after a primary change the new owner may update and the earlier owner may not", async () => {
    const leadToken = await system.tokenFor(lead());
    // A person whose primary owner is an Engager, and another Engager who may open it.
    const engagers = usersWithRoles(["engager"]);
    let found: { person: SeedRow; earlier: string; version: string } | undefined;
    for (const person of externalPeople().filter((row) => userMayOpen(lead(), row))) {
      const page = await pageOf(system, leadToken, person);
      const primary = page.body.owners?.primary?.user.id;
      if (primary && engagers.includes(primary)) { found = { person, earlier: primary, version: page.body.version }; break; }
    }
    expect(found, "the pack plants a person owned by an Engager").toBeDefined();
    const { person, earlier, version } = found!;
    const next = engagers.find((user) => user !== earlier && userMayOpen(user, person))!;
    expect(mayDo(next, "edit", factsOfSeed(person)), "before the change the new owner may not update").toBe(false);

    const changed = await ownerDoors.changePrimaryOwner(system, leadToken, "people", person.id, next, { version });
    expect(changed.status, changed.text).toBe(200);

    const byNew = await updateAs(next, person, "Changed by the new owner");
    expect(byNew.status, byNew.text).toBe(200);
    const byEarlier = await updateAs(earlier, person, "Changed by the earlier owner");
    expect(byEarlier.status, byEarlier.text).toBe(403);
    expect(storedPerson(system, person.id)!.positionTitle).toBe("Changed by the new owner");
  });

  it("fr_013 a Relationship Owner who is only a secondary owner is refused an update", async () => {
    const owner = aRelationshipOwner();
    const leadToken = await system.tokenFor(lead());
    const person = externalPeople().find((row) => userMayOpen(owner, row) && userMayOpen(lead(), row)
      && mayDo(lead(), "edit", factsOfSeed(row)) && !mayDo(owner, "edit", factsOfSeed(row)))!;
    expect(person, "a person the Relationship Owner may open but not update").toBeDefined();
    const added = await ownerDoors.addSecondaryOwner(system, leadToken, "people", person.id, owner);
    expect(added.status, added.text).toBe(200);
    const before = storedPerson(system, person.id)!.positionTitle;
    const reply = await updateAs(owner, person, "Changed by a secondary owner");
    expect(reply.status, reply.text).toBe(403);
    expect(reply.body.type).toBe("urn:srih:problem:not_allowed");
    expect(storedPerson(system, person.id)!.positionTitle).toBe(before);
  });

  it("fr_013 a planted no-owner person keeps its responsible person until a primary owner is assigned", async () => {
    const leadToken = await system.tokenFor(lead());
    let person: SeedRow | undefined;
    for (const row of externalPeople().filter((candidate) => userMayOpen(lead(), candidate) && mayDo(lead(), "edit", factsOfSeed(candidate)))) {
      const page = await pageOf(system, leadToken, row);
      if (page.status === 200 && page.body.owners.primary === null) { person = row; break; }
    }
    expect(person, "the pack plants a person with no primary owner (FR-030 items 6 and 7)").toBeDefined();
    const responsible = storedPerson(system, person!.id)!.responsiblePerson;
    const candidates = ownersWhoMayOpen(person!, [lead(), String(responsible)]);

    const added = await ownerDoors.addSecondaryOwner(system, leadToken, "people", person!.id, candidates[0]);
    expect(added.status, added.text).toBe(200);
    expect(storedPerson(system, person!.id)!.responsiblePerson).toBe(responsible);

    const updated = await updateAs(lead(), person!, "Changed with no primary owner");
    expect(updated.status, updated.text).toBe(200);
    expect(storedPerson(system, person!.id)!.responsiblePerson).toBe(responsible);

    const page = await pageOf(system, leadToken, person!);
    const assigned = await ownerDoors.changePrimaryOwner(system, leadToken, "people", person!.id, candidates[1], { version: page.body.version });
    expect(assigned.status, assigned.text).toBe(200);
    expect(storedPerson(system, person!.id)!.responsiblePerson).toBe(candidates[1]);
  });
});
