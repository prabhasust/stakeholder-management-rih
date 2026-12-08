// F-016 T044 and T047 (FR-015, FR-017, FR-021; CR-F016-07): what `getInteraction` gives the edit form about people.
// - Each person says whether they are one of our staff, so the form offers only the roles of their side.
// - A draft's person with no role is given apart, so the form can show them as a row and no save drops them.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionContractErrors } from "../support/interaction-doors";
import { creators, externalPersonOf, interactionWrites, internalPersonOf, newInteractionBody, seededInteractionOfKey, storedInteraction, storedLinksOf } from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface ViewPerson { id: string; personType?: string }
interface View { people: ViewPerson[]; peopleWithoutRole?: ViewPerson[] }

describe("FR-015 each person of an interaction says whose side they are on", () => {
  it("fr_015 an external person and an internal person are told apart", async () => {
    const user = creators()[0];
    const token = await system.tokenFor(user);
    const created = await interactionWrites.create(system, token, newInteractionBody(user));
    const reply = await interactionWrites.get(system, token, String(created.body.id));
    expect(interactionContractErrors("InteractionView", reply.body)).toEqual([]);
    const typeOf = new Map((reply.body as unknown as View).people.map((person) => [person.id, person.personType]));
    expect([typeOf.get(externalPersonOf(user).id), typeOf.get(internalPersonOf(user).id)]).toEqual(["external", "internal"]);
  }, 60_000);
});

describe("FR-017 a draft's person with no role is not lost", () => {
  it("fr_021 is given apart from the people with roles, and the reply keeps to the contract", async () => {
    const { id } = seededInteractionOfKey("DRAFT-NO-ROLE");
    const owner = String(storedInteraction(system, id)!.responsiblePerson);
    const roleLess = storedLinksOf(system, id).filter((link) => !link.role).map((link) => String(link.person));
    expect(roleLess.length).toBeGreaterThan(0);

    const reply = await interactionWrites.get(system, await system.tokenFor(owner), id);
    expect(reply.status, reply.text).toBe(200);
    expect(interactionContractErrors("InteractionView", reply.body)).toEqual([]);
    const view = reply.body as unknown as View;
    expect(view.peopleWithoutRole?.map((person) => person.id).sort()).toEqual([...roleLess].sort());
  }, 60_000);
});
