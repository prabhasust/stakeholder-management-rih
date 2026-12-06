// F-014 T020 (TS-15, TS-19; FR-012, FR-015, NFR-DAT-01, FS-REG-06, BRU-08): changing a stakeholder's owners through
// the register's owner doors on the started system, simulated mode.
// - Only a user with an "edit by scope" grant (SRIH S&E Lead, SRIH Data Steward) changes a primary owner. The earlier
//   assignment ends at the same instant the new one starts, and every user who may open the stakeholder sees both.
//   SRIH Engager (even owning it) and SRIH Relationship Owner are refused 403, and nothing is written.
// - Any user who may update the stakeholder adds and ends a secondary owner.
// - The primary owner is not ended without naming another (400 naming `owner`).
// - A named owner who may not open the stakeholder is 400 naming `owner` (FR-015).
// - The change is audited: CON-08's history, read as the audit call context, holds who, when and the responsible
//   person earlier and new. No register door returns history.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { isArchived, keyUsers, registerContractErrors, seedTable, sweepProfilePath, userMayOpen, type SeedRow } from "../support/register-doors";
import { seededUsersWhoMaySee } from "../../data/synthetic/seeded-users";
import {
  creationScopeOf, factsOfSeed, mayDo, newPersonBody, oneUserPerRoleSet, organisationUserMayOpen, registerWrites, storedOrganisation, storedPerson, storeWrites,
} from "../support/register-writes";
import {
  aRelationshipOwner, aUserWhoMayNotOpen, auditedHistoryOf, holdsEditByScope, ownerDoors, ownersWhoMayOpen, pageOf, pathOf, tableOf, usersWithRoles,
} from "../support/register-owners";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
// Each test changes owners; each starts from the seed.
beforeEach(() => { system.records.reset(); });

const external = (row: SeedRow) => row.entitySet !== "contacts" || row.row.srih_persontype !== "internal";
const stakeholders = () => [...seedTable("contacts"), ...seedTable("accounts")].filter((row) => !isArchived(row) && external(row));

/** A stakeholder the user may open and update whose page shows a current primary owner, with its page. */
async function ownedStakeholderFor(user: string, token: string): Promise<{ row: SeedRow; page: Record<string, any> }> { // eslint-disable-line @typescript-eslint/no-explicit-any -- a page body
  for (const row of stakeholders().filter((candidate) => userMayOpen(user, candidate) && mayDo(user, "edit", factsOfSeed(candidate)))) {
    const page = await pageOf(system, token, row);
    if (page.status === 200 && page.body.owners?.primary) return { row, page: page.body };
  }
  throw new Error(`No stakeholder with a primary owner that ${user} may update.`);
}

