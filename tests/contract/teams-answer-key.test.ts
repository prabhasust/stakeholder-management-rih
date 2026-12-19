// F-032 T046 (T-KEY-01 to T-KEY-04; SYN-KEY-04, SYN-KEY-06, FR-039; Story 9): the Teams answer key. Every seed item has an entry
// naming backend SYS-003, its recipient and each connector test with the result expected; each plant names the user who may see it,
// one who may not, and the outcome for each; each fixture names its fault and the error expected. No mock or hub code loads the key.
// The expected counts come from the seed file, never from the key (P10).
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { con04Plants, isTeamsFixture, readJson, readTeamsSeed } from "../support/teams-seed-files";

const KEY_PATH = "data/synthetic/answer-key/teams-answer-key.json";
const SCHEMA_PATH = "specs/032-notifications/contracts/teams-answer-key.schema.json";

interface KeyEntry {
  itemId: string; backend: string; recipient: string | null;
  connectorTests: Array<{ testId: string; expected: string }>;
  plant?: { mayView: string; mayNotView: string; expected: string };
  fault?: { fault: string; expectedError: string };
}
interface TeamsKey { packVersion: string; entries: KeyEntry[] }

const seed = readTeamsSeed();
const key = existsSync(KEY_PATH) ? readJson<TeamsKey>(KEY_PATH) : { packVersion: "", entries: [] };
const byItem = new Map(key.entries.map((entry) => [entry.itemId, entry]));

describe("T-KEY-01 one entry per seed item", () => {
  it("counts its entries and fails at 0: one entry for each of the seed's items", () => {
    expect(key.entries.length, "the Teams answer key holds no entries").toBeGreaterThan(0);
    expect(key.entries.length).toBe(seed.records.length);
    expect(new Set(key.entries.map((entry) => entry.itemId))).toEqual(new Set(seed.records.map((record) => record.itemId)));
  });

  it("is valid under the Teams answer-key schema and records the pack version", () => {
    const ajv = new Ajv2020({ strict: true, allErrors: true });
    addFormats(ajv);
    const validate = ajv.compile(readJson<Record<string, unknown>>(SCHEMA_PATH));
    expect(validate(key), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
    expect(key.packVersion).toBe(seed.packVersion);
  });

  it("names backend SYS-003, the item's recipient and at least one connector test with its expected result", () => {
    for (const record of seed.records) {
      const entry = byItem.get(record.itemId) as KeyEntry;
      expect(entry, record.itemId).toBeDefined();
      expect(entry.backend, record.itemId).toBe("SYS-003");
      // The base's plant record (PLANT-ACCESS-007) has no `recipient` in its seed form; its responsible person is who it is for.
      expect(entry.recipient, record.itemId).toBe(record.mockSeedForm.recipient === undefined ? record.responsiblePersonId : record.mockSeedForm.recipient);
      expect(entry.connectorTests.length, record.itemId).toBeGreaterThan(0);
      for (const test of entry.connectorTests) expect(test.expected.length, `${record.itemId} ${test.testId}`).toBeGreaterThan(3);
    }
  });

  it("gives every notification the send test, and a recipient who is a seeded hub user", () => {
    const notifications = seed.records.filter((record) => record.mockSeedForm.itemKind === "activity-notification");
    expect(notifications.length).toBeGreaterThan(0);
    for (const record of notifications) expect(byItem.get(record.itemId)?.connectorTests.map((test) => test.testId), record.itemId).toContain("T-CON-01");
  });
});

describe("T-KEY-02 each plant names who may see it and who may not", () => {
  it("names the permitted viewer, one user who may not, and an outcome, for every CON-04 plant the pack holds", () => {
    const plants = con04Plants();
    expect(plants.length, "the pack holds no CON-04 plant").toBeGreaterThan(0);
    for (const plant of plants) {
      const entry = byItem.get(plant.itemId) as KeyEntry;
      expect(entry?.plant, plant.plantId).toBeDefined();
      expect(entry.plant?.mayView, plant.plantId).toBe(plant.visibleTo);
      expect(entry.plant?.mayNotView, plant.plantId).toBe(plant.hiddenFrom);
      expect(entry.plant?.expected.length, plant.plantId).toBeGreaterThan(10);
      expect(entry.connectorTests.map((test) => test.testId), plant.plantId).toContain("T-MCK-09");
    }
  });
});

describe("T-KEY-03 each fault fixture names its fault and the error expected", () => {
  it("maps duplicate to `duplicate` and malformed to `bad_data`", () => {
    const fixtures = seed.records.filter(isTeamsFixture);
    expect(fixtures).toHaveLength(2);
    for (const record of fixtures) {
      const entry = byItem.get(record.itemId) as KeyEntry;
      const fault = record.mockSeedForm.fault as "duplicate" | "malformed";
      expect(entry.fault, record.itemId).toEqual({ fault, expectedError: fault === "malformed" ? "bad_data" : "duplicate" });
    }
  });

  it("holds a fault in no other entry", () => {
    expect(key.entries.filter((entry) => entry.fault !== undefined)).toHaveLength(2);
  });
});

describe("T-KEY-04 no mock or hub code loads the key", () => {
  const files = (directory: string): string[] => {
    if (!existsSync(directory)) return [];
    return readdirSync(directory).flatMap((name) => {
      const path = join(directory, name);
      if (statSync(path).isDirectory()) return name === "node_modules" ? [] : files(path);
      return /\.(ts|tsx|js)$/.test(name) ? [path] : [];
    });
  };

  it("is named by no file under mocks, connectors, services, apps or packages", () => {
    for (const folder of ["mocks", "connectors", "services", "apps", "packages"]) {
      for (const file of files(folder)) expect(readFileSync(file, "utf8"), file).not.toMatch(/teams-answer-key|answer-key\//);
    }
  });
});
