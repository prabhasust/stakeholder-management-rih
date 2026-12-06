// F-014 T018 (TS-09, TS-10, TS-11 list part; FR-006, FR-007, FR-014 create part, NFR-PRV-02, NFR-DAT-06, BRU-01):
// creating and changing people and organisations through the register's doors on the started system, simulated mode.
// - Each role creates and changes exactly as F-006's rights say: the expectation is F-006's own `decideAction` on the
//   record's facts (proposed facts on a create), never a list written here.
// - A refused request leaves the store as it was: no store write carries its request id, and the record reads the same.
// - A new record carries the scope and level sent (one the user belongs to and is cleared for), `verified: true` and
//   `source: hub`; created with no `primaryOwner`, its primary owner is the signed-in user from now, with no end.
// - A required field left empty, or a value outside its list, is 400 naming the field.
// - The person contract and form fields hold no role, government or financial identifier, health or personal-contact field.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TABLE_FIELDS } from "../../packages/canonical-model/types";
import { followRef, type Json } from "../helpers/openapi-refs";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { REGISTER_CONTRACT, registerContractErrors, registerDoors, seedTable, sweepProfilePath, userMayOpen } from "../support/register-doors";
import {
  creationScopeOf, externalPersonFor, factsOfSeed, mayDo, newOrganisationBody, newPersonBody, oneUserPerRoleSet,
  organisationHiddenFrom, organisationUserMayOpen, proposedFacts, registerWrites, storedOrganisation, storedPerson, storeWrites,
} from "../support/register-writes";

const mayOpen = (user: string, id: string) => userMayOpen(user, seedTable("contacts").find((row) => row.id === id)!);

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** A seeded user F-006 lets create in their own scope, with an organisation there they may open. */
function aCreator(): { user: string; organisation: string; scope: "network" | "retail-facing" } {
  for (const user of oneUserPerRoleSet()) {
    const { scope, sensitivity } = creationScopeOf(user);
    const organisation = organisationUserMayOpen(user, scope);
    if (organisation && mayDo(user, "create", proposedFacts("person", scope, sensitivity, user))) return { user, organisation: organisation.id, scope };
  }
  throw new Error("No seeded user may create a person.");
}

