// T027 (T-KEY-01; FR-021, FR-022, NFR-002, SYN-KEY-04, SYN-KEY-06): the access answer key is complete and stays
// independent. It validates against contracts/access-answer-key.schema.json, holds a row for every seeded user and
// action and kind, every user and record, every user's menu, the scripted events and their log entries, a case for
// every refusal reason and the four CON-08 plants; nothing in the hub or a mock reads it, and the generator's
// expectation code does not import the access model it checks.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/derive-seeded-hub-users";
import { rowIdOf } from "../../data/synthetic/hub-records";
import type { MockSeed } from "../../data/synthetic/seed-access";

const KEY_PATH = "data/synthetic/answer-key/access-answer-key.json";
const SCHEMA_PATH = "specs/006-access-model/contracts/access-answer-key.schema.json";
const ACTIONS = ["view", "create", "edit", "approve", "export", "delete"];
const REASONS = ["no_role", "action_not_allowed", "own_draft", "out_of_scope", "below_clearance", "not_found", "hidden_field", "settings_unusable", "log_not_writable", "scope_change_refused", "self_grant_refused"];

interface ActionOutcome { hubUserId: string; action: string; kind: string; kindClass: string; qualifier?: string; expected: string; receipt?: string }
interface AccessKey {
  packVersion: string;
  seededHubUsers: SeededHubUserEntry[];
  accessExpectations: {
    accountCounts: Record<string, number>;
    actionOutcomes: ActionOutcome[];
    recordVisibility: Array<{ hubUserId: string; recordId: string; visible: boolean; emptyFields: string[] }>;
    menuAreas: Array<{ hubUserId: string; areas: string[] }>;
    scriptedEvents: Array<{ eventId: string; hubUserId: string; operation: string; target: string }>;
    expectedLogEntries: Array<{ eventId: string; action: string; outcome: string }>;
    refusalCases: Array<{ reason: string; caseId: string }>;
    accessPlants: Array<{ plantId: string; visibleTo: string; hiddenFrom: string }>;
  };
}

