// F-014 T020 (TS-18; FR-014, FR-012 "assign", Story 3 sc. 6, 7, DEC-F014-12, T-22): the primary owner at create, on
// the started system.
// - Every role that may create, sending no `primaryOwner` or naming itself, becomes the new record's primary owner.
// - Naming anyone else needs an "edit by scope" grant: an Engager or Relationship Owner naming another is 403
//   `not_allowed`, and nothing is created. The Relationship Owner's refusal is the same body as its refusal on
//   `changePrimaryOwner`.
// - An S&E Lead or Data Steward naming another who may open the new record gets 201 with that user as primary owner;
//   naming one who may not open it is 400 naming `owner`.
// - A stakeholder with no primary owner shows none; an internal person has no owners section.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { isClearedForRecord, seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { isArchived, registerDoors, seedTable, sweepProfilePath, userMayOpen } from "../support/register-doors";
import {
  creationScopeOf, mayDo, newOrganisationBody, newPersonBody, oneUserPerRoleSet, organisationUserMayOpen, proposedFacts, registerWrites,
  storedPerson, storeWrites,
} from "../support/register-writes";
import { aRelationshipOwner, holdsEditByScope, ownerDoors, ownersWhoMayOpen, pageOf, usersWithRoles, withoutRequestId } from "../support/register-owners";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

// The named-owner candidates are Engagers, so the role step always allows them and only scope and clearance decide.
/** Engagers who may open a new record of this scope at General. */
const mayOpenNew = (scope: string, except: string) =>
  seededUsers().filter((user) => user.hubUserId !== except && user.roles.includes("engager") && isClearedForRecord(user, scope, "general")).map((user) => user.hubUserId);
/** Engagers who may not open a new record of this scope (FR-015's refusal). */
const mayNotOpenNew = (scope: string) =>
  seededUsers().filter((user) => user.roles.includes("engager") && !isClearedForRecord(user, scope, "general")).map((user) => user.hubUserId);

/** Creates a person as a user in their own scope, with a body change. */
async function createAs(user: string, extra: Record<string, unknown> = {}) {
  const { scope, sensitivity } = creationScopeOf(user);
  const organisation = organisationUserMayOpen(user, scope)!;
  const token = await system.tokenFor(user);
  return { token, scope, reply: await registerWrites.createPerson(system, token, newPersonBody(organisation.id, scope, sensitivity, extra)) };
}