describe("TS-09 create, per role, as F-006 says", () => {
  it("fr_006 each role's createPerson is allowed or refused as decideAction says; a refusal writes nothing", async () => {
    let allowedSeen = 0;
    let refusedSeen = 0;
    for (const user of oneUserPerRoleSet()) {
      const { scope, sensitivity } = creationScopeOf(user);
      const organisation = organisationUserMayOpen(user, scope) ?? seedTable("accounts")[0];
      const expected = mayDo(user, "create", proposedFacts("person", scope, sensitivity, user));
      const token = await system.tokenFor(user);
      const reply = await registerWrites.createPerson(system, token, newPersonBody(organisation.id, scope, sensitivity));
      if (expected) {
        allowedSeen += 1;
        expect(reply.status, `${user}: ${reply.text}`).toBe(201);
        expect(registerContractErrors("PersonRecordView", reply.body), user).toEqual([]);
      } else {
        refusedSeen += 1;
        expect(reply.status, `${user}: ${reply.text}`).toBe(403);
        expect(reply.body.type).toBe("urn:srih:problem:not_allowed");
        expect(storeWrites(system, [reply.requestId]), user).toEqual([]);
      }
    }
    // The pack's roles include both a role that may create and one that may not (FS 2.2).
    expect(allowedSeen).toBeGreaterThan(0);
    expect(refusedSeen).toBeGreaterThan(0);
  });

  it("fr_006 each role's createOrganisation is allowed or refused as decideAction says; a refusal writes nothing", async () => {
    for (const user of oneUserPerRoleSet()) {
      const { scope, sensitivity } = creationScopeOf(user);
      const template = organisationUserMayOpen(user, scope) ?? seedTable("accounts")[0];
      const expected = mayDo(user, "create", proposedFacts("organisation", scope, sensitivity, user));
      const token = await system.tokenFor(user);
      const reply = await registerWrites.createOrganisation(system, token, newOrganisationBody(template, scope, sensitivity));
      expect(reply.status, `${user}: ${reply.text}`).toBe(expected ? 201 : 403);
      if (expected) expect(registerContractErrors("OrganisationRecordView", reply.body), user).toEqual([]);
      else expect(storeWrites(system, [reply.requestId]), user).toEqual([]);
    }
  });

  it("fr_007 a new person carries the scope and level sent, verified, source hub, and the creator as primary owner from now", async () => {
    const { user, organisation, scope } = aCreator();
    const token = await system.tokenFor(user);
    const before = Date.now();
    const reply = await registerWrites.createPerson(system, token, newPersonBody(organisation, scope, "general"));
    expect(reply.status, reply.text).toBe(201);
    const stored = storedPerson(system, reply.body.id)!;
    expect(stored).toMatchObject({ scope, sensitivity: "general", verified: true, source: "hub", personType: "external", responsiblePerson: user });
    expect(reply.body.unverified).toBe(false);
    // Reread through the person page: the creator is the primary owner, started now, not ended (FR-014).
    const reread = await registerDoors.getPersonRecord(system, token, reply.body.id);
    expect(reread.status).toBe(200);
    const primary = reread.body.owners.primary;
    expect(primary.user.id).toBe(user);
    expect(primary.end ?? null).toBeNull();
    // The store keeps an assignment's start as a date (CON-05 `srih_start`, format date): the day of the create, UTC.
    const dayOf = (time: number) => new Date(time).toISOString().slice(0, 10);
    expect([dayOf(before), dayOf(Date.now())]).toContain(String(primary.start).slice(0, 10));
  });

  it("fr_007 a new organisation carries the scope sent, verified, source hub, and the creator as primary owner", async () => {
    const { user, organisation, scope } = aCreator();
    const token = await system.tokenFor(user);
    const template = seedTable("accounts").find((row) => row.id === organisation)!;
    const reply = await registerWrites.createOrganisation(system, token, newOrganisationBody(template, scope, "general", { parentOrganisation: organisation }));
    expect(reply.status, reply.text).toBe(201);
    expect(storedOrganisation(system, reply.body.id)).toMatchObject({ scope, sensitivity: "general", verified: true, source: "hub", responsiblePerson: user, parentOrganisation: organisation });
    const reread = await registerDoors.getOrganisationRecord(system, token, reply.body.id);
    expect(reread.status).toBe(200);
    expect(reread.body.owners.primary.user.id).toBe(user);
  });

  it("fr_007 a scope the user does not belong to, or a level above their clearance, is refused and nothing is written", async () => {
    const { user, organisation, scope } = aCreator();
    const token = await system.tokenFor(user);
    const otherScope = scope === "network" ? "retail-facing" : "network";
    const cases = [
      ...(!mayDo(user, "create", proposedFacts("person", otherScope, "general", user)) ? [newPersonBody(organisation, otherScope, "general")] : []),
      ...(!mayDo(user, "create", proposedFacts("person", scope, "restricted", user)) ? [newPersonBody(organisation, scope, "restricted")] : []),
    ];
    for (const body of cases) {
      const reply = await registerWrites.createPerson(system, token, body);
      expect(reply.status, reply.text).toBe(403);
      expect(storeWrites(system, [reply.requestId])).toEqual([]);
    }
  });

  it("fs_acc_04 an organisation the user may not open is the same 400 as an unknown id, naming organisation", async () => {
    const { user, scope } = aCreator();
    const hidden = organisationHiddenFrom(user);
    expect(hidden, "the pack hides some organisation from the creator").toBeDefined();
    const token = await system.tokenFor(user);
    const hiddenReply = await registerWrites.createPerson(system, token, newPersonBody(hidden!.id, scope, "general"));
    const unknownReply = await registerWrites.createPerson(system, token, newPersonBody(crypto.randomUUID(), scope, "general"));
    for (const reply of [hiddenReply, unknownReply]) {
      expect(reply.status, reply.text).toBe(400);
      expect(reply.body.field).toBe("organisation");
    }
    const { requestId: _first, ...hiddenBody } = hiddenReply.body;
    const { requestId: _second, ...unknownBody } = unknownReply.body;
    expect(hiddenBody).toEqual(unknownBody);
  });
});