describe("TS-15 changing the primary owner (FR-012)", () => {
  for (const role of ["se_lead", "data_steward"] as const) {
    it(`fr_012 a ${role} changes the primary owner: the earlier one ends as the new one starts, seen by every user who may open it, and audited`, async () => {
      const changer = usersWithRoles([role])[0];
      expect(changer, `the pack seeds a ${role}`).toBeDefined();
      const token = await system.tokenFor(changer);
      const { row, page } = await ownedStakeholderFor(changer, token);
      const earlier = page.owners.primary;
      const stored = row.entitySet === "contacts" ? storedPerson(system, row.id) : storedOrganisation(system, row.id);
      const earlierResponsible = stored!.responsiblePerson;
      const newOwner = ownersWhoMayOpen(row, [earlier.user.id])[0];

      const reply = await ownerDoors.changePrimaryOwner(system, token, pathOf(row), row.id, newOwner, { version: page.version });
      expect(reply.status, reply.text).toBe(200);
      expect(registerContractErrors("OwnersResult", reply.body)).toEqual([]);
      const { primary, ended } = reply.body.owners;
      expect(primary.user.id).toBe(newOwner);
      expect(primary.assignmentType).toBe("primary-owner");
      const endedEarlier = ended.find((owner: { assignmentId: string }) => owner.assignmentId === earlier.assignmentId);
      expect(endedEarlier, "the earlier primary is in owners.ended").toBeDefined();
      expect(endedEarlier.end).toBe(primary.start);

      // Every user who may open the stakeholder sees the same change on its page.
      for (const user of keyUsers().filter((candidate) => userMayOpen(candidate, row))) {
        const seen = await pageOf(system, await system.tokenFor(user), row);
        expect(seen.status, `${user}: ${seen.text}`).toBe(200);
        expect(seen.body.owners.primary.user.id, user).toBe(newOwner);
        expect(seen.body.owners.ended.map((owner: { assignmentId: string }) => owner.assignmentId), user).toContain(earlier.assignmentId);
      }

      // Audited (FR-012): who, when, and the responsible person earlier and new.
      const history = await auditedHistoryOf(system, tableOf(row), row.id);
      const ownerChange = history.find((entry) => entry.action === "change" && entry.changes.some((change) => change.field === "responsiblePerson"));
      expect(ownerChange, "an audited change of the responsible person").toBeDefined();
      expect(ownerChange!.by).toBe(changer);
      expect(Number.isNaN(Date.parse(ownerChange!.at))).toBe(false);
      expect(ownerChange!.changes.find((change) => change.field === "responsiblePerson")).toMatchObject({ earlier: earlierResponsible, new: newOwner });
    });
  }

  it("fr_012 every user without an edit-by-scope grant is refused 403 on a stakeholder they may open, and nothing is written", async () => {
    let refusedSeen = 0;
    for (const user of oneUserPerRoleSet().filter((candidate) => !holdsEditByScope(candidate))) {
      const row = stakeholders().find((candidate) => userMayOpen(user, candidate));
      if (!row) continue; // a role that may open no stakeholder: its doors answer 404 (TS-05)
      const token = await system.tokenFor(user);
      const page = await pageOf(system, token, row);
      expect(page.status, page.text).toBe(200);
      const reply = await ownerDoors.changePrimaryOwner(system, token, pathOf(row), row.id, ownersWhoMayOpen(row, [user])[0], { version: page.body.version });
      expect(reply.status, `${user}: ${reply.text}`).toBe(403);
      expect(reply.body.type).toBe("urn:srih:problem:not_allowed");
      expect(storeWrites(system, [reply.requestId]), user).toEqual([]);
      refusedSeen += 1;
    }
    expect(refusedSeen).toBeGreaterThan(0);
  });

  it("fr_012 an Engager refused even on a stakeholder they own, and a Relationship Owner refused", async () => {
    // The Engager creates a person, so they are its primary owner (FR-014), then tries to hand it on.
    const engager = usersWithRoles(["engager"])[0];
    const { scope } = creationScopeOf(engager);
    const engagerToken = await system.tokenFor(engager);
    const created = await registerWrites.createPerson(system, engagerToken, newPersonBody(organisationUserMayOpen(engager, scope)!.id, scope, "general"));
    expect(created.status, created.text).toBe(201);
    expect(created.body.owners.primary.user.id).toBe(engager);
    // Another Engager cleared for the new record's scope and level, so only the grant can refuse it.
    const other = seededUsersWhoMaySee(scope, "general").find((user) => user.hubUserId !== engager && user.roles.includes("engager"))!.hubUserId;
    const engagerReply = await ownerDoors.changePrimaryOwner(system, engagerToken, "people", created.body.id, other, { version: created.body.version });
    expect(engagerReply.status, engagerReply.text).toBe(403);
    expect(engagerReply.body.type).toBe("urn:srih:problem:not_allowed");
    expect(storeWrites(system, [engagerReply.requestId])).toEqual([]);

    const owner = aRelationshipOwner();
    const row = stakeholders().find((candidate) => userMayOpen(owner, candidate))!;
    const ownerToken = await system.tokenFor(owner);
    const page = await pageOf(system, ownerToken, row);
    const ownerReply = await ownerDoors.changePrimaryOwner(system, ownerToken, pathOf(row), row.id, ownersWhoMayOpen(row, [owner])[0], { version: page.body.version });
    expect(ownerReply.status, ownerReply.text).toBe(403);
    expect(storeWrites(system, [ownerReply.requestId])).toEqual([]);
  });

  it("fr_012 an internal person has no owners to change: 403 on every owner door", async () => {
    const lead = usersWithRoles(["se_lead"])[0];
    const internal = seedTable("contacts").find((row) => row.row.srih_persontype === "internal" && userMayOpen(lead, row));
    expect(internal, "the pack seeds an internal person the lead may open").toBeDefined();
    const token = await system.tokenFor(lead);
    const page = await pageOf(system, token, internal!);
    const candidate = ownersWhoMayOpen(internal!, [lead])[0];
    const primary = await ownerDoors.changePrimaryOwner(system, token, "people", internal!.id, candidate, { version: page.body.version });
    const secondary = await ownerDoors.addSecondaryOwner(system, token, "people", internal!.id, candidate);
    for (const reply of [primary, secondary]) {
      expect(reply.status, reply.text).toBe(403);
      expect(storeWrites(system, [reply.requestId])).toEqual([]);
    }
  });
});

