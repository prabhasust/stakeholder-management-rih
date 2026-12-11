// F-035 T027 (TS-04; FR-008, FR-011, SC-005, NFR-RF-01, FS-ACC-03, FS-ACC-04): what a user may not open never reaches them through
// any F-035 read door. For each seeded user the answer key names a `neverSeen` set (record ids, planted canary phrases, opinion
// field names and texts); the doors are swept with the widest questions and none of it may appear. A direct link to a hidden
// record's activity or social state gives the same 404 body as a random id's. The surfaces are in ACTIVITY_SURFACES and each
// names a test file that exists.
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { ACTIVITY_BASE, activityKey, allFeedPages } from "../support/activity-doors";
import { sweepProfilePath } from "../support/register-doors";
import { ACTIVITY_SURFACES } from "./ring-fencing-surfaces";

// Each user's sweep asks several doors, and a started system answers them in a few seconds a user.
vi.setConfig({ testTimeout: 300_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const KINDS = ["people", "organisations", "issues", "commitments"] as const;
const FILTERS = ["all", "followed", "owned", "mentioned"] as const;

/** The key's `neverSeen` of each seeded user, joined across that user's cases. */
function neverSeenByUser(): Map<string, { records: Set<string>; canaries: Set<string>; texts: Set<string>; fieldNames: Set<string> }> {
  const byUser = new Map<string, { records: Set<string>; canaries: Set<string>; texts: Set<string>; fieldNames: Set<string> }>();
  for (const entry of activityKey().entries) {
    const wanted = entry.expected.neverSeen;
    if (!wanted) continue;
    const held = byUser.get(entry.seededUser) ?? { records: new Set(), canaries: new Set(), texts: new Set(), fieldNames: new Set() };
    for (const id of wanted.records ?? []) held.records.add(id);
    for (const phrase of wanted.canaries ?? []) held.canaries.add(phrase);
    for (const text of wanted.texts ?? []) held.texts.add(text);
    for (const name of wanted.fieldNames ?? []) held.fieldNames.add(name);
    byUser.set(entry.seededUser, held);
  }
  return byUser;
}

/** Every reply an F-035 read door can give a user, asked with the widest questions: the whole feed under each filter, the follows, the picker. */
async function everyReadReply(user: string): Promise<DoorReply[]> {
  const token = await system.tokenFor(user);
  const feeds = (await Promise.all(FILTERS.map((filter) => allFeedPages(system, user, filter, 100)))).flat();
  return [
    ...feeds,
    await callBackend(system, token, "GET", `${ACTIVITY_BASE}/following?pageSize=100`),
    ...(await Promise.all(["an", "er", "on", "ar"].map((q) => callBackend(system, token, "GET", `${ACTIVITY_BASE}/colleagues?q=${q}`)))),
  ];
}

/** A body without the two values that differ by request. */
const sameBody = (reply: DoorReply): string => JSON.stringify({ ...reply.body, requestId: undefined, instance: undefined });

describe("TS-04 the activity doors keep to what the user may open", () => {
  it("nfr_rf_01 the key names users with something to hide, so the sweep has work to do", () => {
    const held = [...neverSeenByUser().values()];
    expect(held.length).toBeGreaterThan(0);
    expect(held.some((one) => one.canaries.size > 0)).toBe(true);
    expect(held.some((one) => one.records.size > 0)).toBe(true);
  });

  it("fs_acc_03 no record id, canary phrase, opinion text or opinion field name of the key's `neverSeen` reaches the user through any read door", async () => {
    for (const [user, hidden] of neverSeenByUser()) {
      const replies = await everyReadReply(user);
      for (const reply of replies) {
        expect(reply.status, `${user} ${reply.text.slice(0, 200)}`).toBeLessThan(500);
        for (const id of hidden.records) expect(reply.text, `${user} sees record ${id}`).not.toContain(id);
        for (const phrase of hidden.canaries) expect(reply.text, `${user} sees ${phrase}`).not.toContain(phrase);
        for (const text of hidden.texts) expect(reply.text, `${user} sees an opinion text`).not.toContain(text);
        for (const name of hidden.fieldNames) expect(reply.text, `${user} sees the field name ${name}`).not.toContain(`"${name}"`);
      }
    }
  });

  it("fs_acc_04 a direct link to a hidden record's activity, follow state, follow, mention or item mark is the same 404 body as a random id's", async () => {
    for (const [user, hidden] of neverSeenByUser()) {
      const token = await system.tokenFor(user);
      // The key's list holds every record the user's feed must not show, and a user may open some of those (a draft's person, say).
      // Only a record this user cannot open under any kind is a hidden record: for it every door must answer as for a random id.
      const hiddenIds: string[] = [];
      for (const id of hidden.records) {
        const opens = await Promise.all(KINDS.map((kind) => callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/${kind}/${id}/social`)));
        if (opens.every((reply) => reply.status === 404)) hiddenIds.push(id);
      }
      for (const id of hiddenIds.slice(0, 3)) {
        for (const kind of KINDS) {
          const random = randomUUID();
          const asked = [
            [await callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/${kind}/${id}`), await callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/${kind}/${random}`)],
            [await callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/${kind}/${id}/social`), await callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/${kind}/${random}/social`)],
            [
              await callBackend(system, token, "POST", `${ACTIVITY_BASE}/records/${kind}/${id}/mentions`, { body: { colleagues: [randomUUID()] }, headers: { "idempotency-key": randomUUID() } }),
              await callBackend(system, token, "POST", `${ACTIVITY_BASE}/records/${kind}/${random}/mentions`, { body: { colleagues: [randomUUID()] }, headers: { "idempotency-key": randomUUID() } }),
            ],
          ];
          for (const [hiddenReply, randomReply] of asked) {
            // A record of another kind is a 404 too; a record of this kind the user may not open must not differ from it.
            expect(hiddenReply.status, `${user} ${kind} ${id}`).toBe(randomReply.status);
            expect(sameBody(hiddenReply), `${user} ${kind} ${id}`).toBe(sameBody(randomReply));
          }
        }
        const marks = await Promise.all(["change", "commitment-change", "overdue", "mention"].map((itemKind) =>
          callBackend(system, token, "PUT", `${ACTIVITY_BASE}/items/${itemKind}/${id}/noted`, { headers: { "idempotency-key": randomUUID() } })));
        const randoms = await Promise.all(["change", "commitment-change", "overdue", "mention"].map((itemKind) =>
          callBackend(system, token, "PUT", `${ACTIVITY_BASE}/items/${itemKind}/${randomUUID()}/noted`, { headers: { "idempotency-key": randomUUID() } })));
        marks.forEach((reply, index) => expect(sameBody(reply), `${user} item ${id}`).toBe(sameBody(randoms[index])));
        const follows = await Promise.all(["people", "organisations", "issues"].map((kind) =>
          callBackend(system, token, "PUT", `${ACTIVITY_BASE}/records/${kind}/${id}/follow`, { headers: { "idempotency-key": randomUUID() } })));
        const followRandoms = await Promise.all(["people", "organisations", "issues"].map((kind) =>
          callBackend(system, token, "PUT", `${ACTIVITY_BASE}/records/${kind}/${randomUUID()}/follow`, { headers: { "idempotency-key": randomUUID() } })));
        follows.forEach((reply, index) => expect(sameBody(reply), `${user} follow ${id}`).toBe(sameBody(followRandoms[index])));
      }
    }
  });

  it("fs_acc_04 at least one user has a record the key hides that no kind opens, so the direct-link check has work to do", async () => {
    let found = 0;
    for (const [user, hidden] of neverSeenByUser()) {
      const token = await system.tokenFor(user);
      for (const id of [...hidden.records].slice(0, 6)) {
        const opens = await Promise.all(KINDS.map((kind) => callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/${kind}/${id}/social`)));
        if (opens.every((reply) => reply.status === 404)) found += 1;
      }
    }
    expect(found).toBeGreaterThan(0);
  });

  it("fr_008 a hidden record leaves no short page: every page but the last is full, for every filter", async () => {
    for (const user of neverSeenByUser().keys()) {
      for (const filter of FILTERS) {
        const pages = await allFeedPages(system, user, filter, 5);
        pages.forEach((page, index) => {
          expect(page.status).toBe(200);
          if (index < pages.length - 1) expect(page.body.items, `${user} ${filter} page ${index + 1}`).toHaveLength(5);
        });
      }
    }
  });

  it("nfr_rf_01 the F-035 surfaces are listed with a test file that exists, one for each door's access probe", () => {
    expect(ACTIVITY_SURFACES.map((surface) => surface.id).sort()).toEqual(
      ["activity-colleagues", "activity-feed", "activity-following", "activity-mention", "activity-noted", "activity-record", "activity-social"]);
    for (const surface of ACTIVITY_SURFACES) {
      expect(surface.builtBy).toBe("F-035");
      expect(existsSync(surface.checkedBy.split(" ")[0]), `${surface.id}: ${surface.checkedBy}`).toBe(true);
    }
  });
});
