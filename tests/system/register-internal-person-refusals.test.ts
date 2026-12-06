// F-014 T018 (TS-14 system part; FR-011, FR-023, CR-F014-04, threat T-07): the directory owns internal people, so no
// user changes one, whatever their roles.
// - Every role: createPerson with `personType: internal` is 403 not_allowed (not 400), and nothing is created.
// - Every role: changing a directory field of an internal person is 403 not_allowed, and the person is unchanged.
// The internal person is written as T031's directory sync will write it: through CON-08 under the directory sync's own
// call context, here directly, since the sync itself comes with T031 (tests/support/register-writes.ts).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { registerDoors, seedTable, sweepProfilePath } from "../support/register-doors";
import {
  creationScopeOf, newPersonBody, oneUserPerRoleSet, organisationUserMayOpen, registerWrites, storedPerson, storeWrites,
  writeInternalPerson,
} from "../support/register-writes";

let system: StartedSystem;
let internalPersonId: string;
beforeAll(async () => {
  system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  // One hub user's internal person, with synthetic directory fields.
  internalPersonId = await writeInternalPerson(system, {
    hubUser: seededUsers()[0].hubUserId, givenName: "Directory", familyName: "Person", positionTitle: "Synthetic title", workEmail: "directory.person@client-sim.example",
  });
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("TS-14 no user writes an internal person", () => {
  it("fr_011 every role: createPerson with personType internal is 403 not_allowed and nothing is created", async () => {
    for (const user of oneUserPerRoleSet()) {
      const { scope, sensitivity } = creationScopeOf(user);
      const organisation = organisationUserMayOpen(user, scope) ?? seedTable("accounts")[0];
      const token = await system.tokenFor(user);
      const reply = await registerWrites.createPerson(system, token, newPersonBody(organisation.id, scope, sensitivity, { personType: "internal" }));
      expect(reply.status, `${user}: ${reply.text}`).toBe(403);
      expect(reply.body.type).toBe("urn:srih:problem:not_allowed");
      expect(storeWrites(system, [reply.requestId]), user).toEqual([]);
    }
  });

  it("fr_011 every role: changing a directory field of an internal person is 403 not_allowed and nothing changes", async () => {
    const before = storedPerson(system, internalPersonId)!;
    let triedByAReader = 0;
    for (const user of oneUserPerRoleSet()) {
      const token = await system.tokenFor(user);
      const page = await registerDoors.getPersonRecord(system, token, internalPersonId);
      // Every internal person is hub-wide and general; a user with no business view role reads none (G2 decision 1).
      const version = page.status === 200 ? String(page.body.version) : "1";
      if (page.status === 200) triedByAReader += 1;
      for (const change of [{ positionTitle: "Changed by a user" }, { workEmail: `changed.${randomUUID().slice(0, 6)}@client-sim.example` }, { familyName: "Changed" }]) {
        const reply = await registerWrites.updatePerson(system, token, internalPersonId, change, { version });
        // A reader is refused 403. One who may not read the person gets the refusal the page gave: 404 for a person
        // out of their sight, 403 for a user with no hub role at all (AM-01, refused before any record is looked at).
        expect(reply.status, `${user} ${Object.keys(change)[0]}: ${reply.text}`).toBe(page.status === 200 ? 403 : page.status);
        expect([403, 404]).toContain(reply.status);
        expect(storeWrites(system, [reply.requestId])).toEqual([]);
      }
    }
    expect(triedByAReader).toBeGreaterThan(0);
    expect(storedPerson(system, internalPersonId)).toEqual(before);
  });
});
