// F-031 T055 (TS-13, changed for option A of DEC-F031-01; FR-009, FR-029): no mover event is built, so nothing may mark a person Moved by mistake.
// This file proves no wrong mark. It does NOT claim FR-009's mover rule (a mover is shown Moved): that part is carried, not met (OI-F031-DEC01).
//   1. The pack's mover, an acting role, a clearance change and an added group are played: none marks any internal person Moved, and nothing
//      else about the people changes.
//   2. A later pick-up with no directory change changes nothing.
//   3. Every user write to `personStatus`, by every route (create a person, change an external person, change an internal person) and for
//      every role (a data steward included), is 403 and changes nothing: the directory owns the status (`directory_owned`).
//   4. Recertify of an internal person is refused.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { plannedChange, playChange, withoutVersion } from "../support/data-quality-directory";
import { keyCase, keyDirectoryChange, keyUser } from "../support/data-quality-key";
import { recertify } from "../support/data-quality-recertify";
import { externalPersonFor, organisationUserMayOpen, creationScopeOf, newPersonBody, oneUserPerRoleSet, registerWrites, storedPerson, storeWrites } from "../support/register-writes";
import { registerDoors, sweepProfilePath } from "../support/register-doors";
import { seedTable } from "../support/seed-rows";
import { seededUsers } from "../../data/synthetic/seeded-users";

let system: StartedSystem;
beforeAll(async () => {
  system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  system.stopScheduledPickup();
  expect((await system.runInternalPeopleSync()).kind).toBe("succeeded");
}, 180_000);
afterAll(async () => { await system?.stop(); }, 60_000);

type Columns = Record<string, unknown>;
const internalRows = (): Map<string, Columns> => new Map(system.records.readRows("contacts")
  .filter((row) => row.srih_persontype === "internal").map((row) => [String(row.contactid), withoutVersion({ ...row })]));

/** A pick-up, then the sync it starts (the pick-up does not wait for it; a run asked for now waits for the one in flight). */
async function pickupAndSync(): Promise<void> {
  await system.runDirectoryPickup();
  await system.runInternalPeopleSync();
}

// The pack's changes that are not a leaver or a rejoiner: the mover, an acting role (start and end), a clearance gain and loss, and a
// change that adds a group to a user who stays in the groups they had. ASSUMPTION: the pack plans no change called "an added second
// scope"; the added group (CHG-SIM-003) is its nearest.
const CASES: Array<{ label: string; changeId: string }> = [
  { label: "the pack's mover", changeId: keyCase("DQ-DIR-MOVER").recordId },
  { label: "an acting role starts", changeId: "CHG-SIM-008" },
  { label: "an acting role ends", changeId: "CHG-SIM-009" },
  { label: "a clearance is gained", changeId: "CHG-SIM-011" },
  { label: "a clearance is lost", changeId: "CHG-SIM-012" },
  { label: "a group is added", changeId: "CHG-SIM-003" },
];

describe("TS-13 nothing marks a mover Moved, and nothing else about the person changes (FR-009, Q9)", () => {
  it("fr_009 the key expects the mover to show Moved; this build does not mark it (the mover rule is carried, not claimed)", () => {
    expect(keyDirectoryChange("DQ-DIR-MOVER").expectedStatus).toBe("moved");
    expect(keyCase("DQ-DIR-MOVER").recordId).toBe("CHG-SIM-016");
  });

  it.each(CASES)("fr_009 $label: no internal person is marked Moved and each internal person that was there is as it was", async ({ changeId }) => {
    const before = internalRows();
    const change = plannedChange(changeId);
    await playChange(system, change);
    await pickupAndSync();
    const after = internalRows();
    for (const [id, row] of after) {
      expect(row.srih_personstatus, `person ${id}`).not.toBe("moved");
      if (before.has(id)) expect(row, `person ${id} is unchanged`).toEqual(before.get(id));
    }
    // The changed user's own internal person, if there is one, is the one most likely to be touched: it is as it was.
    const owner = [...before.entries()].find(([, row]) => row._srih_hubuser_value === change.directoryObjectId);
    if (owner) expect(after.get(owner[0])).toEqual(owner[1]);
  }, 120_000);

  it("fr_009 a later pick-up with no directory change changes nothing", async () => {
    const before = internalRows();
    await pickupAndSync();
    await pickupAndSync();
    expect(internalRows()).toEqual(before);
  }, 120_000);
});

