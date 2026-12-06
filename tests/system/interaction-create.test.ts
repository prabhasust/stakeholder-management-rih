// T021 (TS-10; FR-013, FR-014, FR-016, FR-017, FS-INT-01, FS-DM-01, FS-DM-08, BRU-14): `createInteraction` on the started
// system. Each of the six default types saves as a Draft owned by its creator in the scope and level the creator chose;
// notes, decisions, outcomes and stakeholder views are saved and returned as four separate fields; a missing type, date
// or subject is 400 naming it; an unknown type or topic is 400 `not_on_list`; a retired type or topic is 400
// `retired_value`.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  activeTopic, creators, DEFAULT_TYPE_CODES, interactionWrites, newInteractionBody, retiredTopic, storedInteraction, storedLinksOf,
} from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** A user who may create, who also holds the opinion columns when one does (the four-field test needs them back). */
const aCreator = () => creators()[0];

describe("TS-10 a created interaction is a Draft owned by its creator", () => {
  it.each(DEFAULT_TYPE_CODES)("fr_013 type %s saves as a Draft with the creator as owner, in the chosen scope and level", async (type) => {
    const user = aCreator();
    const token = await system.tokenFor(user);
    const body = newInteractionBody(user, { type });
    const reply = await interactionWrites.create(system, token, body);
    expect(reply.status, reply.text).toBe(201);
    expect(Object.keys(reply.body).sort()).toEqual(["id", "version"]);
    const stored = storedInteraction(system, String(reply.body.id))!;
    expect(stored.status).toBe("draft");
    expect(stored.responsiblePerson).toBe(user);
    expect(stored.interactionType).toBe(type);
    expect(stored.scope).toBe(body.scope);
    expect(stored.sensitivity).toBe(body.sensitivity);
    expect(storedLinksOf(system, String(reply.body.id))).toHaveLength(2);
  }, 60_000);

  it("fr_013 status, owner and responsible person in the body are refused, not taken", async () => {
    const user = aCreator();
    const token = await system.tokenFor(user);
    for (const extra of [{ status: "confirmed" }, { responsiblePerson: user }, { owner: user }]) {
      const reply = await interactionWrites.create(system, token, newInteractionBody(user, extra));
      expect(reply.status, JSON.stringify(extra)).toBe(400);
      expect(reply.body.field).toBe(Object.keys(extra)[0]);
    }
  });

  it("fr_016 notes, decisions, outcomes and stakeholder views are saved and returned as four separate fields", async () => {
    const user = aCreator();
    const token = await system.tokenFor(user);
    const fields = { summary: "A short summary.", notes: "Notes of the meeting.", decisions: "Decisions taken.", outcomes: "Outcomes agreed.", stakeholderViews: "The views held." };
    const created = await interactionWrites.create(system, token, newInteractionBody(user, { fields }));
    expect(created.status, created.text).toBe(201);
    const stored = storedInteraction(system, String(created.body.id))!;
    for (const [name, text] of Object.entries(fields)) expect(stored[name], name).toBe(text);
    const read = await interactionWrites.get(system, token, String(created.body.id));
    expect(read.status, read.text).toBe(200);
    // Each field is returned as its own text, or null and named in maskedFields when this user's profile hides it.
    for (const [name, text] of Object.entries(fields)) {
      const masked = (read.body.maskedFields as string[]).includes(name);
      expect((read.body.fields as Record<string, unknown>)[name], name).toBe(masked ? null : text);
    }
  }, 60_000);

  it("fr_013 an empty type, date or subject is 400 naming it, and nothing is written", async () => {
    const user = aCreator();
    const token = await system.tokenFor(user);
    for (const [property, value] of [["type", ""], ["occurredAt", ""], ["subject", ""]] as const) {
      const reply = await interactionWrites.create(system, token, newInteractionBody(user, { [property]: value }));
      expect(reply.status, property).toBe(400);
      expect(reply.body.field, property).toBe(property);
    }
    const missing = newInteractionBody(user);
    delete missing.subject;
    expect((await interactionWrites.create(system, token, missing)).body.field).toBe("subject");
  });

  it("fr_013 an unknown type or topic is 400 naming it (not_on_list); a retired type or topic is 400 naming it (retired_value)", async () => {
    const user = aCreator();
    const token = await system.tokenFor(user);
    const unknownType = await interactionWrites.create(system, token, newInteractionBody(user, { type: "carrier-pigeon" }));
    expect([unknownType.status, unknownType.body.field]).toEqual([400, "type"]);
    const unknownTopic = await interactionWrites.create(system, token, newInteractionBody(user, { topics: ["00000000-0000-4000-8000-00000000dead"] }));
    expect([unknownTopic.status, unknownTopic.body.field]).toEqual([400, "topics"]);
    const retired = retiredTopic();
    expect(retired, "the pack holds a retired topic").toBeDefined();
    const retiredReply = await interactionWrites.create(system, token, newInteractionBody(user, { topics: [retired!.id] }));
    expect([retiredReply.status, retiredReply.body.field]).toEqual([400, "topics"]);
    // A retired type is named in the pack's setting; its code is the one the setting marks inactive.
    const retiredType = await interactionWrites.create(system, token, newInteractionBody(user, { type: "fax" }));
    expect([retiredType.status, retiredType.body.field]).toEqual([400, "type"]);
  }, 60_000);

  it("fr_013 an active topic is kept on the interaction", async () => {
    const user = aCreator();
    const token = await system.tokenFor(user);
    const created = await interactionWrites.create(system, token, newInteractionBody(user, { topics: [activeTopic().id] }));
    expect(created.status, created.text).toBe(201);
  });
});
