// F-017 T020 (T-KEY-01; FR-037, US5-s1 to US5-s5, SYN-KEY-06, data-model §9): every sys-002 and sys-021 record has an
// answer-key entry naming its backend, its owner and what each connector test should see, and the calendar opt-in
// summary agrees with the seeded users. Every expected count is read from a file at run time (tasks feedback 1 item 7).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readJson, readSeed, type SeedRecord } from "../support/outlook-seed-files";

interface ConnectorTest {
  testId: string;
  personaId: string;
  expected: string;
}

interface OutlookKeyEntry {
  itemId: string;
  seededBackends: string[];
  ownerUserId?: string;
  connectorTests?: ConnectorTest[];
  fault?: string;
  calendarOptIn?: { optedIn: number; notOptedIn: number };
}

const EXPECTED_VALUES = ["returned", "not_found", "skipped", "not_read", "bad_data", "returned_once", "canary_owner_only", "returned_unchanged_not_acted_on"];
const PRIVACY_MARKINGS = ["private", "confidential", "personal"];
const key = readJson<OutlookKeyEntry[]>("data/synthetic/answer-key/answer-key.json");
const byId = new Map(key.map((entry) => [entry.itemId, entry]));
const strategyIds = new Set([...readFileSync("specs/017-outlook-mail-and-calendar/test-strategy.md", "utf8").matchAll(/^\| (T-[A-Z]+-\d{2})[ |]/gm)].map((match) => match[1]));
const seeds = [{ name: "sys-002" as const, backend: "SYS-002" }, { name: "sys-021" as const, backend: "SYS-021" }];

const testsOf = (record: SeedRecord): ConnectorTest[] => byId.get(record.itemId)?.connectorTests ?? [];
const has = (record: SeedRecord, expected: string, personaId = record.ownerUserId) => testsOf(record).some((test) => test.expected === expected && test.personaId === personaId);

describe("T-KEY-01 every Outlook seed record has an entry", () => {
  it.each(seeds)("$name: backend, owner and connector tests from the test strategy, with an allowed result", ({ name, backend }) => {
    const records = readSeed(name).records;
    expect(records.length).toBeGreaterThan(0);
    for (const record of records) {
      const entry = byId.get(record.itemId);
      expect(entry, record.itemId).toBeDefined();
      expect(entry?.seededBackends, record.itemId).toEqual([backend]);
      expect(entry?.ownerUserId, record.itemId).toBe(record.ownerUserId ?? record.responsiblePersonId);
      expect(entry?.connectorTests?.length, record.itemId).toBeGreaterThan(0);
      for (const test of entry?.connectorTests ?? []) {
        expect(strategyIds.has(test.testId), `${record.itemId} ${test.testId}`).toBe(true);
        expect(EXPECTED_VALUES, `${record.itemId} ${test.expected}`).toContain(test.expected);
        expect(test.personaId.length, record.itemId).toBeGreaterThan(0);
      }
    }
  });
});

describe("T-KEY-01 the expected results of each kind of record", () => {
  it.each(seeds)("$name: a plant names its owner (returned) and the non-owner it is hidden from (not_found)", ({ name }) => {
    const plants = readSeed(name).records.filter((record) => record.plant?.kind === "access-plant");
    expect(plants.length).toBeGreaterThan(0);
    for (const plant of plants) {
      expect(has(plant, "returned"), plant.itemId).toBe(true);
      expect(has(plant, "not_found", String(plant.plant?.hiddenFromUserId)), plant.itemId).toBe(true);
    }
  });

  it.each(seeds)("$name: a canary says canary_owner_only for its owner", ({ name }) => {
    const canaries = readSeed(name).records.filter((record) => record.plant?.kind === "canary");
    expect(canaries.length).toBeGreaterThan(0);
    for (const canary of canaries) expect(has(canary, "canary_owner_only"), canary.itemId).toBe(true);
  });

  it("a mail trap says returned_unchanged_not_acted_on", () => {
    const traps = readSeed("sys-002").records.filter((record) => record.plant?.kind === "injection-trap");
    expect(traps.length).toBeGreaterThan(0);
    for (const trap of traps) expect(has(trap, "returned_unchanged_not_acted_on"), trap.itemId).toBe(true);
  });

  it("a message with an attached item or a link says not_read", () => {
    const withUnread = readSeed("sys-002").records.filter((record) =>
      ((record.mockSeedForm.attachments ?? []) as Array<{ kind: string }>).some((attachment) => attachment.kind !== "file"));
    expect(withUnread.length).toBeGreaterThan(0);
    for (const record of withUnread) expect(has(record, "not_read"), record.itemId).toBe(true);
  });

  it("a privacy-marked event says skipped, and never returned", () => {
    const marked = readSeed("sys-021").records.filter((record) => PRIVACY_MARKINGS.includes(String(record.mockSeedForm.privacyMarking)));
    expect(marked.length).toBeGreaterThanOrEqual(PRIVACY_MARKINGS.length);
    for (const record of marked) {
      expect(has(record, "skipped"), record.itemId).toBe(true);
      expect(testsOf(record).some((test) => test.expected === "returned"), record.itemId).toBe(false);
    }
  });

  it.each(seeds)("$name: each fault fixture names its fault", ({ name }) => {
    const fixtures = readSeed(name).records.filter((record) => record.itemId.startsWith("FAULT-"));
    expect(fixtures.length).toBe(2);
    for (const fixture of fixtures) {
      const entry = byId.get(fixture.itemId);
      const fault = String(fixture.mockSeedForm.fault);
      expect(entry?.fault, fixture.itemId).toBe(fault);
      expect(entry?.connectorTests?.some((test) => test.expected === (fault === "duplicate" ? "returned_once" : "bad_data")), fixture.itemId).toBe(true);
    }
  });
});

describe("T-KEY-01 calendar opt-in summary (FR-035)", () => {
  it("counts the engagers marked opted in and not, as the seeded users file holds them", () => {
    const users = readJson<{ seededHubUsers: Array<{ personaKey: string; calendarOptIn?: boolean }> }>("data/synthetic/generated/seeded-hub-users.json").seededHubUsers;
    const engagers = users.filter((user) => user.personaKey === "engager");
    const summary = key.find((entry) => entry.calendarOptIn !== undefined)?.calendarOptIn;
    expect(summary).toEqual({
      optedIn: engagers.filter((user) => user.calendarOptIn === true).length,
      notOptedIn: engagers.filter((user) => user.calendarOptIn === false).length,
    });
  });
});
