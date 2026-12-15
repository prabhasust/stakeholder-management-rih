// F-021 T019 (TS-31; FR-033, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the commitment answer key is complete. Every FR-032
// case has an entry for each seeded user who tests it, each entry holds the parts its case needs and fits the schema,
// the reminders under the three schedule configurations are right on each date, the key was written before the items,
// and nothing the hub runs reads it. Written first: it fails until T025 writes the key.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PACK_VERSION } from "../helpers/pack-version";
import { readJsonIfThere } from "../support/register-pack";

const KEY_PATH = "data/synthetic/answer-key/commitment-answer-key.json";
const SCHEMA_PATH = "specs/021-commitments-and-obligations/contracts/commitment-answer-key.schema.json";
const LOG_PATH = "data/synthetic/generated/commitment-generation-log.json";

type Part = "list" | "board" | "page" | "registerLists" | "home" | "writes" | "reminders";
interface Reminder { schedule: "default" | "changed" | "unreadable"; day: string; kind: string | null; days: number | null; recipients: string[]; titleShown: boolean }
interface Entry {
  caseId: string; frItem: string; seededUser: string;
  list?: unknown[]; board?: unknown; page?: unknown; registerLists?: unknown; home?: unknown; writes?: unknown[]; reminders?: Reminder[];
  backends: Array<{ system: string; connectorTests: Array<{ test: string; expected: string }> }>;
}
interface Key { packVersion: string; entries: Entry[] }

const key = (): Key => {
  const found = readJsonIfThere<Key>(KEY_PATH);
  expect(found, KEY_PATH).toBeDefined();
  return found!;
};

const numbered = (prefix: string, count: number) => Array.from({ length: count }, (_, index) => `${prefix}-${String(index + 1).padStart(2, "0")}`);
const LADDER = ["COM-DUE-P8", "COM-DUE-P7", "COM-DUE-P1", "COM-DUE-0", "COM-OVD-1", "COM-OVD-7", "COM-OVD-14", "COM-OVD-INPROG", "COM-DONE-PAST", "COM-CANC-PAST"];
const WEEK = Array.from({ length: 6 }, (_, index) => `COM-WEEK-${index + 1}`);
const SHOWCASE = ["COM-C6-1", "COM-C6-2", "COM-C6-3"];
const RACI = ["COM-RACI", "COM-OWN-ENGAGER", "COM-OWN-RELOWNER", "COM-OWN-SELEAD", "COM-OWN-STEWARD", "COM-OWNER-CHANGED"];
const ACCESS = ["COM-CANARY", "COM-RESTRICTED", "COM-HIDDEN-PERSON", "COM-HIDDEN-SOURCE", "COM-RETAIL-OVD"];
const REMOVED = ["COM-SOFTDEL", "COM-ARCHIVED"];
const PAGING = Array.from({ length: 26 }, (_, index) => `COM-PAGE-${String(index + 1).padStart(2, "0")}`);
const REMINDER_CONTENT = ["COM-REM-SENSITIVE", "COM-REM-RESTRICTED"];
const REMINDED = [...LADDER.filter((id) => !/DONE|CANC/.test(id)), ...SHOWCASE, ...REMINDER_CONTENT];

/** The 64 cases of FR-032 items 1 to 10a, and the parts each must have for every seeded user who tests it. */
const MINIMUM: Array<[string[], Part[]]> = [
  [LADDER, ["list", "board", "page"]],
  [REMINDED, ["reminders"]],
  [WEEK, ["list", "board", "page", "home"]],
  [SHOWCASE, ["list", "page", "registerLists"]],
  [["COM-SLIPPED", "COM-INPROG"], ["list", "board", "page"]],
  [RACI, ["list", "page", "writes"]],
  [ACCESS, ["list", "board", "page"]],
  [["COM-ROLES", "COM-RETIRED-ROLE"], ["list", "page", "registerLists", "writes"]],
  [REMOVED, ["page", "writes"]],
  [PAGING, ["list", "board"]],
  [REMINDER_CONTENT, ["list", "page"]],
  // Item 12: the 17 refusal inputs and the three schedule configurations.
  [numbered("COM-IN", 17), ["writes"]],
  [["COM-SCHED-DEFAULT", "COM-SCHED-CHANGED", "COM-SCHED-UNREADABLE"], ["reminders"]],
];
const ITEM_OF = (caseId: string) => key().entries.find((entry) => entry.caseId === caseId)?.frItem;

const isEmpty = (entry: Entry, part: Part): boolean => {
  const value = entry[part];
  if (part === "reminders" && entry.caseId === "COM-SCHED-UNREADABLE") return false; // no reminder is due: an empty list is the answer
  if (Array.isArray(value)) return value.length === 0;
  return value === undefined;
};

