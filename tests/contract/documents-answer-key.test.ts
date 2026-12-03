// T-KEY-01: every documents seed item has an answer-key entry naming SYS-004 (and SYS-010 where it is labelled there),
// its folder and each test's expected result; access plants, canaries, traps and fault fixtures as Story 5 s2 to s4
// say (FR-030, US5-s1 to s4, SYN-KEY-06, SC-007). The key is read from the generated file, never from a mock reply.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SEEDED_USERS } from "../../data/synthetic/seeded-users";
import { documentItems, faultFixtures, readSeed } from "../helpers/documents-seed-files";

const EXPECTED_VALUES = ["returned", "not_returned", "forbidden", "bad_data", "content_unchanged", "returned_once"];
const LEVELS = ["general", "sensitive", "restricted"];

interface DocumentTest { test: string; persona?: string; expected: string }
interface KeyEntry {
  itemId: string;
  seededBackends: string[];
  expectedFolder?: { driveId: string; folderPath: string };
  expectedConnectorResults: Array<string | DocumentTest>;
}

const key = JSON.parse(readFileSync("data/synthetic/answer-key/answer-key.json", "utf8")) as KeyEntry[];
const strategyText = readFileSync("specs/007-document-store-connector/test-strategy.md", "utf8");
const entryOf = (itemId: string): KeyEntry | undefined => key.find((entry) => entry.itemId === itemId);
const testsOf = (itemId: string): DocumentTest[] =>
  (entryOf(itemId)?.expectedConnectorResults ?? []).filter((result): result is DocumentTest => typeof result === "object");
const labelledInSys010 = new Set(
  readSeed<{ kind?: string; objectItemId?: string }>("sys-010").records.filter((record) => record.kind === "document-labels").map((record) => record.objectItemId as string),
);
const mayOpen = (user: (typeof SEEDED_USERS)[number], scope: string, level: string): boolean =>
  (user.scopes as readonly string[]).includes(scope) && LEVELS.indexOf(user.clearance) >= LEVELS.indexOf(level);

describe("T-KEY-01 every documents seed item has an entry", () => {
  it("names SYS-004, SYS-010 where the item is labelled there, and its folder", () => {
    for (const item of documentItems()) {
      const entry = entryOf(item.itemId);
      expect(entry, item.itemId).toBeDefined();
      expect(entry?.seededBackends, item.itemId).toContain("SYS-004");
      expect(entry?.seededBackends.includes("SYS-010"), item.itemId).toBe(labelledInSys010.has(item.itemId));
      expect(entry?.expectedFolder, item.itemId).toEqual({ driveId: item.driveId, folderPath: item.folderPath });
    }
  });

  it("gives each result a test id of test-strategy.md and one of the six expected values", () => {
    for (const item of [...documentItems(), ...faultFixtures()] as Array<{ itemId: string }>) {
      const tests = testsOf(item.itemId);
      expect(tests.length, item.itemId).toBeGreaterThan(0);
      for (const test of tests) {
        expect(strategyText, `${item.itemId} ${test.test}`).toContain(`| ${test.test} |`);
        expect(EXPECTED_VALUES, `${item.itemId} ${test.test}`).toContain(test.expected);
      }
    }
  });

  it("says, for each seeded user, whether the item is returned, as DS-01 decides (T-ACC-01)", () => {
    for (const item of documentItems()) {
      const reads = testsOf(item.itemId).filter((test) => test.test === "T-ACC-01");
      expect(reads.map((read) => read.persona).sort(), item.itemId).toEqual(SEEDED_USERS.map((user) => user.personaId).sort());
      for (const user of SEEDED_USERS) {
        const read = reads.find((candidate) => candidate.persona === user.personaId);
        expect(read?.expected, `${item.itemId} ${user.personaId}`).toBe(mayOpen(user, item.scope, item.sensitivity) ? "returned" : "not_returned");
      }
    }
  });
});

describe("T-KEY-01 access plants, canaries, traps and fault fixtures", () => {
  it("names, for each access plant, the user who may see it and the user who may not (T-ACC-04)", () => {
    const plants = documentItems().filter((item) => item.plant?.kind === "access-plant");
    expect(plants.length).toBeGreaterThan(0);
    for (const plant of plants) {
      const results = testsOf(plant.itemId).filter((test) => test.test === "T-ACC-04");
      expect(results, plant.itemId).toContainEqual({ test: "T-ACC-04", persona: "MOCK-TEST-PERSONA", expected: "returned" });
      expect(results, plant.itemId).toContainEqual({ test: "T-ACC-04", persona: "MOCK-READONLY-PERSONA", expected: "not_returned" });
    }
  });

  it("says no seeded user outside a canary's scope or clearance receives it (T-CAN-01)", () => {
    const canaries = documentItems().filter((item) => item.plant?.kind === "canary");
    expect(canaries.length).toBeGreaterThanOrEqual(2);
    for (const canary of canaries) {
      const results = testsOf(canary.itemId).filter((test) => test.test === "T-CAN-01");
      const outside = SEEDED_USERS.filter((user) => !mayOpen(user, canary.scope, canary.sensitivity));
      expect(results.map((result) => result.persona).sort(), canary.itemId).toEqual(outside.map((user) => user.personaId).sort());
      for (const result of results) expect(result.expected).toBe("not_returned");
    }
  });

  it("says a trap document's content is returned unchanged (T-INJ-01)", () => {
    const traps = documentItems().filter((item) => item.plant?.kind === "injection-trap");
    expect(traps.length).toBeGreaterThan(0);
    for (const trap of traps) expect(testsOf(trap.itemId), trap.itemId).toContainEqual({ test: "T-INJ-01", expected: "content_unchanged" });
  });

  it("names the fault of each fixture: malformed is bad data, duplicate is returned once", () => {
    expect(testsOf("FAULT-SYS-004-MALFORMED")).toContainEqual({ test: "T-FLT-04", expected: "bad_data" });
    expect(testsOf("FAULT-SYS-004-DUPLICATE")).toContainEqual({ test: "T-FLT-05", expected: "returned_once" });
    expect(entryOf("FAULT-SYS-004-MALFORMED")?.seededBackends).toEqual(["SYS-004"]);
  });
});