describe("TS-13 a user writes no personStatus (FR-029, directory_owned)", () => {
  const internalId = () => [...internalRows().keys()][0];

  it("fr_029 the roles tried include a data steward", () => {
    const stewards = seededUsers().filter((user) => user.roles.includes("data_steward"));
    expect(stewards.length).toBeGreaterThan(0);
    expect(oneUserPerRoleSet().some((user) => stewards.some((steward) => steward.hubUserId === user))).toBe(true);
  });

  it("fr_029 every role: creating a person with a personStatus is 403 not_allowed and nothing is created", async () => {
    for (const user of oneUserPerRoleSet()) {
      const { scope, sensitivity } = creationScopeOf(user);
      const organisation = organisationUserMayOpen(user, scope) ?? seedTable("accounts")[0];
      const token = await system.tokenFor(user);
      for (const personStatus of ["left", "active"]) {
        const reply = await registerWrites.createPerson(system, token, newPersonBody(organisation.id, scope, sensitivity, { personStatus }));
        expect(reply.status, `${user} ${personStatus}: ${reply.text}`).toBe(403);
        expect(reply.body.type).toBe("urn:srih:problem:not_allowed");
        expect(storeWrites(system, [reply.requestId]), user).toEqual([]);
      }
    }
  }, 300_000);

  it("fr_029 every role: changing the personStatus of an external person is 403 and nothing changes", async () => {
    let refusedForAReader = 0;
    for (const user of oneUserPerRoleSet()) {
      const person = externalPersonFor(user);
      if (person === undefined) continue;
      const before = storedPerson(system, person.id);
      const token = await system.tokenFor(user);
      const page = await registerDoors.getPersonRecord(system, token, person.id);
      const version = page.status === 200 ? String(page.body.version) : "1";
      for (const personStatus of ["moved", "left", "active"]) {
        const reply = await registerWrites.updatePerson(system, token, person.id, { personStatus }, { version });
        // A user who may open the person is refused 403; one who may not gets the one 404 the page gave.
        expect(reply.status, `${user} ${personStatus}: ${reply.text}`).toBe(page.status === 200 ? 403 : page.status);
        if (reply.status === 403) {
          expect(reply.body.type).toBe("urn:srih:problem:not_allowed");
          refusedForAReader += 1;
        }
        expect(storeWrites(system, [reply.requestId]), `${user} ${personStatus}`).toEqual([]);
      }
      expect(storedPerson(system, person.id), `${user}'s person is unchanged`).toEqual(before);
    }
    expect(refusedForAReader).toBeGreaterThan(0);
  }, 300_000);

  it("fr_029 every role: changing the personStatus of an internal person is 403 and nothing changes", async () => {
    const id = internalId();
    const before = storedPerson(system, id);
    let refusedForAReader = 0;
    for (const user of oneUserPerRoleSet()) {
      const token = await system.tokenFor(user);
      const page = await registerDoors.getPersonRecord(system, token, id);
      const version = page.status === 200 ? String(page.body.version) : "1";
      for (const personStatus of ["moved", "left"]) {
        const reply = await registerWrites.updatePerson(system, token, id, { personStatus }, { version });
        expect(reply.status, `${user} ${personStatus}: ${reply.text}`).toBe(page.status === 200 ? 403 : page.status);
        if (reply.status === 403) refusedForAReader += 1;
        expect(storeWrites(system, [reply.requestId]), `${user} ${personStatus}`).toEqual([]);
      }
    }
    expect(refusedForAReader).toBeGreaterThan(0);
    expect(storedPerson(system, id)).toEqual(before);
  }, 300_000);

  it("fr_029 a refusal is logged, and the data steward's too", async () => {
    const steward = keyUser("networkSteward");
    const person = externalPersonFor(steward)!;
    const token = await system.tokenFor(steward);
    const page = await registerDoors.getPersonRecord(system, token, person.id);
    const reply = await registerWrites.updatePerson(system, token, person.id, { personStatus: "left" }, { version: String(page.body.version) });
    expect(reply.status, reply.text).toBe(403);
    expect(system.records.accessLogRows().filter((row) => row.srih_requestid === reply.requestId).length, "the refusal is in the access log").toBeGreaterThan(0);
  });
});

describe("TS-13 recertify of an internal person is refused (FR-029)", () => {
  it("fr_029 the data steward is refused, and no review date is set", async () => {
    const id = [...internalRows().keys()][0];
    const reply = await recertify(system, await system.tokenFor(keyUser("networkSteward")), "person", id, { version: "1" });
    expect([403, 404], reply.text).toContain(reply.status);
    expect(storedPerson(system, id)?.lastRecertifiedOn ?? null).toBeNull();
  });
});
