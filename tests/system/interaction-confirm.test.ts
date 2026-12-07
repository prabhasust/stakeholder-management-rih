// T024 (TS-16, TS-17; FR-019, FR-021, FR-022, FS-INT-06, BRU-03): the owner confirms a draft in one action.
// - A valid draft becomes confirmed and is seen by every user who may open it; before that, only its owner sees it.
// - The confirm rule (FR-021): every link has a role, at least one internal person, and at least one external person
//   unless the type is internal only. A draft that breaks it is refused 400 naming `people` and stays a draft.
// - A non-owner: 404 for a draft, 403 for a confirmed interaction (data-model section 6, `not_owner`, G3 item 4).
// - A confirmed interaction can be changed by a user the right covers, stays confirmed, and cannot be changed into
//   one that breaks the rule. Its status never goes back to draft.
// - The kept reply (P7): a repeat of a confirm with the same key from another user is refused and returns nothing kept.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { userSeesRecord } from "../../data/synthetic/access-answer-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionPlan } from "../support/interaction-pack";
import {
  activeRole, creators, externalPersonOf, interactionScopeOf, interactionWrites, internalPersonOf, keyDraftCases, newInteractionBody,
  seededInteractionOfKey, storedInteraction, storedVersionOf, versionSeenBy,
} from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";
import { storeWrites } from "../support/register-writes";
import { seededUsers } from "../../data/synthetic/seeded-users";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** The sentence the confirm door answers with, by the reason the answer key records. */
const RULE_SENTENCE: Record<string, string> = {
  role_required: "Each person needs a role before you can confirm. Add the missing roles.",
  internal_person_required: "Add at least one person from your organisation before you confirm.",
  external_person_required: "Add at least one stakeholder before you confirm, or choose a type for internal meetings.",
};
const CONFIRM_STATUS: Record<string, number> = { ok: 200, bad_request: 400, not_found: 404 };

const owner = () => creators()[0];
const statusOf = (id: string) => storedInteraction(system, id)?.status;

/** A new draft of the user, with the people given (default: one external and one internal person). */
async function newDraft(user: string, extra: Record<string, unknown> = {}): Promise<string> {
  const reply = await interactionWrites.create(system, await system.tokenFor(user), newInteractionBody(user, extra));
  expect(reply.status, reply.text).toBe(201);
  return String(reply.body.id);
}

async function confirmAs(user: string, id: string, options: { key?: string } = {}) {
  return interactionWrites.confirm(system, await system.tokenFor(user), id, { ...options, version: await versionSeenBy(system, user, id) });
}

/**
 * Whether the user may open a confirmed interaction the owner made in the owner's scope, by the access answer key's own
 * rule (not the product's access model, so a wrong product rule cannot agree with itself).
 */
function mayOpenConfirmed(userId: string, ownerId: string): boolean {
  const user = seededUsers().find((candidate) => candidate.hubUserId === userId)!;
  const { scope, sensitivity } = interactionScopeOf(ownerId);
  return userSeesRecord(user, "srih_interactions", scope, sensitivity);
}

