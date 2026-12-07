// F-016 T034 (TS-25, SC-013, TS-13 kept replies under P7; FR-014, FR-035, NFR-002, BRU-10, FS-ACC-01 to FS-ACC-04,
// NFR-DAT-01): archive, soft delete and restore on the started system.
// - Each removal case of the answer key, as each seeded user it names: the steps in order, with the outcome the key gives
//   (ok, not_found, not_allowed, or 400 naming `removal`), run on a store the case starts afresh.
// - A removed interaction is on no page, timeline or list for any user; restored by the holder of the same kind's right it
//   is back; the other kind's holder is refused 403; a user who may not open it is told 404.
// - DELETE /api/v1/interactions/{id} is 403 for every role and the store is unchanged (BRU-10).
// - A repeat of a removal or a restore with the same Idempotency-Key from a different user, or from the same user after
//   losing the right, is refused, gives no kept reply, writes an access-log entry and changes nothing (P7).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { problemWithoutRequestId } from "../support/interaction-doors";
import { listedInteractionIds, timelineIdsOf } from "../support/interaction-surfaces";
import {
  creators, externalPersonOf, interactionWrites, keyRemovalCases, newInteractionBody, storedInteraction, storedVersionOf, type KeyRemovalStep,
} from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";
import { storeWrites } from "../support/register-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const KIND_OF_ACTION = { archive: "archived", "soft-delete": "soft-deleted" } as const;
const STATUS_OF = { ok: 200, not_found: 404, not_allowed: 403, bad_request: 400 } as Record<string, number>;

/** Who holds which right is F-006's matrix; a test names the seeded users by the roles the pack gives them. */
const holderOf = (role: "se_lead" | "data_steward") => seededUsers().find((user) => user.roles.includes(role) && user.scopes.includes("network"))!.hubUserId;

const rolesOfUser = (hubUserId: string) => seededUsers().find((user) => user.hubUserId === hubUserId)!.roles;

/** Whether the user holds the right of this kind of removal, and so may list it. */
const holdsRightOf = (hubUserId: string, kind: "archived" | "soft-deleted") =>
  rolesOfUser(hubUserId).includes(kind === "archived" ? "data_steward" : "se_lead");

/** The kind of removal a list-removed step asks about: the one the interaction has, else the one the user's right is. */
function kindToList(step: KeyRemovalStep, hubUserId: string): "archived" | "soft-deleted" {
  const stored = storedInteraction(system, step.interaction)?.removal;
  if (stored === "archived" || stored === "soft-deleted") return stored;
  return rolesOfUser(hubUserId).includes("data_steward") ? "archived" : "soft-deleted";
}

async function runStep(hubUserId: string, step: KeyRemovalStep) {
  const token = await system.tokenFor(hubUserId);
  const version = storedVersionOf(system, step.interaction);
  if (step.action === "restore") return interactionWrites.restore(system, token, step.interaction, { version });
  if (step.action === "list-removed") return interactionWrites.listRemoved(system, token, `removal=${kindToList(step, hubUserId)}&pageSize=100`);
  return interactionWrites.remove(system, token, step.interaction, { removal: KIND_OF_ACTION[step.action] }, { version });
}

describe("TS-25 the answer key's removal cases", () => {
  const cases = keyRemovalCases();

  it("fr_035 the key holds removal cases for the lead, the steward and the roles that may do neither", () => {
    expect(cases.length).toBeGreaterThan(8);
    // At least one "absent from the list" step is read as a holder, so it is checked against a list that was given.
    const absentForAHolder = cases.filter((entry) =>
      entry.steps.some((step) => step.action === "list-removed" && step.outcome.absentFrom !== undefined)
      && rolesOfUser(entry.seededUser).some((role) => role === "se_lead" || role === "data_steward"));
    expect(absentForAHolder.length).toBeGreaterThan(0);
  });

  it.each(cases.map((entry) => [`${entry.caseId} as ${entry.seededUser}`, entry] as const))("fr_035 %s", async (_name, entry) => {
    system.records.reset();
    for (const step of entry.steps) {
      // Asked before the step runs: the kind depends on what the interaction holds now.
      const listedKind = step.action === "list-removed" ? kindToList(step, entry.seededUser) : undefined;
      const reply = await runStep(entry.seededUser, step);
      const label = `${entry.caseId} ${entry.seededUser} ${step.action} ${step.interaction}: ${reply.text}`;
      if (step.outcome.expect === "ok" && step.action === "list-removed") {
        // A user who does not hold the right of the interaction's kind is refused the list, which shows nothing either.
        if (step.outcome.absentFrom !== undefined) {
          const ids = reply.status === 200 ? (reply.body.items as Array<{ id: string }>).map((item) => item.id) : [];
          expect(reply.status, label).toBe(holdsRightOf(entry.seededUser, listedKind!) ? 200 : 403);
          expect(ids, label).not.toContain(step.interaction);
          continue;
        }
        expect(reply.status, label).toBe(200);
        expect((reply.body.items as Array<{ id: string }>).map((item) => item.id), label).toContain(step.interaction);
        continue;
      }
      expect(reply.status, label).toBe(STATUS_OF[step.outcome.expect]);
      if (step.outcome.expect === "bad_request") expect(reply.body.field, label).toBe(step.outcome.field);
    }
  }, 120_000);
});

