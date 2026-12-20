// The answer key says where every records seed item is seeded and what each connector test should see
// (T-KEY-01; FR-040, SYN-KEY-06, SC-007). The key is read from the generated file, never from what the mock returns.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isFaultFixture, loadRecordsSeed, expectedViewers, recordsAccessPlants, ROW_ITS_OWNER_LOST_ACCESS_TO } from "../support/records-fixtures";
import { seededUsers } from "../../data/synthetic/seeded-users";

type Expected = "returned" | "not-returned" | "field-empty" | "refused-bad-data" | "listed-once" | "bad-data-reported";
const EXPECTED_VALUES: Expected[] = ["returned", "not-returned", "field-empty", "refused-bad-data", "listed-once", "bad-data-reported"];

interface KeyEntry {
  itemId: string;
  seededBackends: string[];
  expectedConnectorResults: string[];
  connectorTests?: Array<{ testId: string; personaId?: string; expected: Expected }>;
  canaries?: string[];
}

const key = JSON.parse(readFileSync("data/synthetic/answer-key/answer-key.json", "utf8")) as KeyEntry[];
const entryOf = (itemId: string): KeyEntry | undefined => key.find((entry) => entry.itemId === itemId);
const seed = loadRecordsSeed();

describe("T-KEY-01 every records seed item has an entry", () => {
  it("names SYS-006 and at least one connector test result for every item, fixtures included", () => {
    for (const record of seed.records) {
      const entry = entryOf(record.itemId);
      expect(entry, record.itemId).toBeDefined();
      expect(entry?.seededBackends, record.itemId).toContain("SYS-006");
      expect(entry?.connectorTests?.length ?? 0, record.itemId).toBeGreaterThan(0);
      for (const test of entry?.connectorTests ?? []) expect(EXPECTED_VALUES, `${record.itemId} ${test.testId}`).toContain(test.expected);
    }
    // The loop checks every record of the seed (F-031 added 256 in pack 2.32.0), which takes about the default five seconds when the machine is
    // busy; the check is unchanged, only the time it is given.
  }, 60_000);

  it("names SYS-006 for no item that is not in the records seed", () => {
    const seeded = new Set(seed.records.map((record) => record.itemId));
    for (const entry of key.filter((candidate) => candidate.seededBackends.includes("SYS-006"))) {
      expect(seeded.has(entry.itemId), entry.itemId).toBe(true);
    }
  });

  it("says, for each seeded user, whether a read by id returns the item, as the access rule decides", () => {
    for (const record of seed.records.filter((candidate) => !isFaultFixture(candidate))) {
      const reads = entryOf(record.itemId)?.connectorTests?.filter((test) => test.testId === "T-ACC-04") ?? [];
      const viewers = expectedViewers(record);
      expect(reads.map((read) => read.personaId).sort(), record.itemId).toEqual(seededUsers().map((user) => user.hubUserId).sort());
      for (const read of reads) expect(read.expected, `${record.itemId} ${read.personaId}`).toBe(viewers.includes(read.personaId as string) ? "returned" : "not-returned");
    }
  });
});

describe("T-KEY-01 access plants, opinion fields, canaries and fault fixtures", () => {
  it("names, for each of the pack's CON-08 access plants, a user who may see it and a user who may not", () => {
    const plants = recordsAccessPlants();
    expect(plants.length).toBeGreaterThan(0);
    for (const plant of plants) {
      const results = entryOf(plant.itemId)?.connectorTests?.filter((test) => test.testId === "T-ACC-01") ?? [];
      expect(results.some((test) => test.expected === "returned"), plant.itemId).toBe(true);
      expect(results.some((test) => test.expected === "not-returned"), plant.itemId).toBe(true);
    }
  });

  it("names who gets an opinion field empty: the user without the column profile, for each assessment", () => {
    const assessments = seed.records.filter((record) => record.mockSeedForm["@srih.entitySet"] === "srih_assessments");
    expect(assessments.length).toBeGreaterThan(0);
    const withoutProfile = seededUsers().filter((user) => !user.holdsColumnProfile).map((user) => user.hubUserId);
    // Both cases exist: a user with the column profile (gets the value) and one without (gets it empty).
    expect(withoutProfile.length).toBeGreaterThan(0);
    expect(withoutProfile.length).toBeLessThan(seededUsers().length);
    for (const record of assessments) {
      const empty = (entryOf(record.itemId)?.connectorTests ?? []).filter((test) => test.testId === "T-ACC-03" && test.expected === "field-empty");
      expect(empty.map((test) => test.personaId).sort(), record.itemId).toEqual(withoutProfile.sort());
    }
  });

  it("lists every canary phrase with its item id, and says no user outside its scope or clearance receives it", () => {
    const withPhrase = seed.records.filter((record) => /CANARY-N2-/.test(JSON.stringify(record.mockSeedForm)));
    expect(withPhrase.length).toBeGreaterThanOrEqual(12);
    for (const record of withPhrase) {
      const entry = entryOf(record.itemId);
      expect(entry?.canaries?.length ?? 0, record.itemId).toBeGreaterThan(0);
      for (const phrase of entry?.canaries ?? []) expect(JSON.stringify(record.mockSeedForm), record.itemId).toContain(phrase);
      const outsiders = seededUsers().filter((user) => !expectedViewers(record).includes(user.hubUserId)).map((user) => user.hubUserId);
      const notReturned = (entry?.connectorTests ?? []).filter((test) => test.testId === "T-CAN-01" && test.expected === "not-returned");
      expect(notReturned.map((test) => test.personaId).sort(), record.itemId).toEqual(outsiders.sort());
    }
  });

  it("keeps canary phrases out of the seed's metadata: the key lists them, the seed rows only carry them in free text", () => {
    for (const record of seed.records) expect(Object.keys(record), record.itemId).not.toContain("canaries");
  });

  it("names the fault of each fixture and its expected outcome", () => {
    const duplicate = entryOf("FAULT-SYS-006-DUPLICATE");
    const malformed = entryOf("FAULT-SYS-006-MALFORMED");
    expect(duplicate?.connectorTests).toEqual([{ testId: "T-FLT-05", expected: "listed-once" }]);
    expect(malformed?.connectorTests).toEqual([{ testId: "T-FLT-04", expected: "bad-data-reported" }]);
    expect(duplicate?.expectedConnectorResults.join(" ")).toContain("duplicate");
    expect(malformed?.expectedConnectorResults.join(" ")).toContain("malformed");
  });

  it("says a later change of scope or sensitivity is refused as bad data, for each item a user may see", () => {
    for (const record of seed.records.filter((candidate) => !isFaultFixture(candidate))) {
      const refused = (entryOf(record.itemId)?.connectorTests ?? []).filter((test) => test.testId === "T-SCP-07");
      // F-018: there is no user who could try the change on this row (see the constant).
      if (record.itemId === ROW_ITS_OWNER_LOST_ACCESS_TO) {
        expect([expectedViewers(record), refused], record.itemId).toEqual([[], []]);
        continue;
      }
      expect(refused.length, record.itemId).toBe(1);
      expect(refused[0].expected).toBe("refused-bad-data");
      expect(expectedViewers(record), record.itemId).toContain(refused[0].personaId);
    }
  });
});