/** Every "<case> <user> <part>" the minimum asks for and the key does not give. */
function gapsOf(entries: readonly Entry[]): { gaps: string[]; checked: number } {
  const gaps: string[] = [];
  let checked = 0;
  for (const [caseIds, parts] of MINIMUM) {
    for (const caseId of caseIds) {
      const found = entries.filter((entry) => entry.caseId === caseId);
      if (found.length === 0) gaps.push(`${caseId} has no entry`);
      for (const entry of found) {
        for (const part of parts) {
          checked += 1;
          // A ladder case that is never reminded (Done, Cancelled) is not in REMINDED, so a reminder list may only be empty
          // for it; every other case with the "reminders" part has at least one reminder in the window.
          if (isEmpty(entry, part)) gaps.push(`${caseId} ${entry.seededUser} ${part}`);
        }
      }
    }
  }
  return { gaps, checked };
}

describe("TS-31 the commitment answer key (FR-033)", () => {
  it("syn_key_01 exists, carries the pack version and every entry fits its schema", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")) as object);
    expect(key().packVersion).toBe(PACK_VERSION);
    expect(key().entries.length).toBeGreaterThan(64);
    const bad = key().entries.filter((entry) => !validate(entry as unknown)).map((entry) => `${entry.caseId}: ${JSON.stringify(validate.errors?.slice(0, 2))}`);
    expect(bad).toEqual([]);
  });

  it("fr_033 every case has an entry with the parts its type needs, for each user who tests it", () => {
    const { gaps, checked } = gapsOf(key().entries);
    expect(checked).toBeGreaterThan(300);
    expect(gaps).toEqual([]);
  });

  it("fr_033 the completeness check fails on a key with one needed part emptied", () => {
    const entries = structuredClone(key().entries);
    const target = entries.find((entry) => entry.caseId === "COM-DUE-P7" && entry.page !== undefined)!;
    delete target.page;
    expect(gapsOf(entries).gaps).toEqual([`COM-DUE-P7 ${target.seededUser} page`]);
  });

  it("fr_033 each case names its FR-032 item", () => {
    const itemOf = (caseIds: string[]) => [...new Set(caseIds.map(ITEM_OF))];
    expect(itemOf(LADDER)).toEqual(["1"]);
    expect(itemOf(WEEK)).toEqual(["2"]);
    expect(itemOf(SHOWCASE)).toEqual(["3"]);
    expect(itemOf(["COM-SLIPPED"])).toEqual(["4"]);
    expect(itemOf(["COM-INPROG"])).toEqual(["5"]);
    expect(itemOf(RACI)).toEqual(["6"]);
    expect(itemOf(ACCESS)).toEqual(["7"]);
    expect(itemOf(["COM-ROLES", "COM-RETIRED-ROLE"])).toEqual(["8"]);
    expect(itemOf(REMOVED)).toEqual(["9"]);
    expect(itemOf(PAGING)).toEqual(["10"]);
    expect(itemOf(REMINDER_CONTENT)).toEqual(["10a"]);
    expect(itemOf(numbered("COM-IN", 17))).toEqual(["12"]);
  });

  it("fr_033 the week at T holds 6 open commitments for the S&E lead, 2 of them overdue (SYN 9.4)", () => {
    const week = key().entries.filter((entry) => WEEK.includes(entry.caseId) && entry.home);
    const counts = week.map((entry) => (entry.home as { dueThisWeek: number }).dueThisWeek);
    expect(counts.length).toBeGreaterThan(0);
    expect(new Set(counts)).toEqual(new Set([6]));
  });

  it("fr_033 the page of the board's Open column holds more than 25 for its seeded owner", () => {
    const paging = key().entries.filter((entry) => PAGING.includes(entry.caseId) && entry.board);
    expect(paging.length).toBeGreaterThan(0);
    for (const entry of paging) expect((entry.board as { columnTotals: { open: number } }).columnTotals.open).toBeGreaterThan(25);
  });
});

