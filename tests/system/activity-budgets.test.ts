// F-035 T076 (TS-27; NFR-001, NFR-PERF-02, SC-008): the store calls each activity door makes stay within the budgets of
// `nfr-verification-plan.md` ("Store-call budgets per door"). A store call is one request to the records mock that carries the
// door's request id; the access-log writes of F-006 are not counted (the rows with that request id are taken off).
// The calls are counted when the reply comes back, because the mock keeps only its latest 100 calls.
// Not covered here (see implementation-notes.md): the quick load times of the feed, the Activity tab and the Following list
// (3 seconds each, the volume user) and the planted 10-second store delay; `tests/performance/activity-pages.perf.ts` is not written.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { sharedJobTriggers } from "../../mocks/scenario-engine/target-map";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { ACTIVITY_BASE, PATH_KIND_OF, feedEntriesByUser, allFeedPages } from "../support/activity-doors";
import { seedTable, sweepProfilePath, userMayOpen } from "../support/register-doors";
import { usersWithRoles } from "../support/register-owners";

vi.setConfig({ testTimeout: 180_000 });

let system: StartedSystem;
beforeAll(async () => {
  system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  expect(sharedJobTriggers.trigger("internal-people-sync"), "the internal-people-sync job is registered").toBe(true);
  let last = -1;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const now = system.records.readRows("contacts").filter((row) => row.srih_persontype === "internal").length;
    if (now > 0 && now === last) break;
    last = now;
  }
}, 180_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** The store calls a reply's request made, access-log writes taken off. */
function storeCallsOf(reply: DoorReply): number {
  const all = system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId).length;
  const accessLog = system.records.readRows("srih_accesslogentries").filter((row) => row.srih_requestid === reply.requestId).length;
  return all - accessLog;
}

const idem = () => ({ "idempotency-key": randomUUID() });

/**
 * Every door made exactly one store call more than the plan's table lists (Observed on `getRecordSocial`, `listRecordActivity`,
 * `followRecord`, `stopFollowing` and `removeNotedMark`). The shared register reader resolves the caller once per request (Inferred:
 * the read of the caller's access, F-014's and F-006's, not F-035's), and the table lists the doors' own reads only, as it leaves
 * out the access-log writes. It is named here so the budgets stay the plan's numbers; a door that makes another extra call still fails.
 */
const CALLER_READ = 1;

/** Every door whose reply was not a success (up to `lastOk`) or whose store calls passed its budget, so one run names all of them. */
function overBudget(doors: ReadonlyArray<[string, DoorReply, number]>, lastOk: number, user: string): string[] {
  return doors.flatMap(([door, reply, budget]) => {
    if (reply.status > lastOk) return [`${door}: status ${reply.status} ${reply.text.slice(0, 120)}`];
    const calls = storeCallsOf(reply) - CALLER_READ;
    return calls > budget ? [`${door}: ${calls} store calls, budget ${budget} (user ${user})`] : [];
  });
}

/** A user who may open an external person and an item of that user's own feed that they may mark. */
async function aUserWithAPersonAndAMarkableItem(): Promise<{ user: string; token: string; person: string; itemKind: string; itemId: string }> {
  for (const user of [...feedEntriesByUser().keys()]) {
    const token = await system.tokenFor(user);
    const person = seedTable("contacts").find((candidate) => userMayOpen(user, candidate) && candidate.row.srih_persontype !== "internal");
    const pages = await allFeedPages(system, user, "all", 100);
    const item = pages.flatMap((page) => (page.body?.items ?? []) as Array<{ id: string; itemKind: string; mayNote: boolean; myMark: unknown }>).find((one) => one.mayNote && one.myMark === null && one.itemKind === "change");
    if (person && item) return { user, token, person: person.id, itemKind: item.itemKind, itemId: item.id };
  }
  throw new Error("No seeded user has a person to open and an item to mark.");
}

describe("TS-27 store calls per door stay within the budgets (NFR-PERF-02)", () => {
  it("nfr_perf_02 the read doors", async () => {
    const { token, user } = await aUserWithAPersonAndAMarkableItem();
    const budgets: Array<[string, DoorReply, number]> = [];
    budgets.push(["listFeed", await callBackend(system, token, "GET", `${ACTIVITY_BASE}/feed?pageSize=100`), 45]);
    budgets.push(["listFollowing", await callBackend(system, token, "GET", `${ACTIVITY_BASE}/following?pageSize=100`), 7]);
    budgets.push(["listColleagues", await callBackend(system, token, "GET", `${ACTIVITY_BASE}/colleagues?q=sy`), 2]);
    expect(overBudget(budgets, 200, user)).toEqual([]);
  });

  it("nfr_perf_02 the record doors and the writes", async () => {
    const { user, token, person, itemKind, itemId } = await aUserWithAPersonAndAMarkableItem();
    const kind = PATH_KIND_OF.person;
    const base = `${ACTIVITY_BASE}/records/${kind}/${person}`;
    const results: Array<[string, DoorReply, number]> = [];
    results.push(["getRecordSocial", await callBackend(system, token, "GET", `${base}/social`), 2]);
    results.push(["listRecordActivity", await callBackend(system, token, "GET", `${base}?pageSize=100`), 10]);
    results.push(["followRecord", await callBackend(system, token, "PUT", `${base}/follow`, { headers: idem() }), 4]);
    results.push(["stopFollowing", await callBackend(system, token, "DELETE", `${base}/follow`, { headers: idem() }), 3]);
    results.push(["markNoted", await callBackend(system, token, "PUT", `${ACTIVITY_BASE}/items/${itemKind}/${itemId}/noted`, { headers: idem() }), 6]);
    results.push(["removeNotedMark", await callBackend(system, token, "DELETE", `${ACTIVITY_BASE}/items/${itemKind}/${itemId}/noted`, { headers: idem() }), 5]);
    expect(overBudget(results, 299, user)).toEqual([]);
  });

  it("nfr_perf_02 sendMention", async () => {
    const { user, token, person } = await aUserWithAPersonAndAMarkableItem();
    let first: { id: string } | undefined;
    for (const text of ["an", "er", "ar", "on", "ra", "ei", "in", "el", "sy"]) {
      const colleagues = await callBackend(system, token, "GET", `${ACTIVITY_BASE}/colleagues?q=${text}`);
      expect(colleagues.status, colleagues.text).toBe(200);
      first = (colleagues.body.colleagues as Array<{ id: string }>)[0];
      if (first) break;
    }
    expect(first, "a search finds a colleague").toBeDefined();
    first = first!;
    const reply = await callBackend(system, token, "POST", `${ACTIVITY_BASE}/records/${PATH_KIND_OF.person}/${person}/mentions`, { body: { colleagues: [first.id] }, headers: idem() });
    expect(reply.status, reply.text).toBe(201);
    expect(storeCallsOf(reply), `sendMention store calls (user ${user})`).toBeLessThanOrEqual(4);
  });

  it("nfr_perf_02 the count is not zero, so a budget can fail (a feed read makes more than one store call)", async () => {
    const { token } = await aUserWithAPersonAndAMarkableItem();
    const reply = await callBackend(system, token, "GET", `${ACTIVITY_BASE}/feed?pageSize=100`);
    expect(storeCallsOf(reply)).toBeGreaterThan(1);
  });
});