describe("TS-15 secondary owners (FR-012)", () => {
  it("fr_012 each user who may update a stakeholder adds and ends a secondary owner; one who may not is refused", async () => {
    let addedSeen = 0;
    for (const user of oneUserPerRoleSet()) {
      const row = stakeholders().find((candidate) => userMayOpen(user, candidate) && ownersWhoMayOpen(candidate, [user]).length > 1);
      if (!row) continue;
      const mayUpdate = mayDo(user, "edit", factsOfSeed(row));
      const token = await system.tokenFor(user);
      const page = await pageOf(system, token, row);
      const current = [page.body.owners.primary?.user.id, ...page.body.owners.secondary.map((owner: { user: { id: string } }) => owner.user.id)];
      const secondary = ownersWhoMayOpen(row, [user, ...current])[0];
      const added = await ownerDoors.addSecondaryOwner(system, token, pathOf(row), row.id, secondary);
      if (!mayUpdate) {
        expect(added.status, `${user}: ${added.text}`).toBe(403);
        expect(storeWrites(system, [added.requestId]), user).toEqual([]);
        continue;
      }
      expect(added.status, `${user}: ${added.text}`).toBe(200);
      expect(registerContractErrors("OwnersResult", added.body)).toEqual([]);
      const assignment = added.body.owners.secondary.find((owner: { user: { id: string } }) => owner.user.id === secondary);
      expect(assignment, user).toBeDefined();

      const ended = await ownerDoors.endSecondaryOwner(system, token, pathOf(row), row.id, assignment.assignmentId, { version: assignment.version });
      expect(ended.status, `${user}: ${ended.text}`).toBe(200);
      expect(ended.body.owners.secondary.map((owner: { assignmentId: string }) => owner.assignmentId)).not.toContain(assignment.assignmentId);
      expect(ended.body.owners.ended.map((owner: { assignmentId: string }) => owner.assignmentId)).toContain(assignment.assignmentId);
      addedSeen += 1;
      system.records.reset();
    }
    expect(addedSeen).toBeGreaterThan(0);
  });

  it("fr_012 a user who is already a current secondary owner is 400 naming user", async () => {
    const lead = usersWithRoles(["se_lead"])[0];
    const token = await system.tokenFor(lead);
    const { row, page } = await ownedStakeholderFor(lead, token);
    const secondary = ownersWhoMayOpen(row, [lead, page.owners.primary.user.id])[0];
    expect((await ownerDoors.addSecondaryOwner(system, token, pathOf(row), row.id, secondary)).status).toBe(200);
    const again = await ownerDoors.addSecondaryOwner(system, token, pathOf(row), row.id, secondary);
    expect(again.status, again.text).toBe(400);
    expect(again.body.field).toBe("user");
  });

  it("fr_012 the primary owner is not ended without naming another: 400 naming owner, nothing written", async () => {
    const lead = usersWithRoles(["se_lead"])[0];
    const token = await system.tokenFor(lead);
    const { row, page } = await ownedStakeholderFor(lead, token);
    const primary = page.owners.primary;
    const reply = await ownerDoors.endSecondaryOwner(system, token, pathOf(row), row.id, primary.assignmentId, { version: primary.version });
    expect(reply.status, reply.text).toBe(400);
    expect(reply.body.type).toBe("urn:srih:problem:bad_request");
    expect(reply.body.field).toBe("owner");
    expect(storeWrites(system, [reply.requestId])).toEqual([]);
    expect((await pageOf(system, token, row)).body.owners.primary.assignmentId).toBe(primary.assignmentId);
  });
});

describe("TS-19 a named owner must be able to open the stakeholder (FR-015)", () => {
  it("fr_015 naming a user who may not open it is 400 naming owner on the primary and secondary doors, and nothing is written", async () => {
    const lead = usersWithRoles(["se_lead"])[0];
    const token = await system.tokenFor(lead);
    let checked = 0;
    for (const row of stakeholders().filter((candidate) => userMayOpen(lead, candidate) && mayDo(lead, "edit", factsOfSeed(candidate)))) {
      const outsider = aUserWhoMayNotOpen(row);
      if (!outsider) continue;
      const page = await pageOf(system, token, row);
      const primary = await ownerDoors.changePrimaryOwner(system, token, pathOf(row), row.id, outsider, { version: page.body.version });
      const secondary = await ownerDoors.addSecondaryOwner(system, token, pathOf(row), row.id, outsider);
      for (const reply of [primary, secondary]) {
        expect(reply.status, reply.text).toBe(400);
        expect(reply.body.type).toBe("urn:srih:problem:bad_request");
        expect(reply.body.field).toBe("owner");
        expect(storeWrites(system, [reply.requestId])).toEqual([]);
      }
      checked += 1;
      if (checked === 3) break;
    }
    expect(checked).toBeGreaterThan(0);
  });
});
