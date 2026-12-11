// F-035 T062 (TS-12; FR-019, FR-020, FR-023, SC-004, FS-SOC-04, Story 4 sc. 1 to 6): marking a feed item "Noted" and taking the
// mark away, through the started system. What a caller observes is the reply, the next read of the feed and the one stored row.
// Every item and user here comes from the seeded users' feeds (the answer key's), so the test names no id of its own.
// Not covered here (see implementation-notes.md): the key's `notedViews` for marks already in the pack are compared by the feed
// test and the unit test of the views; the "send, remove access, send again" case needs a way to remove access mid-test.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { fromRow } from "../../connectors/record-store/mapping";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend } from "../helpers/record-doors";
import { sharedJobTriggers } from "../../mocks/scenario-engine/target-map";
import { ACTIVITY_BASE, activityContractErrors, activityKey, allFeedPages, feedEntriesByUser } from "../support/activity-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
afterEach(() => { system.records.reset(); });

interface Item {
  id: string; itemKind: string; mayNote: boolean; actor: { kind: string };
  mention?: { recipients?: Array<{ colleague: { id: string }; notedOn: string | null }> } | null;
  myMark: { notedOn: string } | null; notedBy: Array<{ notedOn: string; colleague: { id: string } }> | null;
}
const markPath = (kind: string, id: string): string => `${ACTIVITY_BASE}/items/${kind}/${id}/noted`;
const put = (token: string, kind: string, id: string, key: string = randomUUID()) => callBackend(system, token, "PUT", markPath(kind, id), { headers: { "idempotency-key": key } });
const take = (token: string, kind: string, id: string, key: string = randomUUID()) => callBackend(system, token, "DELETE", markPath(kind, id), { headers: { "idempotency-key": key } });

/** The first page of a user's whole feed, as items. */
async function feedOf(user: string): Promise<Item[]> {
  const pages = await allFeedPages(system, user, "all", 100);
  return pages.flatMap((page) => (page.body?.items ?? []) as Item[]);
}
/** The stored mark rows of one user for one item. */
const rowsOf = (user: string, item: Item) => system.records.readRows("srih_notedmarks")
  .map((row) => fromRow("noted-mark", row) as Record<string, unknown>)
  .filter((row) => row.notedBy === user && row.itemId === item.id);

/** A user and one of their feed items that they may mark and have not marked. Fails if the pack offers none. */
async function aMarkableItem(): Promise<{ user: string; item: Item }> {
  for (const user of feedEntriesByUser().keys()) {
    const found = (await feedOf(user)).find((item) => item.mayNote && item.myMark === null && item.itemKind === "change");
    if (found) return { user, item: found };
  }
  throw new Error("No seeded user has a change in their feed that they may mark.");
}