describe("TS-16 confirming a valid draft", () => {
  it("fr_021 makes it confirmed, in one action, and every user who may open it sees it as confirmed", async () => {
    const id = await newDraft(owner());
    expect(statusOf(id)).toBe("draft");
    const confirmed = await confirmAs(owner(), id);
    expect(confirmed.status, confirmed.text).toBe(200);
    expect(Object.keys(confirmed.body).sort()).toEqual(["id", "version"]);
    expect(statusOf(id)).toBe("confirmed");
    for (const { hubUserId } of seededUsers()) {
      const seen = await interactionWrites.get(system, await system.tokenFor(hubUserId), id);
      if (mayOpenConfirmed(hubUserId, owner())) expect([seen.status, seen.body.status], hubUserId).toEqual([200, "confirmed"]);
      // A user the hub gives no access at all is refused 403 before any record is looked at; any other user gets 404.
      else expect([403, 404], hubUserId).toContain(seen.status);
    }
  }, 120_000);

  it("fr_021 a type that is internal only is confirmed with internal people alone", async () => {
    const internalOnly = interactionPlan()!.types.find((type) => type.internalOnly && type.active)!;
    const user = owner();
    const id = await newDraft(user, { type: internalOnly.code, people: [{ person: internalPersonOf(user).id, role: activeRole("client").id }] });
    const reply = await confirmAs(user, id);
    expect([reply.status, statusOf(id)], reply.text).toEqual([200, "confirmed"]);
  }, 60_000);

  it("fr_021 a seeded draft that holds a role-less link is refused naming people, and stays a draft", async () => {
    const { id } = seededInteractionOfKey("DRAFT-NO-ROLE");
    const user = String(storedInteraction(system, id)!.responsiblePerson);
    const reply = await confirmAs(user, id);
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "people"]);
    expect(statusOf(id)).toBe("draft");
  }, 60_000);

  it("fr_021 a seeded draft with no internal person, and one with no external person on a type that needs one, stay drafts", async () => {
    for (const key of ["DRAFT-NO-INTERNAL", "DRAFT-NO-EXTERNAL"]) {
      const { id } = seededInteractionOfKey(key);
      const user = String(storedInteraction(system, id)!.responsiblePerson);
      const reply = await confirmAs(user, id);
      expect([reply.status, reply.body.field], `${key} ${reply.text}`).toEqual([400, "people"]);
      expect(statusOf(id), key).toBe("draft");
    }
  }, 60_000);

  // T053 (CR-F016-07): the refusal says which rule is not met, as a fixed sentence in the problem's `detail`.
  it.each([
    ["DRAFT-NO-ROLE", RULE_SENTENCE.role_required],
    ["DRAFT-NO-INTERNAL", RULE_SENTENCE.internal_person_required],
    ["DRAFT-NO-EXTERNAL", RULE_SENTENCE.external_person_required],
  ])("fr_021 the refusal of %s names the rule that is not met", async (key, sentence) => {
    const { id } = seededInteractionOfKey(key);
    const user = String(storedInteraction(system, id)!.responsiblePerson);
    const reply = await confirmAs(user, id);
    expect([reply.status, reply.body.type, reply.body.field, reply.body.detail], reply.text)
      .toEqual([400, "urn:srih:problem:bad_request", "people", sentence]);
  }, 60_000);
});

// T058 (FR-032): the key says which drafts each tester sees and what confirming each one gives.
describe("TS-16 the answer key's drafts and confirmations", () => {
  const draftCases = keyDraftCases().map((entry) => [`${entry.caseId} as ${entry.seededUser}`, entry] as const);

  it("fr_032 the key holds draft cases for owners and for users who are not the owner", () => {
    expect(keyDraftCases().some((entry) => entry.draftsSeen.length > 0)).toBe(true);
    expect(keyDraftCases().some((entry) => entry.draftsSeen.length === 0)).toBe(true);
  });

  it.each(draftCases)("fr_007 %s sees exactly the drafts the key names", async (_name, entry) => {
    system.records.reset();
    const token = await system.tokenFor(entry.seededUser);
    for (const { interaction } of entry.confirmations) {
      const seen = await interactionWrites.get(system, token, interaction);
      const expected = entry.draftsSeen.includes(interaction) ? [200, "draft"] : [404, undefined];
      expect([seen.status, seen.status === 200 ? seen.body.status : undefined], `${interaction} ${seen.text}`).toEqual(expected);
    }
  }, 60_000);

  it.each(draftCases)("fr_021 %s gets the key's outcome from confirming each draft", async (_name, entry) => {
    system.records.reset();
    const token = await system.tokenFor(entry.seededUser);
    for (const { interaction, outcome } of entry.confirmations) {
      const reply = await interactionWrites.confirm(system, token, interaction, { version: storedVersionOf(system, interaction) });
      const label = `${interaction} ${reply.text}`;
      expect(reply.status, label).toBe(CONFIRM_STATUS[outcome.expect]);
      if (outcome.expect === "bad_request") {
        expect([reply.body.field, reply.body.detail], label).toEqual([outcome.field, RULE_SENTENCE[outcome.reason!]]);
      }
      expect(statusOf(interaction), label).toBe(outcome.expect === "ok" ? "confirmed" : "draft");
    }
  }, 60_000);
});

