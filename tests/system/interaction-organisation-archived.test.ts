// T055 (FR-008, SC-001): archiving a person takes nothing off their organisation's history. The interaction stays on the
// organisation's timeline and in its filter choices, as it stays on the person's own timeline.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors, timelinePages } from "../support/interaction-doors";
import { activeRole, interactionWrites, newInteractionBody } from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";
import { creationScopeOf, mayDo, newPersonBody, oneUserPerRoleSet, organisationUserMayOpen, proposedFacts, registerWrites } from "../support/register-writes";

describe("an organisation's timeline keeps its archived people's interactions (FR-008)", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("fr_008 the interaction is still on the organisation's timeline after its only person there is archived", async () => {
    // A user who may add a person and archive them, so the test uses the hub's own doors and no seeded record changes.
    const user = oneUserPerRoleSet().find((candidate) => {
      const facts = proposedFacts("person", creationScopeOf(candidate).scope, "general", candidate);
      return mayDo(candidate, "create", facts) && mayDo(candidate, "delete", facts);
    })!;
    const { scope } = creationScopeOf(user);
    const organisation = organisationUserMayOpen(user, scope)!;
    const token = await system.tokenFor(user);
    const person = await registerWrites.createPerson(system, token, newPersonBody(organisation.id, scope, "general"), { key: randomUUID() });
    expect(person.status, person.text).toBe(201);
    const personId = String(person.body.id);
    const body = newInteractionBody(user, { people: [{ person: personId, role: activeRole("stakeholder").id }] });
    const logged = await interactionWrites.create(system, token, body);
    expect(logged.status, logged.text).toBe(201);
    const subject = { recordType: "organisation" as const, recordId: organisation.id };
    const idsShown = async () => (await timelinePages(system, token, subject, 100)).flat().map((entry) => entry.id);
    expect(await idsShown()).toContain(logged.body.id);

    const archived = await registerWrites.archiveStakeholder(system, token, "people", personId, { version: String(person.body.version) });
    expect(archived.status, archived.text).toBe(200);

    expect(await idsShown()).toContain(logged.body.id);
    const choices = await interactionDoors.getFilterChoices(system, token, subject);
    expect((choices.body.people as Array<{ id: string }>).map((choice) => choice.id), choices.text).toContain(personId);
  }, 120_000);
});
