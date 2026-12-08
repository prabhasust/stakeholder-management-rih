// T021 (TS-11, TS-14; FR-013, FR-014, FR-019, FS-ACC-01 to FS-ACC-05, BRU-10, Q6): who may create and change an interaction,
// as the answer key says it for each seeded user. F-006 decides, so no role is named in the hub's code; this test names
// roles only to say who is expected to be refused.
// - A create or an update is answered as the key says (created, bad request naming a field, not allowed, ok).
// - A refused write leaves the store as it was (the row is read again past every rule).
// - A stale If-Match is 412 and the other change stays.
// - No role may hard delete an interaction (403, `never_deleted`); the interaction is still there.
// - Q6: with the narrower option B switched on, a Relationship Owner changes only interactions they own.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { setRelationshipOwnerInteractionRule } from "../../packages/access-model";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath, seedTable, userMayOpen } from "../support/register-doors";
import {
  bodyOfForm, interactionWrites, keyWrites, newInteractionBody, seededInteractionOfKey, storedInteraction, versionSeenBy, type KeyWrite,
} from "../support/interaction-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const STATUS_OF = { created: 201, ok: 200, not_allowed: 403, bad_request: 400, conflict: 412, not_found: 404 } as const;

const writesOf = (operation: string) => keyWrites().filter((write) => write.operation === operation);
const label = (write: KeyWrite) => `${write.caseId} ${write.seededUser} ${String(write.input.form)}`;

/** The change body of an update: the key gives plain field names; the text fields go under `fields`. */
function changeBodyOf(change: Record<string, unknown>): Record<string, unknown> {
  const { subject, occurredAt, ...texts } = change;
  return { ...(subject === undefined ? {} : { subject }), ...(occurredAt === undefined ? {} : { occurredAt }), ...(Object.keys(texts).length > 0 ? { fields: texts } : {}) };
}

describe("TS-11 create, as the key says it for each seeded user", () => {
  it("fr_013 every create the key lists is answered as the key says", async () => {
    const creates = writesOf("createInteraction");
    expect(creates.length).toBeGreaterThan(0);
    for (const write of creates) {
      const token = await system.tokenFor(write.seededUser);
      const reply = await interactionWrites.create(system, token, bodyOfForm(write.input, write.seededUser));
      const expected = STATUS_OF[write.outcome.expect as keyof typeof STATUS_OF];
      expect(reply.status, `${label(write)} ${reply.text}`).toBe(expected);
      if (write.outcome.expect === "bad_request") expect(reply.body.field, label(write)).toBe(write.outcome.field);
      if (write.outcome.expect === "created") expect(storedInteraction(system, String(reply.body.id))?.status, label(write)).toBe("draft");
    }
  }, 300_000);

  it("fr_013 users who may not create are refused 403 and nothing is written", async () => {
    const refusedUsers = seededUsers().filter((user) => user.roles.length > 0 && user.roles.every((role) => ["approver", "executive", "hub_administrator", "compliance_reviewer", "support_admin"].includes(role)));
    expect(refusedUsers.length).toBeGreaterThan(0);
    for (const user of refusedUsers) {
      const reply = await interactionWrites.create(system, await system.tokenFor(user.hubUserId), newInteractionBody(user.hubUserId));
      expect(reply.status, `${user.personaKey} ${reply.text}`).toBe(403);
    }
  }, 120_000);
});