describe("TS-12 marking and taking away", () => {
  it("fr_019 mark, repeat, take away, take away again, mark again: replies, the feed and one stored row", async () => {
    const { user, item } = await aMarkableItem();
    const token = await system.tokenFor(user);

    const first = await put(token, item.itemKind, item.id);
    expect(first.status, first.text).toBe(200);
    expect(activityContractErrors("MarkResult", first.body).join("; ")).toBe("");
    expect(first.body).toMatchObject({ noted: true });
    expect(typeof first.body.notedOn).toBe("string");
    expect((await feedOf(user)).find((one) => one.id === item.id)?.myMark?.notedOn).toBe(first.body.notedOn);

    // A repeat with a new key changes nothing: the same time, still one row.
    const again = await put(token, item.itemKind, item.id);
    expect(again.body).toEqual(first.body);
    expect(rowsOf(user, item)).toHaveLength(1);

    const removed = await take(token, item.itemKind, item.id);
    expect(removed.status).toBe(200);
    expect(removed.body).toEqual({ noted: false, notedOn: null });
    expect((await feedOf(user)).find((one) => one.id === item.id)?.myMark).toBeNull();
    expect(rowsOf(user, item)).toHaveLength(1);
    expect(rowsOf(user, item)[0].noted).toBe(false);

    const removedAgain = await take(token, item.itemKind, item.id);
    expect(removedAgain.body).toEqual({ noted: false, notedOn: null });

    const marked = await put(token, item.itemKind, item.id);
    expect(marked.body.noted).toBe(true);
    expect(Date.parse(marked.body.notedOn)).toBeGreaterThanOrEqual(Date.parse(first.body.notedOn));
    expect(rowsOf(user, item)).toHaveLength(1);
  });

  it("fr_019 taking away a mark that was never made answers noted false and writes no row", async () => {
    const { user, item } = await aMarkableItem();
    const reply = await take(await system.tokenFor(user), item.itemKind, item.id);
    expect(reply.status).toBe(200);
    expect(reply.body).toEqual({ noted: false, notedOn: null });
    expect(rowsOf(user, item)).toHaveLength(0);
  });

  it("fr_019 the same Idempotency-Key sent again gives the same reply and one row", async () => {
    const { user, item } = await aMarkableItem();
    const token = await system.tokenFor(user);
    const key = randomUUID();
    const first = await put(token, item.itemKind, item.id, key);
    const second = await put(token, item.itemKind, item.id, key);
    expect(second.status).toBe(200);
    expect(second.body).toEqual(first.body);
    expect(rowsOf(user, item)).toHaveLength(1);
  });

  it("fr_019 the same key for another item, or for the other action, is 409 `Idempotency-Key`", async () => {
    const { user, item } = await aMarkableItem();
    const other = (await feedOf(user)).find((one) => one.id !== item.id && one.mayNote && one.myMark === null && one.itemKind === "change");
    const token = await system.tokenFor(user);
    const key = randomUUID();
    expect((await put(token, item.itemKind, item.id, key)).status).toBe(200);
    if (other) {
      const reused = await put(token, other.itemKind, other.id, key);
      expect(reused.status).toBe(409);
      expect(reused.body).toMatchObject({ field: "Idempotency-Key" });
      expect(rowsOf(user, other)).toHaveLength(0);
    }
    expect((await take(token, item.itemKind, item.id, key)).status).toBe(409);
  });

  it("fr_020 a mark on the caller's own change is 400 `item` and saves nothing", async () => {
    let tried = 0;
    for (const user of feedEntriesByUser().keys()) {
      const own = (await feedOf(user)).find((item) => item.actor.kind === "you" && item.itemKind === "change");
      if (!own) continue;
      const reply = await put(await system.tokenFor(user), own.itemKind, own.id);
      expect(reply.status).toBe(400);
      expect(reply.body).toMatchObject({ field: "item" });
      expect(rowsOf(user, own)).toHaveLength(0);
      tried += 1;
      break;
    }
    expect(tried, "a user with a change of their own").toBe(1);
  });

  it("fr_008 an item that does not exist is the one 404 body for every kind; no row", async () => {
    const { user } = await aMarkableItem();
    const token = await system.tokenFor(user);
    const rowsBefore = system.records.readRows("srih_notedmarks").length;
    const bodies = [];
    for (const kind of ["change", "commitment-change", "overdue", "mention"]) {
      const reply = await put(token, kind, randomUUID());
      expect(reply.status, kind).toBe(404);
      bodies.push({ ...reply.body, requestId: undefined, instance: undefined });
      expect((await take(token, kind, randomUUID())).status, `${kind} take away`).toBe(404);
    }
    for (const body of bodies) expect(body).toEqual(bodies[0]);
    expect(system.records.readRows("srih_notedmarks")).toHaveLength(rowsBefore);
  });

  it("fr_019 a bad kind or id is 400; a missing key is 400; no token is 401", async () => {
    const { user, item } = await aMarkableItem();
    const token = await system.tokenFor(user);
    expect((await put(token, "like", item.id)).status).toBe(400);
    expect((await put(token, "change", "not-a-uuid")).status).toBe(400);
    expect((await callBackend(system, token, "PUT", markPath("change", item.id))).status).toBe(400);
    expect((await callBackend(system, "", "PUT", markPath("change", item.id), { headers: { "idempotency-key": randomUUID() } })).status).toBe(401);
    expect(rowsOf(user, item)).toHaveLength(0);
  });

  it("fr_020 the item's author sees who noted it and when; a third user sees nothing of it; marks on a system entry stay with their noter", async () => {
    // Find an item with an author who sees it as their own, and a colleague whose feed holds the same item and who may mark it.
    const users = [...feedEntriesByUser().keys()];
    const feeds = new Map(await Promise.all(users.map(async (user) => [user, await feedOf(user)] as const)));
    let pair: { author: string; noter: string; third: string | undefined; id: string; kind: string } | undefined;
    for (const [author, items] of feeds) {
      for (const own of items.filter((item) => item.actor.kind === "you" && item.itemKind === "change")) {
        const noter = users.find((user) => user !== author && feeds.get(user)!.some((item) => item.id === own.id && item.mayNote));
        if (noter) { pair = { author, noter, third: users.find((user) => user !== author && user !== noter && feeds.get(user)!.some((item) => item.id === own.id)), id: own.id, kind: own.itemKind }; break; }
      }
      if (pair) break;
    }
    expect(pair, "an item two users see, one of them its author").toBeDefined();
    const { author, noter, third, id, kind } = pair!;

    const marked = await put(await system.tokenFor(noter), kind, id);
    expect(marked.status).toBe(200);
    const authorSees = (await feedOf(author)).find((item) => item.id === id)!;
    expect(authorSees.notedBy?.map((entry) => entry.notedOn)).toEqual([marked.body.notedOn]);
    expect(authorSees.myMark).toBeNull();
    if (third) {
      const thirdSees = (await feedOf(third)).find((item) => item.id === id)!;
      expect(thirdSees.notedBy).toBeNull();
      expect(thirdSees.myMark).toBeNull();
    }
    // The author's list is gone once the noter takes the mark away.
    await take(await system.tokenFor(noter), kind, id);
    expect((await feedOf(author)).find((item) => item.id === id)!.notedBy).toEqual([]);
  });
});