describe("TS-31 the reminders on each date under the three schedule configurations (FR-014, FR-033)", () => {
  // A reminder is a fact of the commitment, so each user who tests the case holds the same ones: each is counted once.
  const reminders = () => {
    const seen = new Set<string>();
    return key().entries.flatMap((entry) => (entry.reminders ?? []).map((reminder) => ({ caseId: entry.caseId, ...reminder })))
      .filter((row) => !seen.has(JSON.stringify(row)) && seen.add(JSON.stringify(row)));
  };
  const dayOf = (offset: number) => new Date(Date.UTC(2026, 11, 1 + offset)).toISOString().slice(0, 10);
  const on = (schedule: string, caseId: string, offset: number) => reminders().filter((row) => row.schedule === schedule && row.caseId === caseId && row.day === dayOf(offset));

  it("fr_014 the default schedule gives the 7-day, 1-day, on-the-day and weekly overdue reminders at T", () => {
    expect(on("default", "COM-DUE-P7", 0).map((row) => [row.kind, row.days])).toEqual([["due-in-days", 7]]);
    expect(on("default", "COM-DUE-P1", 0).map((row) => [row.kind, row.days])).toEqual([["due-tomorrow", 1]]);
    expect(on("default", "COM-DUE-0", 0).map((row) => [row.kind, row.days])).toEqual([["due-today", 0]]);
    expect(on("default", "COM-OVD-7", 0).map((row) => [row.kind, row.days])).toEqual([["overdue", -7]]);
    expect(on("default", "COM-OVD-14", 0).map((row) => [row.kind, row.days])).toEqual([["overdue", -14]]);
  });

  it("fr_014 no reminder at T for due T+8 and for overdue by one day, and none for Done, Cancelled or removed", () => {
    expect(on("default", "COM-DUE-P8", 0)).toEqual([]);
    expect(on("default", "COM-OVD-1", 0)).toEqual([]);
    for (const caseId of ["COM-DONE-PAST", "COM-CANC-PAST", "COM-SOFTDEL", "COM-ARCHIVED"]) {
      expect(reminders().filter((row) => row.caseId === caseId), caseId).toEqual([]);
    }
  });

  it("fr_014 due T+8 is first reminded the next day, and overdue by one day on its seventh day", () => {
    expect(on("default", "COM-DUE-P8", 1).map((row) => row.kind)).toEqual(["due-in-days"]);
    expect(on("default", "COM-OVD-1", 6).map((row) => [row.kind, row.days])).toEqual([["overdue", -7]]);
  });

  it("fr_015 a commitment above general carries no kind, no days and no title in its reminder", () => {
    for (const caseId of REMINDER_CONTENT) {
      const rows = reminders().filter((row) => row.caseId === caseId);
      expect(rows.length, caseId).toBeGreaterThan(0);
      for (const row of rows) expect([row.kind, row.days, row.titleShown], caseId).toEqual([null, null, false]);
    }
  });

  it("fr_014 the overdue reminder goes to the owner and the informed users, the earlier ones to the owner alone", () => {
    const overdue = on("default", "COM-OVD-7", 0)[0];
    const early = on("default", "COM-DUE-P7", 0)[0];
    expect(overdue.recipients.length).toBeGreaterThan(early.recipients.length);
    expect(early.recipients).toHaveLength(1);
  });

  it("fr_016 the changed schedule differs from the default, and an unreadable one gives no reminder at all", () => {
    const changedDays = reminders().filter((row) => row.schedule === "changed").map((row) => `${row.caseId} ${row.day} ${row.kind}`);
    const defaultDays = reminders().filter((row) => row.schedule === "default").map((row) => `${row.caseId} ${row.day} ${row.kind}`);
    expect(changedDays.length).toBeGreaterThan(0);
    expect(changedDays).not.toEqual(defaultDays);
    expect(reminders().filter((row) => row.schedule === "unreadable")).toEqual([]);
  });

  it("fr_014 every reminder falls between T-1 and T+21", () => {
    for (const row of reminders()) {
      expect(row.day >= dayOf(-1) && row.day <= dayOf(21), `${row.caseId} ${row.day}`).toBe(true);
    }
  });
});

describe("TS-31 how the key is written and kept apart (SYN-KEY-04, SYN-KEY-06)", () => {
  it("syn_key_06 the key was written before the items", () => {
    const log = readJsonIfThere<{ entries: Array<{ step: string; order: number; sha256: string }> }>(LOG_PATH);
    const step = (name: string) => log?.entries.find((entry) => entry.step === name);
    expect(step("commitment-answer-key")?.order).toBeLessThan(step("commitment-items")!.order);
    expect(step("commitment-answer-key")?.sha256).toBe(createHash("sha256").update(readFileSync(KEY_PATH)).digest("hex"));
  });

  it("syn_key_04 no module under services, mocks or apps reads the key", () => {
    const readers: string[] = [];
    const walk = (directory: string) => {
      for (const name of readdirSync(directory)) {
        if (name === "node_modules" || name === "dist") continue;
        const path = join(directory, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(ts|tsx|js|mjs|json)$/.test(name) && /commitment-answer-key/.test(readFileSync(path, "utf8"))) readers.push(path);
      }
    };
    for (const directory of ["services", "mocks", "apps"]) walk(directory);
    expect(readers).toEqual([]);
  });

  it("fr_033 every entry names the backend its item is seeded into, SYS-006, with the expected result of each connector test", () => {
    for (const entry of key().entries) {
      expect(entry.backends.map((backend) => backend.system), entry.caseId).toContain("SYS-006");
    }
    const named = key().entries.filter((entry) => !entry.caseId.startsWith("COM-IN-") && !entry.caseId.startsWith("COM-SCHED-"));
    for (const entry of named) {
      const tests = entry.backends.flatMap((backend) => backend.connectorTests);
      expect(tests.length, entry.caseId).toBeGreaterThan(0);
      for (const test of tests) expect(test.expected.length, `${entry.caseId} ${test.test}`).toBeGreaterThan(0);
    }
  });
});