describe("TS-10 change, per role, as F-006 says", () => {
  it("fr_006 each role's updatePerson on a person they may open is allowed or refused as decideAction says", async () => {
    for (const user of oneUserPerRoleSet()) {
      const person = externalPersonFor(user);
      if (!person) continue; // a role that may open no person: TS-05 covers its 404s
      const expected = mayDo(user, "edit", factsOfSeed(person));
      const token = await system.tokenFor(user);
      const page = await registerDoors.getPersonRecord(system, token, person.id);
      expect(page.status, page.text).toBe(200);
      const before = storedPerson(system, person.id)!.positionTitle;
      const reply = await registerWrites.updatePerson(system, token, person.id, { positionTitle: `Changed by ${user.slice(-4)}` }, { version: page.body.version });
      if (expected) {
        expect(reply.status, `${user}: ${reply.text}`).toBe(200);
        expect(registerContractErrors("PersonRecordView", reply.body)).toEqual([]);
        expect(storedPerson(system, person.id)!.positionTitle).toBe(`Changed by ${user.slice(-4)}`);
        system.records.reset();
      } else {
        expect(reply.status, `${user}: ${reply.text}`).toBe(403);
        expect(reply.body.type).toBe("urn:srih:problem:not_allowed");
        expect(storedPerson(system, person.id)!.positionTitle).toBe(before);
      }
    }
  });

  it("fr_006 the creator may change the person they own (own and owned-stakeholder grants)", async () => {
    const { user, organisation, scope } = aCreator();
    const token = await system.tokenFor(user);
    const created = await registerWrites.createPerson(system, token, newPersonBody(organisation, scope, "general"));
    expect(created.status, created.text).toBe(201);
    const changed = await registerWrites.updatePerson(system, token, created.body.id, { branch: "Changed branch" }, { version: created.body.version });
    expect(changed.status, changed.text).toBe(200);
    expect(changed.body.details.branch).toBe("Changed branch");
  });

  it("fr_006 each role's updateOrganisation (a field other than parent and name) is allowed or refused as decideAction says", async () => {
    for (const user of oneUserPerRoleSet()) {
      const organisation = organisationUserMayOpen(user);
      if (!organisation) continue;
      const expected = mayDo(user, "edit", factsOfSeed(organisation));
      const token = await system.tokenFor(user);
      const page = await registerDoors.getOrganisationRecord(system, token, organisation.id);
      expect(page.status, page.text).toBe(200);
      const before = storedOrganisation(system, organisation.id)!.organisationType;
      const otherType = seedTable("accounts").map((row) => storedOrganisation(system, row.id)!.organisationType).find((value) => value !== before && typeof value === "string");
      const reply = await registerWrites.updateOrganisation(system, token, organisation.id, { organisationType: otherType }, { version: page.body.version });
      expect(reply.status, `${user}: ${reply.text}`).toBe(expected ? 200 : 403);
      if (!expected) expect(storedOrganisation(system, organisation.id)!.organisationType).toBe(before);
      system.records.reset();
    }
  });

  it("fs_acc_04 a change to a person the user may not open is the same 404 as a random id", async () => {
    const user = oneUserPerRoleSet().find((candidate) => seedTable("contacts").some((row) => !mayOpen(candidate, row.id)))!;
    const hidden = seedTable("contacts").find((row) => !mayOpen(user, row.id))!;
    const token = await system.tokenFor(user);
    const hiddenReply = await registerWrites.updatePerson(system, token, hidden.id, { branch: "x" }, { version: "1" });
    const randomReply = await registerWrites.updatePerson(system, token, crypto.randomUUID(), { branch: "x" }, { version: "1" });
    expect(hiddenReply.status).toBe(404);
    expect(randomReply.status).toBe(404);
    const { requestId: _first, ...hiddenBody } = hiddenReply.body;
    const { requestId: _second, ...randomBody } = randomReply.body;
    expect(hiddenBody).toEqual(randomBody);
  });
});