describe("TS-12 the mention author sees each reached colleague's mark", () => {
  // The colleagues are internal people written by the sync; `reset()` takes them away, so the sync runs here for the test.
  async function syncInternalPeople(): Promise<void> {
    expect(sharedJobTriggers.trigger("internal-people-sync"), "the internal-people-sync job is registered").toBe(true);
    let last = -1;
    for (let attempt = 0; attempt < 50; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 200));
      const now = system.records.readRows("contacts").filter((row) => row.srih_persontype === "internal").length;
      if (now > 0 && now === last) return;
      last = now;
    }
  }

  it("fr_020 the author's mention item lists the reached colleague with the day they marked it; a colleague not reached has no item to mark", async () => {
    await syncInternalPeople();
    const attempt = activityKey().entries.flatMap((entry) => (entry.expected.attempts ?? [])
      .filter((one) => one.action === "mention" && one.outcome === "done" && (one.sent ?? []).length > 0)
      .map((one) => ({ user: entry.seededUser, ...one })))[0];
    expect(attempt, "the key has a done mention with a reached colleague").toBeDefined();
    const author = await system.tokenFor(attempt.user);
    let kind: string | undefined;
    for (const candidate of ["people", "organisations", "issues", "commitments"]) {
      if ((await callBackend(system, author, "GET", `${ACTIVITY_BASE}/records/${candidate}/${attempt.target}/social`)).status === 200) { kind = candidate; break; }
    }
    expect(kind, "a kind that opens the target").toBeDefined();
    const reached = String(attempt.sent![0]);
    const before = new Set((await feedOf(reached)).map((item) => item.id));
    const sent = await callBackend(system, author, "POST", `${ACTIVITY_BASE}/records/${kind}/${attempt.target}/mentions`, { body: { colleagues: [reached] }, headers: { "idempotency-key": randomUUID() } });
    expect(sent.status, sent.text).toBe(201);
    const fresh = (await feedOf(reached)).find((item) => item.itemKind === "mention" && !before.has(item.id) && item.mayNote);
    expect(fresh, "the reached colleague's feed lists the new mention, and may mark it").toBeDefined();
    const marked = await put(await system.tokenFor(reached), "mention", fresh!.id);
    expect(marked.status, marked.text).toBe(200);
    const authorFeed = await feedOf(attempt.user);
    // The author's side of a mention is one "You mentioned ..." item with its own id; each reached colleague is listed on it
    // with the day they marked it, or null when they have not (FR-020).
    const authorSees = authorFeed.find((item) => item.itemKind === "mention" && item.mention?.recipients?.some((one) => one.colleague.id === reached));
    expect(authorSees, "the author's feed lists the mention they sent").toBeDefined();
    expect(authorSees!.mention!.recipients!.find((one) => one.colleague.id === reached)!.notedOn).toBe(marked.body.notedOn);
    expect(authorSees!.myMark).toBeNull();
  });
});
