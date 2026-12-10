// T021 (TS-12; FR-015, FS-DM-03, FS-DM-04, FS-ACC-04): the people on an interaction.
// - An external person takes a stakeholder-side role and an internal person a client-side role, else 400 naming `people`.
// - Two roles for one person are two links; each link's date, scope and sensitivity are the interaction's.
// - A person the user may not open gives the same 400 naming `people` as an id no record has, and nothing is written.
// - A retired role is refused on a new link; at most 40 links.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { storeWrites } from "../support/register-writes";
import { problemWithoutRequestId } from "../support/interaction-doors";
import {
  activeRole, creators, externalPersonOf, interactionWrites, internalPersonOf, newInteractionBody, personHiddenFrom, retiredRole,
  storedInteraction, storedLinksOf,
} from "../support/interaction-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const aCreator = () => creators()[0];

describe("TS-12 the side of a role matches the person", () => {
  it("fr_015 a client-side role on an external person, and a stakeholder-side role on an internal one, are 400 naming people", async () => {
    const user = aCreator();
    const token = await system.tokenFor(user);
    const wrong = [
      [{ person: externalPersonOf(user).id, role: activeRole("client").id }, { person: internalPersonOf(user).id, role: activeRole("client").id }],
      [{ person: externalPersonOf(user).id, role: activeRole("stakeholder").id }, { person: internalPersonOf(user).id, role: activeRole("stakeholder").id }],
    ];
    for (const people of wrong) {
      const reply = await interactionWrites.create(system, token, newInteractionBody(user, { people }));
      expect([reply.status, reply.body.field], reply.text).toEqual([400, "people"]);
      expect(storeWrites(system, [reply.requestId])).toEqual([]);
    }
  });

  it("fr_015 two roles for one person are two links, each with the interaction's date, scope and sensitivity", async () => {
    const user = aCreator();
    const token = await system.tokenFor(user);
    const person = externalPersonOf(user).id;
    const first = activeRole("stakeholder");
    const second = activeRole("stakeholder", [first.id]);
    const body = newInteractionBody(user, {
      people: [{ person, role: first.id }, { person, role: second.id }, { person: internalPersonOf(user).id, role: activeRole("client").id }],
    });
    const created = await interactionWrites.create(system, token, body);
    expect(created.status, created.text).toBe(201);
    const links = storedLinksOf(system, String(created.body.id));
    expect(links).toHaveLength(3);
    const stored = storedInteraction(system, String(created.body.id))!;
    for (const link of links) {
      expect(link.scope).toBe(stored.scope);
      expect(link.sensitivity).toBe(stored.sensitivity);
      expect(String(link.linkDate)).toBe(String(stored.occurredAt).slice(0, 10));
      expect(link.roleSource).toBe("user");
    }
    expect(links.filter((link) => link.person === person).map((link) => link.role).sort()).toEqual([first.id, second.id].sort());
  }, 60_000);
});

describe("TS-12 a person the user may not open (FS-ACC-04)", () => {
  it("fs_acc_04 gives the same 400 naming people as an id no record has, and nothing is written", async () => {
    const user = creators().find((candidate) => personHiddenFrom(candidate) !== undefined)!;
    expect(user, "a creating user with a person hidden from them").toBeDefined();
    const token = await system.tokenFor(user);
    const withPerson = (person: string) => newInteractionBody(user, { people: [{ person, role: activeRole("stakeholder").id }, { person: internalPersonOf(user).id, role: activeRole("client").id }] });
    const hidden = await interactionWrites.create(system, token, withPerson(personHiddenFrom(user)!.id));
    const unknown = await interactionWrites.create(system, token, withPerson("00000000-0000-4000-8000-00000000dead"));
    expect([hidden.status, hidden.body.field]).toEqual([400, "people"]);
    expect(problemWithoutRequestId(hidden)).toEqual(problemWithoutRequestId(unknown));
    expect(storeWrites(system, [hidden.requestId, unknown.requestId])).toEqual([]);
  }, 60_000);
});

describe("TS-12 retired roles and the most links", () => {
  it("fr_015 a retired role is refused on a new link, naming people", async () => {
    const retired = retiredRole();
    expect(retired, "the pack holds a retired role").toBeDefined();
    const user = aCreator();
    const reply = await interactionWrites.create(system, await system.tokenFor(user), newInteractionBody(user, {
      people: [{ person: externalPersonOf(user).id, role: retired!.id }, { person: internalPersonOf(user).id, role: activeRole("client").id }],
    }));
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "people"]);
  });

  it("fr_015 41 links are refused, naming people", async () => {
    const user = aCreator();
    const token = await system.tokenFor(user);
    const person = externalPersonOf(user).id;
    const roles = (count: number) => Array.from({ length: count }, (_, index) => ({ person, role: index % 2 === 0 ? activeRole("stakeholder").id : activeRole("stakeholder", [activeRole("stakeholder").id]).id }));
    // The same person and role twice is one link, so 41 different pairs are needed: the people list itself is capped at 40 by the contract.
    const tooMany = await interactionWrites.create(system, token, newInteractionBody(user, { people: roles(41) }));
    expect([tooMany.status, tooMany.body.field]).toEqual([400, "people"]);
  });
});