describe("TS-17 who may confirm, and what a confirmed interaction allows", () => {
  it("fs_int_06 a user who is not the owner is refused: 404 for a draft, 403 for a confirmed one, nothing changed", async () => {
    const [first, second] = creators();
    const id = await newDraft(first);
    const draftReply = await confirmAs(second, id);
    expect(draftReply.status).toBe(404);
    expect(statusOf(id)).toBe("draft");
    expect((await confirmAs(first, id)).status).toBe(200);
    expect(mayOpenConfirmed(second, first), "the second creator may open the first one's confirmed interaction").toBe(true);
    const confirmedReply = await confirmAs(second, id);
    expect(confirmedReply.status).toBe(403);
    expect(confirmedReply.body.field).toBeUndefined();
    expect(statusOf(id)).toBe("confirmed");
  }, 120_000);

  it("fr_021 the owner confirming a confirmed interaction is 400, and it stays confirmed", async () => {
    const id = await newDraft(owner());
    await confirmAs(owner(), id);
    const again = await confirmAs(owner(), id);
    expect(again.status, again.text).toBe(400);
    expect(statusOf(id)).toBe("confirmed");
  }, 60_000);

  it("fr_019 a covered user changes a confirmed interaction: it stays confirmed", async () => {
    const id = await newDraft(owner());
    await confirmAs(owner(), id);
    const token = await system.tokenFor(owner());
    const changed = await interactionWrites.update(system, token, id, { subject: "Subject changed after confirming" }, { version: await versionSeenBy(system, owner(), id) });
    expect(changed.status, changed.text).toBe(200);
    expect([storedInteraction(system, id)!.subject, statusOf(id)]).toEqual(["Subject changed after confirming", "confirmed"]);
  }, 60_000);

  it("fr_021 a change that would leave a confirmed interaction without an external person is 400 and changes nothing", async () => {
    const user = owner();
    const id = await newDraft(user);
    await confirmAs(user, id);
    const reply = await interactionWrites.update(
      system, await system.tokenFor(user), id, { people: [{ person: internalPersonOf(user).id, role: activeRole("client").id }] },
      { version: await versionSeenBy(system, user, id) },
    );
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "people"]);
    expect(statusOf(id)).toBe("confirmed");
  }, 60_000);

  it("fr_021 the status is never taken from a body: a change that names it is 400 naming status, and it is not written", async () => {
    const user = owner();
    const id = await newDraft(user);
    await confirmAs(user, id);
    const reply = await interactionWrites.update(system, await system.tokenFor(user), id, { status: "draft" }, { version: await versionSeenBy(system, user, id) });
    expect([reply.status, reply.body.field]).toEqual([400, "status"]);
    expect(statusOf(id)).toBe("confirmed");
  }, 60_000);

  it("fr_021 a confirm with no Idempotency-Key, or no If-Match, is 400 naming it", async () => {
    const id = await newDraft(owner());
    const token = await system.tokenFor(owner());
    const noKey = await interactionWrites.confirm(system, token, id, { key: null, version: await versionSeenBy(system, owner(), id) });
    expect([noKey.status, noKey.body.field]).toEqual([400, "Idempotency-Key"]);
    const noVersion = await interactionWrites.confirm(system, token, id, {});
    expect([noVersion.status, noVersion.body.field]).toEqual([400, "If-Match"]);
    expect(statusOf(id)).toBe("draft");
  }, 60_000);

  it("fr_017 the same key twice confirms once; a repeat from another user is refused and returns no kept reply (P7)", async () => {
    const [first, second] = creators();
    const id = await newDraft(first);
    const key = randomUUID();
    const one = await confirmAs(first, id, { key });
    const repeat = await confirmAs(first, id, { key });
    expect([one.status, repeat.status], repeat.text).toEqual([200, 200]);
    expect(repeat.body).toEqual(one.body);
    expect(storeWrites(system, [one.requestId, repeat.requestId])).toHaveLength(1);
    const intruder = await confirmAs(second, id, { key });
    expect([403, 404]).toContain(intruder.status);
    expect(intruder.body.id).toBeUndefined();
  }, 120_000);

  it("fr_021 a new draft with only an external person is refused naming people, and the refusal writes nothing", async () => {
    const user = owner();
    const id = await newDraft(user, { people: [{ person: externalPersonOf(user).id, role: activeRole("stakeholder").id }] });
    const reply = await confirmAs(user, id);
    expect([reply.status, reply.body.field]).toEqual([400, "people"]);
    expect(storeWrites(system, [reply.requestId])).toEqual([]);
  }, 60_000);
});
