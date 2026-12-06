// F-014 T018 (TS-13; FR-010, SIM-CON-04, BRU-13): one change per user action, and no lost change, on the started system.
// - The same Idempotency-Key sent twice makes one record: the second call gets the first reply and no store write.
// - A change sent with a version someone else has changed since (a stale If-Match) is 412 conflict; the other change
//   stays as they saved it.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { registerDoors, sweepProfilePath } from "../support/register-doors";
import {
  creationScopeOf, mayDo, newOrganisationBody, newPersonBody, oneUserPerRoleSet, organisationUserMayOpen, proposedFacts,
  registerWrites, storedOrganisation, storedPerson, storeWrites,
} from "../support/register-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

function aCreator() {
  for (const user of oneUserPerRoleSet()) {
    const { scope } = creationScopeOf(user);
    const organisation = organisationUserMayOpen(user, scope);
    if (organisation && mayDo(user, "create", proposedFacts("person", scope, "general", user))) return { user, organisation, scope };
  }
  throw new Error("No seeded user may create a person.");
}

describe("TS-13 one record per Idempotency-Key", () => {
  it("fr_010 createPerson twice with one key makes one person; the repeat gets the first reply", async () => {
    const { user, organisation, scope } = aCreator();
    const token = await system.tokenFor(user);
    const key = randomUUID();
    const body = newPersonBody(organisation.id, scope, "general");
    const first = await registerWrites.createPerson(system, token, body, { key });
    const repeat = await registerWrites.createPerson(system, token, body, { key });
    expect(first.status, first.text).toBe(201);
    expect(repeat.status, repeat.text).toBe(201);
    expect(repeat.body.id).toBe(first.body.id);
    expect(storeWrites(system, [first.requestId, repeat.requestId])).toHaveLength(1);
    expect(storedPerson(system, first.body.id)).toBeDefined();
  });

  it("fr_010 createOrganisation twice with one key makes one organisation", async () => {
    const { user, organisation, scope } = aCreator();
    const token = await system.tokenFor(user);
    const key = randomUUID();
    const body = newOrganisationBody(organisation, scope, "general");
    const first = await registerWrites.createOrganisation(system, token, body, { key });
    const repeat = await registerWrites.createOrganisation(system, token, body, { key });
    expect(first.status, first.text).toBe(201);
    expect(repeat.body.id).toBe(first.body.id);
    expect(storeWrites(system, [first.requestId, repeat.requestId])).toHaveLength(1);
  });

  it("fr_010 a write with no Idempotency-Key, or one that is not a uuid, is 400 naming it before any store call", async () => {
    const { user, organisation, scope } = aCreator();
    const token = await system.tokenFor(user);
    for (const key of [null, "not-a-key"]) {
      const reply = await registerWrites.createPerson(system, token, newPersonBody(organisation.id, scope, "general"), { key });
      expect(reply.status, reply.text).toBe(400);
      expect(reply.body.field).toBe("Idempotency-Key");
      expect(storeWrites(system, [reply.requestId])).toEqual([]);
    }
  });

  it("fr_010 a change with no If-Match is 400 naming it", async () => {
    const { user, organisation, scope } = aCreator();
    const token = await system.tokenFor(user);
    const created = await registerWrites.createPerson(system, token, newPersonBody(organisation.id, scope, "general"));
    const reply = await registerWrites.updatePerson(system, token, created.body.id, { branch: "No version" });
    expect(reply.status, reply.text).toBe(400);
    expect(reply.body.field).toBe("If-Match");
  });
});

describe("TS-13 a stale version", () => {
  it("fr_010 updatePerson with a stale If-Match is 412 conflict, and the other change stays", async () => {
    const { user, organisation, scope } = aCreator();
    const token = await system.tokenFor(user);
    const created = await registerWrites.createPerson(system, token, newPersonBody(organisation.id, scope, "general"));
    expect(created.status, created.text).toBe(201);
    const read = await registerDoors.getPersonRecord(system, token, created.body.id);
    const theirs = await registerWrites.updatePerson(system, token, created.body.id, { positionTitle: "Their change" }, { version: read.body.version });
    expect(theirs.status, theirs.text).toBe(200);
    const mine = await registerWrites.updatePerson(system, token, created.body.id, { positionTitle: "My change" }, { version: read.body.version });
    expect(mine.status, mine.text).toBe(412);
    expect(mine.body.type).toBe("urn:srih:problem:conflict");
    expect(storedPerson(system, created.body.id)!.positionTitle).toBe("Their change");
  });

  it("fr_010 updateOrganisation with a stale If-Match is 412 conflict, and the other change stays", async () => {
    const { user, organisation, scope } = aCreator();
    const token = await system.tokenFor(user);
    const created = await registerWrites.createOrganisation(system, token, newOrganisationBody(organisation, scope, "general"));
    expect(created.status, created.text).toBe(201);
    // Reference values as the register holds them (ids), never an older seeded row's words.
    const other = newOrganisationBody(organisation, scope, "general");
    const theirs = await registerWrites.updateOrganisation(system, token, created.body.id, { organisationStatus: other.organisationStatus }, { version: created.body.version });
    expect(theirs.status, theirs.text).toBe(200);
    const versionAfterTheirs = storedOrganisation(system, created.body.id);
    const mine = await registerWrites.updateOrganisation(system, token, created.body.id, { organisationType: other.organisationType }, { version: created.body.version });
    expect(mine.status, mine.text).toBe(412);
    expect(storedOrganisation(system, created.body.id)).toEqual(versionAfterTheirs);
  });

  it("fr_010 the same key with a stale version after the first succeeded replays the first reply, never a second change", async () => {
    const { user, organisation, scope } = aCreator();
    const token = await system.tokenFor(user);
    const created = await registerWrites.createPerson(system, token, newPersonBody(organisation.id, scope, "general"));
    const key = randomUUID();
    const first = await registerWrites.updatePerson(system, token, created.body.id, { branch: "Once" }, { key, version: created.body.version });
    const repeat = await registerWrites.updatePerson(system, token, created.body.id, { branch: "Once" }, { key, version: created.body.version });
    expect(first.status).toBe(200);
    expect(repeat.status).toBe(200);
    expect(repeat.body.version).toBe(first.body.version);
    expect(storeWrites(system, [first.requestId, repeat.requestId])).toHaveLength(1);
  });
});
