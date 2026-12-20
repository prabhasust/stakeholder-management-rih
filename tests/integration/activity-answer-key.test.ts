// F-035 T020 (TS-29; FR-030, SC-009, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the activity answer key is complete. Every FR-029
// case has an entry for each seeded user who tests it, written before its item; each entry holds the parts its type needs
// ("Answer-key minimum" of tasks.md) and none of those is empty; every entry names its backend (SYS-006) and the expected
// result of the connector test that uses it; and the key validates against its schema.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PACK_VERSION } from "../helpers/pack-version";
import { readJsonIfThere } from "../support/register-pack";

const KEY_PATH = "data/synthetic/answer-key/activity-answer-key.json";
const SCHEMA_PATH = "specs/035-activity-feed-and-light/contracts/activity-answer-key.schema.json";
const LOG_PATH = "data/synthetic/generated/activity-generation-log.json";
const PLAN_PATH = "data/synthetic/config/activity-plan.json";

type Part = "feeds" | "recordActivity" | "neverSeen" | "attempts" | "following" | "notedViews" | "pages";
interface Item { itemKind: string; id: string; words: string; badge: string; link: string }
interface Expected {
  feeds?: Record<string, Item[]>;
  pages?: number;
  recordActivity?: Array<{ record: string; items: Item[]; notFound?: boolean }>;
  following?: string[];
  attempts?: Array<{ action: string; outcome: string; refusal?: { type: string; field?: string }; sent?: string[]; notSent?: string[]; rowsAfter?: number }>;
  notedViews?: Array<{ itemId: string; viewer: string; sees: string }>;
  neverSeen?: { records?: string[]; fieldNames?: string[]; canaries?: string[]; texts?: string[] };
}
interface Entry { caseId: string; seededUser: string; backend: string; connectorTest: string; notInMocks: boolean; expected: Expected }
interface Key { packVersion: string; calendarAnchorT: string; windowDays: number; counts: Record<string, number>; entries: Entry[] }

const key = (): Key => {
  const found = readJsonIfThere<Key>(KEY_PATH);
  expect(found, KEY_PATH).toBeDefined();
  return found!;
};

/** The "Answer-key minimum" table of tasks.md: the cases, and the parts that must not be empty in at least one of the case's entries. */
const MINIMUM: Array<[RegExp, Part[]]> = [
  [/^FEED-1-/, ["feeds", "recordActivity", "neverSeen"]],
  [/^FEED-2-/, ["feeds", "neverSeen"]],
  [/^FEED-3-/, ["feeds", "recordActivity", "neverSeen"]],
  [/^FEED-4-/, ["attempts", "following", "feeds"]],
  [/^FEED-5-/, ["feeds", "following"]],
  [/^FEED-6-/, ["feeds", "attempts", "notedViews"]],
  [/^FEED-7-/, ["notedViews", "attempts"]],
  [/^FEED-8-/, ["feeds", "neverSeen", "recordActivity"]],
  [/^FEED-9-/, ["feeds", "pages"]],
];
// A part is judged for the case as a whole: it must be non-empty in at least one of the case's entries, because a user who may not
// open a record has nothing to put in `neverSeen`'s opposite (a feed), and a user who only reads has no attempts.
const isEmpty = (part: Part, expected: Expected): boolean => {
  switch (part) {
    case "feeds": return !expected.feeds || Object.values(expected.feeds).every((items) => items.length === 0);
    case "recordActivity": return !expected.recordActivity || expected.recordActivity.every((one) => one.items.length === 0 && !one.notFound);
    case "neverSeen": return !expected.neverSeen || Object.values(expected.neverSeen).every((values) => !values || values.length === 0);
    case "attempts": return !expected.attempts || expected.attempts.length === 0;
    case "following": return !expected.following || expected.following.length === 0;
    case "notedViews": return !expected.notedViews || expected.notedViews.length === 0;
    case "pages": return expected.pages === undefined;
  }
};

/** The parts a case needs that none of its entries holds. */
function missingParts(entries: readonly Entry[]): string[] {
  const caseIds = [...new Set(entries.map((entry) => entry.caseId))];
  return caseIds.flatMap((caseId) => {
    const needed = MINIMUM.find(([pattern]) => pattern.test(caseId))?.[1] ?? [];
    return needed.filter((part) => entries.filter((entry) => entry.caseId === caseId).every((entry) => isEmpty(part, entry.expected))).map((part) => `${caseId}:${part}`);
  });
}

const PLAN_CASES = (): Array<{ caseId: string; users: string[] }> => (JSON.parse(readFileSync(PLAN_PATH, "utf8")) as { cases: Array<{ caseId: string; users: string[] }> }).cases;
const PLAN_USERS = (): Record<string, string> => (JSON.parse(readFileSync(PLAN_PATH, "utf8")) as { users: Record<string, string> }).users;