describe("TS-14 update, as the key says it for each seeded user", () => {
  const target = () => seededInteractionOfKey("OWNED-STAKEHOLDER");

  it("fr_014 every update the key lists is answered as the key says, and a refused one leaves the row unchanged", async () => {
    const updates = writesOf("updateInteraction");
    expect(updates.length).toBeGreaterThan(0);
    for (const write of updates) {
      const before = storedInteraction(system, target().id)!;
      const reply = await interactionWrites.update(system, await system.tokenFor(write.seededUser), target().id, changeBodyOf(write.input.change as Record<string, unknown>), { version: await versionSeenBy(system, write.seededUser, target().id) });
      expect(reply.status, `${label(write)} ${reply.text}`).toBe(STATUS_OF[write.outcome.expect as keyof typeof STATUS_OF]);
      if (reply.status === 403) expect(storedInteraction(system, target().id), label(write)).toEqual(before);
      if (reply.status === 200) expect(storedInteraction(system, target().id)?.summary, label(write)).toBe((write.input.change as Record<string, unknown>).summary);
    }
  }, 120_000);

  it("fr_017 a stale If-Match is 412, and the other change stays", async () => {
    for (const write of writesOf("conflict")) {
      const before = storedInteraction(system, target().id)!;
      const reply = await interactionWrites.update(system, await system.tokenFor(write.seededUser), target().id, changeBodyOf(write.input.change as Record<string, unknown>), { version: "stale-version" });
      expect(reply.status, `${label(write)} ${reply.text}`).toBe(412);
      expect(storedInteraction(system, target().id)?.subject, label(write)).toBe(before.subject);
    }
  }, 60_000);

  it("fs_acc_04 an interaction outside the user's scope is the same 404 as a missing one, and is not changed", async () => {
    const retailOnly = seededInteractionOfKey("RETAIL-TARGET");
    const row = seedTable("srih_interactions").find((candidate) => candidate.id === retailOnly.id)!;
    const user = seededUsers().find((candidate) => candidate.roles.includes("engager") && !userMayOpen(candidate.hubUserId, row));
    expect(user, "a user who may not open the retail-facing interaction").toBeDefined();
    const before = storedInteraction(system, retailOnly.id)!;
    const token = await system.tokenFor(user!.hubUserId);
    const reply = await interactionWrites.update(system, token, retailOnly.id, { subject: "Changed" }, { version: String(before.version) });
    const missing = await interactionWrites.update(system, token, "00000000-0000-4000-8000-00000000dead", { subject: "Changed" }, { version: "1" });
    expect(reply.status).toBe(404);
    expect(reply.body).toEqual({ ...missing.body, requestId: reply.body.requestId });
    expect(storedInteraction(system, retailOnly.id)).toEqual(before);
  }, 60_000);

  it("fr_014 users who may not edit are refused 403 on an interaction they may open, and the row is unchanged", async () => {
    const row = seedTable("srih_interactions").find((candidate) => candidate.id === target().id)!;
    const users = seededUsers().filter((user) => user.roles.length > 0 && user.roles.every((role) => ["approver", "executive", "hub_administrator", "compliance_reviewer", "support_admin"].includes(role)) && userMayOpen(user.hubUserId, row));
    for (const user of users) {
      const before = storedInteraction(system, target().id)!;
      const reply = await interactionWrites.update(system, await system.tokenFor(user.hubUserId), target().id, { subject: "Changed by a role without the right" }, { version: await versionSeenBy(system, user.hubUserId, target().id) });
      expect(reply.status, `${user.personaKey} ${reply.text}`).toBe(403);
      expect(storedInteraction(system, target().id), user.personaKey).toEqual(before);
    }
  }, 120_000);
});

describe("TS-14 nobody deletes an interaction (BRU-10)", () => {
  it("fr_014 DELETE is 403 not_allowed for every role, and the interaction is still there", async () => {
    const soft = seededInteractionOfKey("SOFT-TARGET");
    for (const user of seededUsers().slice(0, 12)) {
      const reply = await interactionWrites.hardDelete(system, await system.tokenFor(user.hubUserId), soft.id);
      expect(reply.status, `${user.personaKey} ${reply.text}`).toBe(403);
      expect(reply.body.type).toBe("urn:srih:problem:not_allowed");
    }
    expect(storedInteraction(system, soft.id)).toBeDefined();
    const bad = await interactionWrites.hardDelete(system, await system.tokenFor(seededUsers()[0].hubUserId), "not-an-id");
    expect(bad.status).toBe(400);
  }, 120_000);
});

describe("TS-14 Q6 option B: a Relationship Owner changes only interactions they own", () => {
  it("fr_014 with the narrower rule on, the key's Relationship Owner is refused 403 on a colleague's interaction about a stakeholder they own, and the row is unchanged", async () => {
    const allowed = writesOf("updateInteraction").find((write) => write.outcome.expect === "ok");
    expect(allowed, "the key lists an update that is ok under option A").toBeDefined();
    const target = seededInteractionOfKey("OWNED-STAKEHOLDER");
    const restore = setRelationshipOwnerInteractionRule("own-only");
    try {
      const before = storedInteraction(system, target.id)!;
      const reply = await interactionWrites.update(system, await system.tokenFor(allowed!.seededUser), target.id, { subject: "Changed under option B" }, { version: await versionSeenBy(system, allowed!.seededUser, target.id) });
      expect(reply.status, reply.text).toBe(403);
      expect(storedInteraction(system, target.id)).toEqual(before);
    } finally {
      restore();
    }
  }, 60_000);
});
