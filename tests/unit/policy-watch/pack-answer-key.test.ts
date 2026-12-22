// F-045 T024 (T-PACK-02; FR-018, SYN-KEY-01, SYN-KEY-02, SYN-KEY-06, SYN-PRN-10): the answer key validates against its schema; each entry
// names, per seeded user who tests it, what the user sees and must not see; the watch identity's exact reads and writes (never CON-16);
// the outcome of each action; the backends and the expected result of each test; and the generation log shows the key before the items.
import { existsSync, readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { seededUsers } from "../../../data/synthetic/seeded-users";

const SCHEMA = "specs/045-policy-and-consultation-watch/contracts/policy-watch-answer-key.schema.json";
const KEY = "data/synthetic/answer-key/policy-watch-answer-key.json";
const LOG = "data/synthetic/generated/policy-watch-generation-log.json";

interface Entry {
  caseId: string; itemIds: string[]; seededBackends: string[];
  users: Array<{ hubUserId: string; seesItem: boolean; suggestedPeople: string[]; suggestedIssues: string[]; notShown: string[]; mayAct?: boolean }>;
  actions?: Array<{ action: string; actor: string; expected: string }>;
  serviceIdentity: { mayRead: string[]; mayWrite: string[]; neverRead: string[]; callsCon16: boolean };
  expectedResults: Array<{ test: string; expected: string }>;
}
interface Key { marker: string; packVersion: string; entries: Entry[] }

const key = (): Key => JSON.parse(readFileSync(KEY, "utf8")) as Key;

describe("T-PACK-02 the answer key file (fr_018)", () => {
  it("fr_018 exists and validates against the contract's schema", () => {
    expect(existsSync(KEY), KEY).toBe(true);
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const check = ajv.compile(JSON.parse(readFileSync(SCHEMA, "utf8")));
    expect(check(key()), JSON.stringify(check.errors)).toBe(true);
    expect(key().marker).toBe("SIMULATED DATA");
  });

  it("syn_key_06 each entry names a backend and holds at least one test with an expected result", () => {
    expect(key().entries.length).toBeGreaterThan(0);
    for (const entry of key().entries) {
      expect(entry.seededBackends.length, entry.caseId).toBeGreaterThan(0);
      expect(entry.expectedResults.length, entry.caseId).toBeGreaterThan(0);
    }
  });

  it("fr_018 every user an entry names is a seeded hub user, and what a user must see is never also in what must not be shown", () => {
    const seeded = new Set(seededUsers().map((user) => user.hubUserId));
    let checked = 0;
    for (const entry of key().entries) {
      for (const user of entry.users) {
        checked += 1;
        expect(seeded.has(user.hubUserId), `${entry.caseId} ${user.hubUserId}`).toBe(true);
        const shown = [...user.suggestedPeople, ...user.suggestedIssues];
        expect(shown.filter((id) => user.notShown.includes(id)), `${entry.caseId} ${user.hubUserId}`).toEqual([]);
        // A user who cannot see the item sees none of its suggestions.
        if (!user.seesItem) expect(shown, `${entry.caseId} ${user.hubUserId}`).toEqual([]);
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("nfr_sec_a11 every entry gives the watch identity its exact allowed reads and writes, and never CON-16", () => {
    for (const entry of key().entries) {
      expect(entry.serviceIdentity.mayRead, entry.caseId).toEqual(["CON-15", "srih_watchitem", "srih_watchreadposition"]);
      expect(entry.serviceIdentity.mayWrite, entry.caseId).toEqual(["srih_watchitem", "srih_watchreadposition"]);
      expect(entry.serviceIdentity.callsCon16, entry.caseId).toBe(false);
      for (const never of ["srih_watchreceipt", "srih_watchdecision", "srih_link", "srih_issue", "contacts", "CON-16"]) {
        expect(entry.serviceIdentity.neverRead, entry.caseId).toContain(never);
      }
    }
  });

  it("fr_007 the cases about actions and pages give an outcome for every action and a user who may act", () => {
    const withActions = key().entries.filter((entry) => (entry.actions ?? []).length > 0);
    expect(withActions.length).toBeGreaterThan(0);
    for (const entry of withActions) for (const action of entry.actions ?? []) expect(action.expected.length, entry.caseId).toBeGreaterThan(0);
    const actors = key().entries.flatMap((entry) => entry.users.filter((user) => user.mayAct === true));
    expect(actors.length).toBeGreaterThan(0);
  });
});

describe("T-PACK-02 the generation log (syn_key_01)", () => {
  it("syn_key_01 shows the answer-key step before the items step", () => {
    expect(existsSync(LOG), LOG).toBe(true);
    const log = JSON.parse(readFileSync(LOG, "utf8")) as { packVersion: string; entries: Array<{ step: string; order: number; sha256: string }> };
    const keyStep = log.entries.find((entry) => entry.step === "policy-watch-answer-key");
    const itemStep = log.entries.find((entry) => entry.step === "policy-watch-items");
    expect(keyStep?.order).toBe(1);
    expect(itemStep?.order).toBe(2);
    expect(keyStep?.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(log.packVersion).toBe(key().packVersion);
  });
});