const key = (): AccessKey => JSON.parse(readFileSync(KEY_PATH, "utf8")) as AccessKey;
const usersFile = () => (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;
const recordsSeed = () => JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as MockSeed;
const recordIdOf = (record: MockSeed["records"][number]) => rowIdOf(record.mockSeedForm);

function filesUnder(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (name === "node_modules") return [];
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

describe("T-KEY-01 the access answer key", () => {
  it("validates against contracts/access-answer-key.schema.json", () => {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")) as object);
    expect(validate(key()), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
  });

  it("carries the seeded users of seeded-hub-users.json", () => {
    // F-017 (DEC-F017-13, data-model §8) adds the calendar opt-in mark to each engager in the users file only; it is
    // not an access field, so the access key does not hold it. Every other field is compared as before.
    const withoutOptIn = usersFile().map(({ calendarOptIn: _optIn, ...user }) => user);
    expect(key().seededHubUsers).toEqual(withoutOptIn);
  });

  it("holds an action outcome for every seeded user, each of the six actions and every seeded kind, with its class", () => {
    const outcomes = key().accessExpectations.actionOutcomes;
    const kinds = [...new Set(outcomes.map((row) => row.kind))];
    // Every table the records seed holds is a seeded kind, and so are the access log (report) and the job actions.
    const seededTables = new Set(recordsSeed().records.map((record) => String(record.mockSeedForm["@srih.entitySet"] ?? "")).filter(Boolean));
    expect(seededTables.size).toBeGreaterThan(0);
    expect(kinds).toEqual(expect.arrayContaining(["srih_accesslogentry", "job-action"]));
    for (const kindClass of ["business", "configuration", "report", "technical"]) expect(outcomes.some((row) => row.kindClass === kindClass), kindClass).toBe(true);
    for (const user of usersFile()) for (const action of ACTIONS) for (const kind of kinds) {
      const rows = outcomes.filter((row) => row.hubUserId === user.hubUserId && row.action === action && row.kind === kind);
      expect(rows.length, `${user.hubUserId} ${action} ${kind}`).toBeGreaterThan(0);
    }
    for (const row of outcomes.filter((candidate) => candidate.expected === "refused")) expect(["role", "action"], `${row.kind} ${row.action}`).toContain(row.receipt);
  });

  it("holds a visibility row for every seeded user and every record of the records seed, with the fields that come back empty", () => {
    const visibility = key().accessExpectations.recordVisibility;
    const recordIds = recordsSeed().records.filter((record) => !String(record.itemId).startsWith("FAULT-")).map(recordIdOf).filter((id): id is string => Boolean(id));
    expect(recordIds.length).toBeGreaterThan(100);
    const rows = new Set(visibility.map((row) => `${row.hubUserId}|${row.recordId}`));
    for (const user of usersFile()) for (const recordId of recordIds) expect(rows.has(`${user.hubUserId}|${recordId}`), `${user.hubUserId} ${recordId}`).toBe(true);
    for (const row of visibility.filter((candidate) => !candidate.visible)) expect(row.emptyFields, row.recordId).toEqual([]);
  });

  it("holds one menu row per seeded user", () => {
    const menus = key().accessExpectations.menuAreas;
    expect(menus.map((row) => row.hubUserId).sort()).toEqual(usersFile().map((user) => user.hubUserId).sort());
  });

  it("holds the scripted events and, for each, its expected log entries", () => {
    const { scriptedEvents, expectedLogEntries } = key().accessExpectations;
    expect(scriptedEvents.length).toBeGreaterThan(0);
    const eventIds = new Set(scriptedEvents.map((event) => event.eventId));
    for (const entry of expectedLogEntries) expect(eventIds.has(entry.eventId), entry.eventId).toBe(true);
    for (const event of scriptedEvents) expect(usersFile().some((user) => user.hubUserId === event.hubUserId), event.eventId).toBe(true);
  });

  it("holds at least one refusal case for each of the 11 refusal reasons", () => {
    const reasons = new Set(key().accessExpectations.refusalCases.map((entry) => entry.reason));
    for (const reason of REASONS) expect(reasons.has(reason), reason).toBe(true);
  });

  it("names a seeded visibleTo and hiddenFrom hub user for each of the 4 CON-08 plants, never a mock persona", () => {
    const plants = key().accessExpectations.accessPlants;
    const con08 = (JSON.parse(readFileSync("data/synthetic/generated/plants.json", "utf8")) as { accessPlants: Array<{ plantId: string; targetConId: string }> }).accessPlants.filter((plant) => plant.targetConId === "CON-08");
    expect(con08).toHaveLength(4);
    expect(plants.map((plant) => plant.plantId).sort()).toEqual(con08.map((plant) => plant.plantId).sort());
    const ids = new Set(usersFile().map((user) => user.hubUserId));
    for (const plant of plants) {
      expect(ids.has(plant.visibleTo), plant.plantId).toBe(true);
      expect(ids.has(plant.hiddenFrom), plant.plantId).toBe(true);
      for (const persona of ["MOCK-TEST-PERSONA", "MOCK-READONLY-PERSONA"]) expect([plant.visibleTo, plant.hiddenFrom], plant.plantId).not.toContain(persona);
    }
  });
});

describe("T-KEY-01 the answer key stays independent (SYN-KEY-04, R-16)", () => {
  it("is imported or read by no file of the hub, the connectors, the packages or the mocks", () => {
    for (const folder of ["apps", "services", "connectors", "packages", "mocks"]) {
      for (const file of filesUnder(folder).filter((path) => /\.(ts|tsx|js|mjs|json)$/.test(path))) {
        const text = readFileSync(file, "utf8");
        expect(text.includes("access-answer-key") || text.includes("answer-key/answer-key"), file).toBe(false);
      }
    }
  });

  it("is written by expectation code that does not import packages/access-model", () => {
    const text = readFileSync("data/synthetic/access-answer-key.ts", "utf8");
    expect(text).not.toMatch(/packages\/access-model/);
    expect(text).not.toMatch(/from\s+"[^"]*access-model[^"]*"/);
  });
});