describe("TS-11 required fields and lists (list part)", () => {
  it("fr_007 an empty required field, or a value outside its list, is 400 naming the field, and nothing is written", async () => {
    const { user, organisation, scope } = aCreator();
    const token = await system.tokenFor(user);
    const template = seedTable("accounts").find((row) => row.id === organisation)!;
    const cases: Array<[Promise<DoorReply>, string]> = [
      [registerWrites.createPerson(system, token, newPersonBody(organisation, scope, "general", { familyName: "" })), "familyName"],
      [registerWrites.createPerson(system, token, newPersonBody(organisation, scope, "general", { familyName: "   " })), "familyName"],
      [registerWrites.createPerson(system, token, { ...newPersonBody(organisation, scope, "general"), organisation: undefined }), "organisation"],
      [registerWrites.createPerson(system, token, newPersonBody(organisation, scope, "general", { personStatus: "retired" })), "personStatus"],
      [registerWrites.createPerson(system, token, newPersonBody(organisation, scope, "unknown-level")), "sensitivity"],
      [registerWrites.createPerson(system, token, newPersonBody(organisation, scope, "general", { workEmail: "not an email" })), "workEmail"],
      [registerWrites.createOrganisation(system, token, newOrganisationBody(template, scope, "general", { name: "" })), "name"],
      [registerWrites.createOrganisation(system, token, newOrganisationBody(template, scope, "general", { group: crypto.randomUUID() })), "group"],
      [registerWrites.createOrganisation(system, token, newOrganisationBody(template, scope, "general", { organisationType: crypto.randomUUID() })), "organisationType"],
      [registerWrites.createOrganisation(system, token, newOrganisationBody(template, scope, "general", { organisationStatus: crypto.randomUUID() })), "organisationStatus"],
    ];
    for (const [pending, field] of cases) {
      const reply = await pending;
      expect(reply.status, `${field}: ${reply.text}`).toBe(400);
      expect(reply.body.type).toBe("urn:srih:problem:bad_request");
      expect(reply.body.field).toBe(field);
      expect(storeWrites(system, [reply.requestId]), field).toEqual([]);
    }
  });

  it("fr_007 a property the door does not take (a role, the owner fields, verified) is 400 naming it", async () => {
    const { user, organisation, scope } = aCreator();
    const token = await system.tokenFor(user);
    for (const property of ["role", "verified", "source", "responsiblePerson", "hubUser"]) {
      const reply = await registerWrites.createPerson(system, token, newPersonBody(organisation, scope, "general", { [property]: "x" }));
      expect(reply.status, `${property}: ${reply.text}`).toBe(400);
      expect(reply.body.field).toBe(property);
    }
  });

  it("nfr_prv_02 the person contract and the stored person hold no role, identifier, health or personal-contact field", () => {
    const forbidden = /role|tax|tfn|abn|medicare|passport|licen[cs]e|bank|bsb|health|medical|disab|birth|home|mobile|personal|private/i;
    const schemaProperties = (name: string) => Object.keys(((followRef(REGISTER_CONTRACT, `#/components/schemas/${name}`).node as Json).properties ?? {}) as Json);
    for (const name of ["PersonCreate", "PersonChange", "PersonDetails"]) {
      for (const property of schemaProperties(name)) expect(property, `${name}.${property}`).not.toMatch(forbidden);
    }
    for (const field of TABLE_FIELDS.person) expect(field, `person.${field}`).not.toMatch(forbidden);
  });
});