describe("TS-18 the primary owner at create (FR-014, DEC-F014-12)", () => {
  it("fr_014 every role that may create, naming no one or itself, is the new person's and organisation's primary owner", async () => {
    let creatorsSeen = 0;
    for (const user of oneUserPerRoleSet()) {
      const { scope, sensitivity } = creationScopeOf(user);
      const organisation = organisationUserMayOpen(user, scope);
      if (!organisation || !mayDo(user, "create", proposedFacts("person", scope, sensitivity, user))) continue;
      const token = await system.tokenFor(user);
      for (const extra of [{}, { primaryOwner: user }]) {
        const person = await registerWrites.createPerson(system, token, newPersonBody(organisation.id, scope, sensitivity, extra));
        expect(person.status, `${user}: ${person.text}`).toBe(201);
        expect(person.body.owners.primary.user.id, user).toBe(user);
        const unit = await registerWrites.createOrganisation(system, token, newOrganisationBody(organisation, scope, sensitivity, extra));
        expect(unit.status, `${user}: ${unit.text}`).toBe(201);
        expect(unit.body.owners.primary.user.id, user).toBe(user);
      }
      creatorsSeen += 1;
    }
    expect(creatorsSeen).toBeGreaterThan(0);
  });

  it("fr_014 an Engager naming another is 403 not_allowed and nothing is created", async () => {
    const engager = usersWithRoles(["engager"])[0];
    const { scope } = creationScopeOf(engager);
    const { reply } = await createAs(engager, { primaryOwner: mayOpenNew(scope, engager)[0] });
    expect(reply.status, reply.text).toBe(403);
    expect(reply.body.type).toBe("urn:srih:problem:not_allowed");
    expect(storeWrites(system, [reply.requestId])).toEqual([]);
  });

  it("fr_014 a Relationship Owner naming another is 403, the same body as its changePrimaryOwner refusal, and nothing is created", async () => {
    const owner = aRelationshipOwner();
    expect(holdsEditByScope(owner)).toBe(false);
    const { scope } = creationScopeOf(owner);
    const { token, reply } = await createAs(owner, { primaryOwner: mayOpenNew(scope, owner)[0] });
    expect(reply.status, reply.text).toBe(403);
    expect(storeWrites(system, [reply.requestId])).toEqual([]);

    const row = seedTable("contacts").find((candidate) => !isArchived(candidate) && candidate.row.srih_persontype !== "internal" && userMayOpen(owner, candidate))!;
    const page = await pageOf(system, token, row);
    const change = await ownerDoors.changePrimaryOwner(system, token, "people", row.id, ownersWhoMayOpen(row, [owner])[0], { version: page.body.version });
    expect(change.status, change.text).toBe(403);
    expect(withoutRequestId(reply)).toEqual(withoutRequestId(change));
  });

  for (const role of ["se_lead", "data_steward"] as const) {
    it(`fr_012 a ${role} naming another who may open it gets 201 with that user as primary; one who may not is 400 naming owner`, async () => {
      const user = usersWithRoles([role])[0];
      const { scope } = creationScopeOf(user);
      const named = mayOpenNew(scope, user)[0];
      const { token, reply } = await createAs(user, { primaryOwner: named });
      expect(reply.status, reply.text).toBe(201);
      expect(reply.body.owners.primary.user.id).toBe(named);
      expect(storedPerson(system, reply.body.id)!.responsiblePerson).toBe(named);
      expect((await registerDoors.getPersonRecord(system, token, reply.body.id)).body.owners.primary.user.id).toBe(named);

      const outsider = mayNotOpenNew(scope)[0];
      expect(outsider, `the pack has a user who may not open a ${scope} record`).toBeDefined();
      const refused = await createAs(user, { primaryOwner: outsider });
      expect(refused.reply.status, refused.reply.text).toBe(400);
      expect(refused.reply.body.type).toBe("urn:srih:problem:bad_request");
      expect(refused.reply.body.field).toBe("owner");
      expect(storeWrites(system, [refused.reply.requestId])).toEqual([]);
    });
  }

  it("fr_014 a planted stakeholder with no primary owner shows none on its page and card", async () => {
    const lead = usersWithRoles(["se_lead"])[0];
    const token = await system.tokenFor(lead);
    let seen = false;
    for (const row of seedTable("contacts").filter((candidate) => !isArchived(candidate) && candidate.row.srih_persontype !== "internal" && userMayOpen(lead, candidate))) {
      const page = await pageOf(system, token, row);
      if (page.status !== 200 || page.body.owners.primary !== null) continue;
      const search = await registerDoors.searchStakeholders(system, token, { keyword: String(row.row.lastname) });
      const card = (search.body.cards as Array<{ id: string; primaryOwner: unknown }>).find((candidate) => candidate.id === row.id);
      expect(card?.primaryOwner ?? null).toBeNull();
      seen = true;
      break;
    }
    expect(seen, "the pack plants a person with no primary owner").toBe(true);
  });

  it("fr_014 an internal person has no owners section and shows its responsible person", async () => {
    const lead = usersWithRoles(["se_lead"])[0];
    const internal = seedTable("contacts").find((row) => row.row.srih_persontype === "internal" && userMayOpen(lead, row));
    expect(internal, "the pack seeds an internal person").toBeDefined();
    const page = await registerDoors.getPersonRecord(system, await system.tokenFor(lead), internal!.id);
    expect(page.status, page.text).toBe(200);
    expect(page.body).not.toHaveProperty("owners");
    expect(page.body).toHaveProperty("responsiblePerson");
  });
});
