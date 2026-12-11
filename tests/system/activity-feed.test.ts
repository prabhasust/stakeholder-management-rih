// F-035 T035 (TS-05; FR-001, FR-002, FR-004, FR-005, FR-007, FR-009, SC-001, BI-04, FS-SOC-01, FS-SOC-05, Story 1 sc. 1 to 7):
// `listFeed` for each seeded user of the activity answer key and each filter. Every expected value comes from the key, which
// was worked out from the case plan and not from the hub's code. A comparison counts the users it checked and fails on 0.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolveSeededUserId, seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { activityContractErrors, activityKey, allFeedPages, feedEntriesByUser, type KeyItem } from "../support/activity-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const FILTERS = ["all", "followed", "owned", "mentioned"] as const;
/**
 * What names an item in a comparison with the key. An overdue item's id is a hash of the commitment and its due date, and the
 * records mock moves every date in the pack to the day of the run, so the key's overdue ids cannot match a run on another day.
 * An overdue item is therefore named by its commitment's link; every other item by its id.
 */
const identityOf = (itemKind: string, id: string, link: string): string => (itemKind === "overdue" ? `overdue ${link}` : id);
/**
 * The feed breaks a tie in time by item id. An overdue id is a hash of the commitment and its due date, and the records mock
 * moves the due date to the day of the run, so two commitments overdue since the same moment swap places from day to day and
 * the key cannot fix their order. Only those items are put in a fixed order (by link) before comparing; every other item,
 * and every overdue item with a time of its own, is compared in the order the hub returned it.
 */
function withOverdueTiesSorted(identities: string[], tiedGroupOf: Map<string, string>): string[] {
  const result: string[] = [];
  let run: string[] = [];
  const flush = (): void => { result.push(...run.sort()); run = []; };
  for (const identity of identities) {
    const group = tiedGroupOf.get(identity);
    if (group === undefined || (run.length > 0 && tiedGroupOf.get(run[0]) !== group)) flush();
    if (group === undefined) result.push(identity); else run.push(identity);
  }
  flush();
  return result;
}
/** The overdue items that share their time with another overdue item, each with that time. */
function overdueTiesOf(items: SeenItem[]): Map<string, string> {
  const overdue = items.filter((item) => item.itemKind === "overdue");
  const tied = overdue.filter((item) => overdue.some((other) => other !== item && other.occurredOn === item.occurredOn));
  return new Map(tied.map((item) => [identityOf(item.itemKind, item.id, item.record.path), item.occurredOn]));
}
/** A feed item as the test reads it: the fields it compares. The contract check above has already proved the full shape. */
interface SeenItem { id: string; itemKind: string; change: string | null; sensitivity: string; occurredOn: string; mayNote: boolean; actor: { kind: string }; record: { path: string; name: string } }
const itemsOf = (pages: Array<{ body?: { items?: unknown[] } }>): SeenItem[] => pages.flatMap((page) => (page.body?.items ?? []) as SeenItem[]);