describe("TS-29 the activity answer key is complete (FR-030)", () => {
  it("fr_030 validates against contracts/activity-answer-key.schema.json", () => {
    const ajv = new Ajv2020({ allErrors: true, strict: false });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")));
    expect(validate(key()), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
  });

  it("fr_030 the key carries the pack version, the anchor T and the 30-day window", () => {
    expect([key().packVersion, key().calendarAnchorT, key().windowDays]).toEqual([PACK_VERSION, "2026-12-01", 30]);
  });

  it("fr_030 every FR-029 case has an entry for each seeded user who tests it", () => {
    const users = PLAN_USERS();
    for (const one of PLAN_CASES()) {
      const have = key().entries.filter((entry) => entry.caseId === one.caseId).map((entry) => entry.seededUser).sort();
      expect(have, one.caseId).toEqual(one.users.map((alias) => users[alias]).sort());
    }
    // The FR-029 items 1 to 9 each have a case, and the named cases are there.
    const caseIds = new Set(key().entries.map((entry) => entry.caseId));
    for (const item of ["1", "2", "3", "4", "5", "6", "7", "8", "9"]) expect([...caseIds].some((caseId) => caseId.startsWith(`FEED-${item}-`)), `item ${item}`).toBe(true);
    for (const caseId of ["FEED-1-30D", "FEED-1-31D", "FEED-7-4", "FEED-9-1"]) expect(caseIds.has(caseId), caseId).toBe(true);
  });

  it("fr_030 every case has the parts its type needs, and none of those is empty (the 'Answer-key minimum')", () => {
    expect(missingParts(key().entries)).toEqual([]);
  });

  it("fr_030 the check itself fails on a key with one needed part emptied (the key is emptied in memory)", () => {
    const emptied = structuredClone(key().entries);
    const target = emptied.filter((entry) => entry.caseId === "FEED-9-1");
    for (const entry of target) entry.expected.feeds = { all: [], followed: [], owned: [], mentioned: [] };
    expect(missingParts(emptied)).toEqual(["FEED-9-1:feeds"]);
    const noFollowing = structuredClone(key().entries);
    for (const entry of noFollowing.filter((one) => one.caseId === "FEED-4-1")) delete entry.expected.following;
    expect(missingParts(noFollowing)).toEqual(["FEED-4-1:following"]);
  });

  it("fr_030 every entry that holds feeds holds all four filters, and every item has words, a badge and a link", () => {
    for (const entry of key().entries.filter((one) => one.expected.feeds)) {
      expect(Object.keys(entry.expected.feeds!).sort(), `${entry.caseId} ${entry.seededUser}`).toEqual(["all", "followed", "mentioned", "owned"]);
      for (const item of Object.values(entry.expected.feeds!).flat()) {
        expect(item.words.length, item.id).toBeGreaterThan(0);
        expect(["general", "sensitive", "restricted"]).toContain(item.badge);
        expect(item.link).toMatch(/^\/[a-z0-9/-]+$/);
      }
    }
  });

  it("fr_030 every entry records its backend (SYS-006), the expected result of the connector test that uses it, and that no mock holds it (SYS-006 only)", () => {
    for (const entry of key().entries) {
      expect([entry.backend, entry.notInMocks], entry.caseId).toEqual(["SYS-006", true]);
      expect(entry.connectorTest.length, entry.caseId).toBeGreaterThan(20);
    }
  });

  it("fr_030 the 30-day pair: the change 30 days before T is listed and the one 31 days before is not, by the key's own window", () => {
    const entry = (caseId: string) => key().entries.find((one) => one.caseId === caseId && one.expected.recordActivity)!;
    const first = entry("FEED-1-30D").expected.recordActivity![0].items.map((item) => item.words);
    expect(first.some((words) => /added/.test(words))).toBe(true);
    const second = entry("FEED-1-31D").expected.recordActivity![0].items.map((item) => item.words);
    expect(second.some((words) => /work email/.test(words) && /updated/.test(words))).toBe(false);
  });

  it("fr_030 the key never holds an opinion field's text in an item, and what must never appear is not in the user's own feeds", () => {
    for (const entry of key().entries) {
      const never = entry.expected.neverSeen;
      if (!never || !entry.expected.feeds) continue;
      const shown = JSON.stringify(entry.expected.feeds);
      for (const text of [...(never.texts ?? []), ...(never.canaries ?? []), ...(never.records ?? [])]) expect(shown.includes(text), `${entry.caseId} ${text}`).toBe(false);
    }
  });

  it("fr_030 the leaver case: an item written by a user who has since left is listed, with the author's name", () => {
    const users = PLAN_USERS();
    const entry = key().entries.find((one) => one.caseId === "FEED-1-5" && one.seededUser === users.lead)!;
    const leaverName = entry.expected.feeds!.all.find((item) => /status on/.test(item.words) && !/^You /.test(item.words))?.words;
    expect(leaverName, "an item whose author left").toBeDefined();
  });

  it("syn_key_01 the key is written before the items it describes: the generation log says so and holds the key's hash", () => {
    const log = readJsonIfThere<{ packVersion: string; entries: Array<{ step: string; order: number; sha256: string }> }>(LOG_PATH);
    expect(log?.entries.map((entry) => [entry.step, entry.order])).toEqual([["activity-answer-key", 1], ["activity-items", 2]]);
    const keyHash = createHash("sha256").update(readFileSync(KEY_PATH, "utf8"), "utf8").digest("hex");
    expect(log?.entries[0].sha256).toBe(keyHash);
  });
});