describe("TS-25 a removed interaction is gone from every place for every user (SC-013)", () => {
  /** A new confirmed interaction by a creator, linked to a person, which the S&E Lead then soft deletes. */
  async function removedOne() {
    const owner = creators().find((candidate) => seededUsers().find((user) => user.hubUserId === candidate)!.scopes.includes("network"))!;
    const ownerToken = await system.tokenFor(owner);
    const person = externalPersonOf(owner);
    const subject = `Removed ${randomUUID().slice(0, 8)}`;
    const created = await interactionWrites.create(system, ownerToken, newInteractionBody(owner, { subject }));
    const id = String(created.body.id);
    expect((await interactionWrites.confirm(system, ownerToken, id, { version: String(created.body.version) })).status).toBe(200);
    const lead = holderOf("se_lead");
    const removed = await interactionWrites.remove(system, await system.tokenFor(lead), id, { removal: "soft-deleted" }, { version: storedVersionOf(system, id) });
    expect(removed.status, removed.text).toBe(200);
    return { id, subject, person: person.id, lead };
  }

  it("fr_035 its page is a 404 and it is on no timeline, record list or search, for every seeded user", async () => {
    system.records.reset();
    const target = await removedOne();
    for (const { hubUserId } of seededUsers()) {
      const token = await system.tokenFor(hubUserId);
      const page = await interactionWrites.get(system, token, target.id);
      // The page of a removed interaction is the page of one that does not exist, for this user: a user the hub gives no
      // access to at all gets 403 for both, everyone else the same 404 body.
      const missing = await interactionWrites.get(system, token, "00000000-0000-4000-8000-00000000dead");
      expect(page.status, `${hubUserId} page`).toBe(missing.status);
      expect([403, 404], `${hubUserId} page`).toContain(page.status);
      if (page.status === 404) expect(problemWithoutRequestId(page), `${hubUserId} page body`).toEqual(problemWithoutRequestId(missing));
      expect(await timelineIdsOf(system, token, target.person), `${hubUserId} timeline`).not.toContain(target.id);
      expect(await listedInteractionIds(system, token), `${hubUserId} list`).not.toContain(target.id);
    }
  }, 600_000);

  it("fr_035 restored by the holder of the same right it is back with its links, fields and people", async () => {
    system.records.reset();
    const target = await removedOne();
    const before = storedInteraction(system, target.id)!;
    const leadToken = await system.tokenFor(target.lead);
    const restored = await interactionWrites.restore(system, leadToken, target.id, { version: storedVersionOf(system, target.id) });
    expect(restored.status, restored.text).toBe(200);
    const page = await interactionWrites.get(system, leadToken, target.id);
    expect(page.status, page.text).toBe(200);
    expect(page.body.subject).toBe(target.subject);
    expect(page.body.people).toHaveLength(2);
    const after = storedInteraction(system, target.id)!;
    expect([after.state, after.removal ?? null]).toEqual(["active", null]);
    expect(after.subject).toBe(before.subject);
  }, 120_000);

  it("fr_035 the holder of the other kind's right is refused 403 and nothing changes; a second lead in scope may restore it", async () => {
    system.records.reset();
    const target = await removedOne();
    const versionBefore = storedVersionOf(system, target.id);
    const steward = await system.tokenFor(holderOf("data_steward"));
    const refused = await interactionWrites.restore(system, steward, target.id, { version: versionBefore });
    expect(refused.status, refused.text).toBe(403);
    expect(storedVersionOf(system, target.id)).toBe(versionBefore);
    const otherLead = seededUsers().find((user) => user.roles.includes("se_lead") && user.scopes.includes("network") && user.hubUserId !== target.lead);
    expect(otherLead, "TS-25 needs a second S&E Lead in the network scope").toBeDefined();
    const restored = await interactionWrites.restore(system, await system.tokenFor(otherLead!.hubUserId), target.id, { version: versionBefore });
    expect(restored.status, restored.text).toBe(200);
  }, 120_000);
});

describe("TS-25 an interaction is never hard deleted (BRU-10)", () => {
  it("fr_014 DELETE is 403 for every seeded user and the store is unchanged", async () => {
    system.records.reset();
    const owner = creators()[0];
    const created = await interactionWrites.create(system, await system.tokenFor(owner), newInteractionBody(owner));
    const id = String(created.body.id);
    const versionBefore = storedVersionOf(system, id);
    for (const { hubUserId } of seededUsers()) {
      const reply = await interactionWrites.hardDelete(system, await system.tokenFor(hubUserId), id);
      expect(reply.status, hubUserId).toBe(403);
    }
    expect(storedVersionOf(system, id)).toBe(versionBefore);
    expect(storedInteraction(system, id)).toBeDefined();
  }, 300_000);
});