describe("TS-05 the feed of each seeded user equals the answer key", () => {
  it("fr_001 the key holds feeds to compare, for more than five users, and a user's feed is the same in every case naming them", () => {
    const users = feedEntriesByUser();
    expect(users.size).toBeGreaterThan(5);
    for (const entry of activityKey().entries) {
      const first = users.get(entry.seededUser);
      if (entry.expected.feeds && first) expect(entry.expected.feeds, `${entry.caseId} ${entry.seededUser}`).toEqual(first.expected.feeds);
    }
  });

  it.each(FILTERS)("fr_001 under %s: item ids, order, kind, level and record link equal the key for every seeded user", async (filter) => {
    let compared = 0;
    for (const [user, entry] of feedEntriesByUser()) {
      const expected: KeyItem[] = entry.expected.feeds?.[filter] ?? [];
      const pages = await allFeedPages(system, user, filter, 100);
      for (const page of pages) {
        expect(page.status, `${user} ${filter}: ${page.text.slice(0, 160)}`).toBe(200);
        expect(activityContractErrors("FeedPage", page.body), `${user} ${filter}`).toEqual([]);
      }
      const actual = itemsOf(pages);
      // Name what is missing and what is extra first, in the key's words, so a failure reads as a sentence.
      const actualIds = new Set(actual.map((item) => identityOf(item.itemKind, item.id, item.record.path)));
      const expectedIds = new Set(expected.map((item) => identityOf(item.itemKind, item.id, item.link)));
      expect(expected.filter((item) => !actualIds.has(identityOf(item.itemKind, item.id, item.link))).map((item) => `${item.itemKind} ${item.words}`), `${user} ${filter} missing`).toEqual([]);
      expect(actual.filter((item) => !expectedIds.has(identityOf(item.itemKind, item.id, item.record.path))).map((item) => `${item.itemKind} ${item.change} ${item.record.name} at ${item.occurredOn}`), `${user} ${filter} extra`).toEqual([]);
      const ties = overdueTiesOf(actual);
      expect(withOverdueTiesSorted(actual.map((item) => identityOf(item.itemKind, item.id, item.record.path)), ties), `${user} ${filter} ids in order`).toEqual(withOverdueTiesSorted(expected.map((item) => identityOf(item.itemKind, item.id, item.link)), ties));
      // The same order as above, so two tied overdue items are each checked against their own key entry.
      const seenBy = new Map(actual.map((item) => [identityOf(item.itemKind, item.id, item.record.path), [item.itemKind, item.sensitivity, item.record.path]]));
      const keyedBy = new Map(expected.map((item) => [identityOf(item.itemKind, item.id, item.link), [item.itemKind, item.badge, item.link]]));
      expect(withOverdueTiesSorted([...seenBy.keys()], ties).map((identity) => seenBy.get(identity)), `${user} ${filter} kind, badge, link`)
        .toEqual(withOverdueTiesSorted([...keyedBy.keys()], ties).map((identity) => keyedBy.get(identity)));
      compared += 1;
    }
    expect(compared, "users compared").toBeGreaterThan(5);
  }, 300_000);

  it("fr_007 the caller's own change is `you` and cannot be noted; a system entry is `system`", async () => {
    let own = 0;
    let system_ = 0;
    for (const [user, entry] of feedEntriesByUser()) {
      const keyed = new Map((entry.expected.feeds?.all ?? []).map((item) => [identityOf(item.itemKind, item.id, item.link), item]));
      for (const item of itemsOf(await allFeedPages(system, user, "all"))) {
        const keyedItem = keyed.get(identityOf(item.itemKind, item.id, item.record.path));
        if (item.actor.kind === "you") { own += 1; expect(item.mayNote, `${user} ${item.id}`).toBe(false); }
        if (item.actor.kind === "system") { system_ += 1; expect(keyedItem?.systemEntry, `${user} ${item.id}`).toBe(true); }
        if (keyedItem?.systemEntry) expect(item.actor.kind).toBe("system");
      }
    }
    expect(own, "own items seen").toBeGreaterThan(0);
    expect(system_, "system entries seen").toBeGreaterThan(0);
  }, 300_000);

  it("fr_005 a record both followed and owned gives each item once under all, and under each of followed and owned", async () => {
    let checked = 0;
    for (const [user] of feedEntriesByUser()) {
      const all = itemsOf(await allFeedPages(system, user, "all")).map((item) => item.id);
      expect(new Set(all).size, `${user} no repeats under all`).toBe(all.length);
      for (const filter of ["followed", "owned"] as const) {
        const ids = itemsOf(await allFeedPages(system, user, filter)).map((item) => item.id);
        expect(new Set(ids).size, `${user} no repeats under ${filter}`).toBe(ids.length);
        for (const id of ids) expect(all, `${user} ${filter} item is under all`).toContain(id);
      }
      checked += 1;
    }
    expect(checked).toBeGreaterThan(5);
  }, 300_000);

  it("fr_001 paging the volume user with page size 20 returns every key item exactly once, and `all` needs the pages the key names", async () => {
    const volume = activityKey().entries.find((entry) => entry.caseId === "FEED-9-1")!;
    const pages = await allFeedPages(system, volume.seededUser, "all", 20);
    const ids = itemsOf(pages).map((item) => item.id);
    expect(ids.length, "at least 45 items").toBeGreaterThanOrEqual(45);
    expect(ids).toEqual((volume.expected.feeds?.all ?? []).map((item) => item.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(pages).toHaveLength(volume.expected.pages as number);
    for (const page of pages.slice(0, -1)) expect(page.body.items).toHaveLength(20);
  }, 300_000);

  it("fr_002 a user with nothing to show gets an empty page with no cursor", async () => {
    // The key's cases name the users who test F-035. A seeded user none of them names follows and owns nothing in the plan.
    const named = new Set(activityKey().entries.map((entry) => resolveSeededUserId(entry.seededUser)));
    const outsider = seededUsers().find((user) => !named.has(user.hubUserId));
    expect(outsider, "a seeded user the key does not name").toBeDefined();
    const [page] = await allFeedPages(system, outsider!.hubUserId, "all");
    expect(page.status).toBe(200);
    expect(page.body).toMatchObject({ items: [], filter: "all", nextCursor: null });
  });

  it("sc_001 no count of any kind is returned, and the page names the window", async () => {
    const [user] = [...feedEntriesByUser()][0];
    const [page] = await allFeedPages(system, user, "all");
    expect(Object.keys(page.body).sort()).toEqual(["complete", "filter", "items", "nextCursor", "windowStart"]);
    expect(page.text).not.toMatch(/"(count|total|unread)"/i);
  });
});
