// F-035 T051 (TS-13; FR-011, SC-005, Story 6 sc. 9): every item and mention notice carries `sensitivity`; an item whose level is
// Sensitive is shown as such to a user cleared for it and is absent for a user cleared for General only. Expected values are the
// answer key's (each user's feed, with its badge); the doors are asked as each seeded user.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { activityKey, allFeedPages, feedEntriesByUser } from "../support/activity-doors";

vi.setConfig({ testTimeout: 300_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

type Seen = { id: string; itemKind: string; sensitivity: string };
const feedOf = async (user: string): Promise<Seen[]> => (await allFeedPages(system, user, "all", 100)).flatMap((page) => (page.body?.items ?? []) as Seen[]);

describe("TS-13 sensitivity on every item", () => {
  it("fr_011 the key holds sensitive items for some users and general-only users who lack them", () => {
    const sensitiveBy = new Map<string, Set<string>>();
    const allBy = new Map<string, Set<string>>();
    for (const [user, entry] of feedEntriesByUser()) {
      const items = entry.expected.feeds?.all ?? [];
      allBy.set(user, new Set(items.map((item) => item.id)));
      sensitiveBy.set(user, new Set(items.filter((item) => item.badge === "sensitive").map((item) => item.id)));
    }
    const sensitiveIds = new Set([...sensitiveBy.values()].flatMap((ids) => [...ids]));
    expect(sensitiveIds.size).toBeGreaterThan(0);
    // Some user's key feed lacks an id that another user's holds as sensitive.
    expect([...sensitiveIds].some((id) => [...allBy.values()].some((ids) => !ids.has(id)))).toBe(true);
  });

  it("fr_011 each item and mention of each user's feed has a sensitivity, and the sensitive ones are the key's", async () => {
    let mentions = 0;
    for (const [user, entry] of feedEntriesByUser()) {
      const seen = await feedOf(user);
      for (const item of seen) {
        expect(["general", "sensitive", "restricted"], `${user} ${item.itemKind}`).toContain(item.sensitivity);
        if (item.itemKind === "mention") mentions += 1;
      }
      // The key's badge is the item's level word: the same kinds and levels, as many of each, as the key lists for this user.
      const pairs = (list: Array<[string, string]>): string[] => list.map(([kind, level]) => `${kind}:${level}`).sort();
      expect(pairs(seen.map((item) => [item.itemKind, item.sensitivity])), user).toEqual(pairs((entry.expected.feeds?.all ?? []).map((item) => [item.itemKind, item.badge])));
    }
    expect(mentions).toBeGreaterThan(0);
  });

  it("fr_011 an item the key shows as sensitive to one user is absent from the feed of every user whose key feed lacks it", async () => {
    const entries = [...feedEntriesByUser()];
    const sensitiveIds = new Set(entries.flatMap(([, entry]) => (entry.expected.feeds?.all ?? []).filter((item) => item.badge === "sensitive").map((item) => item.id)));
    let checked = 0;
    for (const [user, entry] of entries) {
      const keyIds = new Set((entry.expected.feeds?.all ?? []).map((item) => item.id));
      const lacking = [...sensitiveIds].filter((id) => !keyIds.has(id));
      if (lacking.length === 0) continue;
      const seen = new Set((await feedOf(user)).map((item) => item.id));
      for (const id of lacking) expect(seen.has(id), `${user} must not see ${id}`).toBe(false);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(0);
    expect(activityKey().entries.length).toBeGreaterThan(0);
  });
});
