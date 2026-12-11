// F-035 T050 (TS-09; FR-009, SC-005, FS-INT-06, BRU-02, BRU-03, F-016 FR-035, Story 6 sc. 5): what never appears on any activity surface.
// Each entry of the activity answer key names, for one seeded user, the records that user may not see (a hidden record, a draft
// interaction, a capture item, a soft-deleted commitment), and canary words and texts that must not be found in a reply. Every filter
// of that user's feed and their Following list is searched: no reply holds one. The values come from the key, per user.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend } from "../helpers/record-doors";
import { ACTIVITY_BASE, activityKey, allFeedPages } from "../support/activity-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const FILTERS = ["all", "followed", "owned", "mentioned"] as const;

/** For each seeded user the key names, the words that user's replies must not hold. */
function wordsNeverSeenByUser(): Map<string, Set<string>> {
  const byUser = new Map<string, Set<string>>();
  for (const entry of activityKey().entries) {
    const never = entry.expected.neverSeen;
    if (!never) continue;
    const user = resolveSeededUserId(entry.seededUser);
    // A key entry naming a user the pack does not seed would silently check nothing, so it fails the test instead.
    if (user === undefined) throw new Error(`activity-key-unknown-user ${entry.caseId} ${entry.seededUser}`);
    const words = byUser.get(user) ?? new Set<string>();
    for (const word of [...(never.records ?? []), ...(never.canaries ?? []), ...(never.texts ?? [])]) if (word !== "") words.add(word);
    byUser.set(user, words);
  }
  return byUser;
}

describe("TS-09 nothing a user may not see appears on any activity surface", () => {
  it("fr_009 the key names words that must never be seen, for more than one user", () => {
    const byUser = wordsNeverSeenByUser();
    expect(byUser.size).toBeGreaterThan(1);
    expect([...byUser.values()].some((words) => words.size > 0)).toBe(true);
  });

  it("fr_009 no page of the user's feed under any filter holds a record id, canary or text the key says they must never see", async () => {
    let pages = 0;
    for (const [user, words] of wordsNeverSeenByUser()) {
      for (const filter of FILTERS) {
        for (const page of await allFeedPages(system, user, filter, 100)) {
          pages += 1;
          for (const word of words) expect(page.text.includes(word), `${user} ${filter}: ${word}`).toBe(false);
        }
      }
    }
    expect(pages).toBeGreaterThan(0);
  });

  it("fr_009 the user's Following list holds none of them either", async () => {
    let checked = 0;
    for (const [user, words] of wordsNeverSeenByUser()) {
      const reply = await callBackend(system, await system.tokenFor(user), "GET", `${ACTIVITY_BASE}/following?pageSize=100`);
      expect(reply.status, `${user}: ${reply.text.slice(0, 120)}`).toBe(200);
      for (const word of words) expect(reply.text.includes(word), `${user}: ${word}`).toBe(false);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(0);
  });
});

describe("TS-09 an entry whose related interaction is later removed", () => {
  it("fr_009 is no longer listed once the interaction is gone, and the rest of the feed is unchanged", async () => {
    type Listed = { id: string; details: { related?: { kind: string; id: string } } };
    const feedOf = async (user: string): Promise<Listed[]> => (await allFeedPages(system, user, "all", 100)).flatMap((page) => (page.body?.items ?? []) as Listed[]);
    // A user and a feed item that names an interaction as its related record (a linked-interaction entry).
    let found: { user: string; item: Listed } | undefined;
    for (const user of wordsNeverSeenByUser().keys()) {
      const item = (await feedOf(user)).find((one) => one.details?.related?.kind === "interaction");
      if (item) { found = { user, item }; break; }
    }
    expect(found, "the key has a user whose feed holds an entry that names an interaction").toBeDefined();
    const { user, item } = found!;
    const idsBefore = (await feedOf(user)).map((one) => one.id);
    system.records.removeRow("srih_interactions", item.details.related!.id);
    try {
      const idsAfter = (await feedOf(user)).map((one) => one.id);
      expect(idsAfter).not.toContain(item.id);
      // Every other item stays, in the same order.
      expect(idsBefore.filter((id) => idsAfter.includes(id))).toEqual(idsAfter);
    } finally {
      system.records.reset();
    }
  });
});