describe("TS-13 kept replies are never given to anyone who may not make the change (P7)", () => {
  it("fr_035 a repeat of a removal and of a restore from another user is refused, gives no kept reply, and is logged", async () => {
    system.records.reset();
    const owner = creators().find((candidate) => seededUsers().find((user) => user.hubUserId === candidate)!.scopes.includes("network"))!;
    const ownerToken = await system.tokenFor(owner);
    const created = await interactionWrites.create(system, ownerToken, newInteractionBody(owner));
    const id = String(created.body.id);
    expect((await interactionWrites.confirm(system, ownerToken, id, { version: String(created.body.version) })).status).toBe(200);
    const lead = await system.tokenFor(holderOf("se_lead"));
    const other = await system.tokenFor(holderOf("data_steward"));

    const removeKey = randomUUID();
    const removed = await interactionWrites.remove(system, lead, id, { removal: "soft-deleted" }, { key: removeKey, version: storedVersionOf(system, id) });
    expect(removed.status, removed.text).toBe(200);
    const versionAfterRemove = storedVersionOf(system, id);
    let logBefore = system.records.accessLogRows().length;
    const repeatRemove = await interactionWrites.remove(system, other, id, { removal: "soft-deleted" }, { key: removeKey, version: storedVersionOf(system, id) });
    expect([403, 404]).toContain(repeatRemove.status);
    expect(repeatRemove.body.version).toBeUndefined();
    expect(system.records.accessLogRows().length).toBeGreaterThan(logBefore);
    expect(storeWrites(system, [repeatRemove.requestId])).toEqual([]);
    expect(storedVersionOf(system, id)).toBe(versionAfterRemove);

    const restoreKey = randomUUID();
    const restored = await interactionWrites.restore(system, lead, id, { key: restoreKey, version: storedVersionOf(system, id) });
    expect(restored.status, restored.text).toBe(200);
    // Removed again, so the repeat of the restore is judged on an interaction that is removed, as the first one was.
    const removedAgain = await interactionWrites.remove(system, lead, id, { removal: "soft-deleted" }, { version: storedVersionOf(system, id) });
    expect(removedAgain.status, removedAgain.text).toBe(200);
    const versionAfterRestore = storedVersionOf(system, id);
    logBefore = system.records.accessLogRows().length;
    const repeatRestore = await interactionWrites.restore(system, other, id, { key: restoreKey, version: storedVersionOf(system, id) });
    expect([403, 404]).toContain(repeatRestore.status);
    expect(repeatRestore.body.version).toBeUndefined();
    expect(system.records.accessLogRows().length).toBeGreaterThan(logBefore);
    expect(storeWrites(system, [repeatRestore.requestId])).toEqual([]);
    expect(storedVersionOf(system, id)).toBe(versionAfterRestore);
  }, 120_000);

  it("fr_035 a repeat of a removal from the same user after they lost the right is refused, gives no kept reply, and changes nothing", async () => {
    system.records.reset();
    const owner = creators().find((candidate) => seededUsers().find((user) => user.hubUserId === candidate)!.scopes.includes("network"))!;
    const ownerToken = await system.tokenFor(owner);
    const created = await interactionWrites.create(system, ownerToken, newInteractionBody(owner));
    const id = String(created.body.id);
    expect((await interactionWrites.confirm(system, ownerToken, id, { version: String(created.body.version) })).status).toBe(200);
    const leadId = holderOf("se_lead");
    const lead = await system.tokenFor(leadId);
    const key = randomUUID();
    const removed = await interactionWrites.remove(system, lead, id, { removal: "soft-deleted" }, { key, version: storedVersionOf(system, id) });
    expect(removed.status, removed.text).toBe(200);
    const versionAfter = storedVersionOf(system, id);
    // The lead loses the scope the interaction is in, the way a person's decision would take the right away.
    system.records.changeUserAccess(leadId, { scopes: [] });
    try {
      const logBefore = system.records.accessLogRows().length;
      const repeat = await interactionWrites.remove(system, lead, id, { removal: "soft-deleted" }, { key, version: versionAfter });
      expect([401, 403, 404]).toContain(repeat.status);
      expect(repeat.body.version).toBeUndefined();
      expect(system.records.accessLogRows().length).toBeGreaterThan(logBefore);
      expect(storeWrites(system, [repeat.requestId])).toEqual([]);
      expect(storedVersionOf(system, id)).toBe(versionAfter);
    } finally {
      system.records.reset();
    }
  }, 120_000);
});
