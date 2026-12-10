// T021 (TS-13; FR-017, FR-019, SIM-CON-04, BRU-13, P7): one change per user action.
// - The same Idempotency-Key twice, also at the same moment, makes one interaction and one set of links.
// - A stale If-Match is 412 and the other change is kept.
// - The change log holds who and when (F-006's access log: one entry for the create).
// - Kept replies (P7): a repeat of a create or an update with the same key (a) from a different user, and (b) from the same
//   user after losing the right, is refused 403 or 404, returns no kept reply, writes an access-log entry and leaves the
//   store unchanged. The confirm door's part of this case is run with the confirm task.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { storeWrites } from "../support/register-writes";
import { setRelationshipOwnerInteractionRule } from "../../packages/access-model";
import {
  creators, interactionWrites, keyWrites, newInteractionBody, nonCreators, seededInteractionOfKey, storedInteraction, storedLinksOf, versionSeenBy,
} from "../support/interaction-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const aCreator = () => creators()[0];

describe("TS-13 one interaction for one Idempotency-Key", () => {
  it("fr_017 sent twice with one key, the repeat gets the first reply and one interaction with one set of links exists", async () => {
    const user = aCreator();
    const token = await system.tokenFor(user);
    const key = randomUUID();
    const body = newInteractionBody(user);
    const first = await interactionWrites.create(system, token, body, { key });
    const repeat = await interactionWrites.create(system, token, body, { key });
    expect([first.status, repeat.status], first.text).toEqual([201, 201]);
    expect(repeat.body.id).toBe(first.body.id);
    expect(storeWrites(system, [first.requestId, repeat.requestId])).toHaveLength(1);
    expect(storedLinksOf(system, String(first.body.id))).toHaveLength(2);
  }, 60_000);

  it("fr_017 sent at the same moment with one key, one interaction is made", async () => {
    const user = aCreator();
    const token = await system.tokenFor(user);
    const key = randomUUID();
    const body = newInteractionBody(user);
    const [first, second] = await Promise.all([interactionWrites.create(system, token, body, { key }), interactionWrites.create(system, token, body, { key })]);
    expect(first.body.id).toBe(second.body.id);
    expect(storeWrites(system, [first.requestId, second.requestId])).toHaveLength(1);
  }, 60_000);

  it("fr_017 a create with no Idempotency-Key, or one that is not a uuid, is 400 naming it before any store call", async () => {
    const user = aCreator();
    const token = await system.tokenFor(user);
    for (const key of [null, "not-a-key"]) {
      const reply = await interactionWrites.create(system, token, newInteractionBody(user), { key });
      expect([reply.status, reply.body.field]).toEqual([400, "Idempotency-Key"]);
      expect(storeWrites(system, [reply.requestId])).toEqual([]);
    }
  });

  it("fr_019 an update with no If-Match is 400 naming it; a stale one is 412 and the other change stays", async () => {
    const user = aCreator();
    const token = await system.tokenFor(user);
    const created = await interactionWrites.create(system, token, newInteractionBody(user));
    const id = String(created.body.id);
    const noVersion = await interactionWrites.update(system, token, id, { subject: "Changed" });
    expect([noVersion.status, noVersion.body.field]).toEqual([400, "If-Match"]);
    const first = await interactionWrites.update(system, token, id, { subject: "First change" }, { version: String(created.body.version) });
    expect(first.status, first.text).toBe(200);
    const stale = await interactionWrites.update(system, token, id, { subject: "Second change" }, { version: String(created.body.version) });
    expect(stale.status, stale.text).toBe(412);
    expect(storedInteraction(system, id)?.subject).toBe("First change");
  }, 60_000);
});

describe("TS-13 kept replies are never given to anyone who may not make the change (P7)", () => {
  it("fr_017 a repeat of a create from another user who may not create is 403, gives no kept reply and writes an access-log entry", async () => {
    const creator = aCreator();
    const other = nonCreators()[0];
    const key = randomUUID();
    const first = await interactionWrites.create(system, await system.tokenFor(creator), newInteractionBody(creator), { key });
    expect(first.status, first.text).toBe(201);
    const logBefore = system.records.accessLogRows().length;
    const repeat = await interactionWrites.create(system, await system.tokenFor(other), newInteractionBody(other), { key });
    expect(repeat.status).toBe(403);
    expect(repeat.body.id).toBeUndefined();
    expect(system.records.accessLogRows().length).toBeGreaterThan(logBefore);
    expect(storeWrites(system, [repeat.requestId])).toEqual([]);
  }, 60_000);

  it("fr_017 a repeat of an update from another user is 403 or 404, gives no kept reply, and the row is as the first change left it", async () => {
    const owner = aCreator();
    const token = await system.tokenFor(owner);
    const created = await interactionWrites.create(system, token, newInteractionBody(owner));
    const id = String(created.body.id);
    const key = randomUUID();
    const first = await interactionWrites.update(system, token, id, { subject: "By the owner" }, { key, version: String(created.body.version) });
    expect(first.status, first.text).toBe(200);
    const other = creators().find((candidate) => candidate !== owner)!;
    const logBefore = system.records.accessLogRows().length;
    const repeat = await interactionWrites.update(system, await system.tokenFor(other), id, { subject: "By someone else" }, { key, version: String(first.body.version) });
    // Another user's draft is missing to them (FR-020).
    expect([403, 404]).toContain(repeat.status);
    expect(repeat.body.version).toBeUndefined();
    expect(system.records.accessLogRows().length).toBeGreaterThan(logBefore);
    expect(storedInteraction(system, id)?.subject).toBe("By the owner");
  }, 60_000);

  it("fr_017 a repeat from the same user after they lost the right is refused, gives no kept reply, and writes nothing", async () => {
    // The right is lost through F-006's rule, the way a person's decision would take it: the Relationship Owner of the
    // key may change the interaction under Q6 option A, and under the narrower option B no longer may. The decision is
    // made again on the repeat, before any kept reply is looked at.
    const allowed = keyWrites().find((write) => write.operation === "updateInteraction" && write.outcome.expect === "ok")!;
    const target = seededInteractionOfKey("OWNED-STAKEHOLDER").id;
    const token = await system.tokenFor(allowed.seededUser);
    const key = randomUUID();
    const first = await interactionWrites.update(system, token, target, { subject: "Changed once" }, { key, version: await versionSeenBy(system, allowed.seededUser, target) });
    expect(first.status, first.text).toBe(200);
    const restore = setRelationshipOwnerInteractionRule("own-only");
    try {
      const logBefore = system.records.accessLogRows().length;
      const repeat = await interactionWrites.update(system, token, target, { subject: "Changed once" }, { key, version: String(first.body.version) });
      expect([401, 403, 404]).toContain(repeat.status);
      expect(repeat.body.version).toBeUndefined();
      expect(system.records.accessLogRows().length).toBeGreaterThan(logBefore);
      expect(storeWrites(system, [repeat.requestId])).toEqual([]);
    } finally {
      restore();
    }
  }, 60_000);
});
