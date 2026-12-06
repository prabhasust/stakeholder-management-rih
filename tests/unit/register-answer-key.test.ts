// T013 (TS-37; FR-031, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06, SYN-GEN-03): the register answer key validates against its
// contract, has an entry per (case, seeded user) for every FR-031 field the case needs, is written before the items,
// and names SYS-006 (and SYS-001 for item 10) with each connector test's expected result.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PACK_VERSION } from "../helpers/pack-version";
import { PATHS, readJsonIfThere } from "../support/register-pack";

interface KeyEntry {
  caseId: string;
  frItem: number;
  seededUser: string;
  backends: Array<{ system: string; connector: string; connectorTests: Array<{ test: string; expected: string }> }>;
  [field: string]: unknown;
}
interface RegisterKey { packVersion: string; generatedFrom: { recordsSeedSha256: string; identitySeedSha256: string }; entries: KeyEntry[] }
interface PlanCase { caseId: string; frItem: number; kind: string; testUsers: string[] }

const key = () => readJsonIfThere<RegisterKey>(PATHS.registerKey);
const planCases = () => readJsonIfThere<{ cases: PlanCase[] }>(PATHS.registerPlan)?.cases ?? [];
const sha256Of = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");

/** The FR-031 field each FR-030 item's entries must carry (the answer the tests compare against). */
const FIELD_OF_ITEM: Record<number, readonly string[]> = {
  1: ["tree"], 2: ["record"], 3: ["tree", "record"], 4: ["rolesSeen"], 5: ["duplicate"], 6: ["owners"],
  7: ["archive"], 8: ["unverified"], 9: ["record"], 10: ["internalPerson"], 11: ["rolesSeen", "list"],
};

describe("TS-37 the register answer key (FR-031)", () => {
  it("syn_key_01 the key exists and validates against register-answer-key.schema.json", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(PATHS.registerKeySchema, "utf8")) as object);
    expect(key(), PATHS.registerKey).toBeDefined();
    expect(validate(key()), JSON.stringify(validate.errors?.slice(0, 2))).toBe(true);
  });

  it("syn_key_04 the key is for the current pack version and for the seeds in the repository", () => {
    expect(key()?.packVersion).toBe(PACK_VERSION);
    expect(key()?.generatedFrom.recordsSeedSha256).toBe(sha256Of(PATHS.recordsSeed));
    expect(key()?.generatedFrom.identitySeedSha256).toBe(sha256Of(PATHS.identitySeed));
  });

  it("fr_031 there is an entry per (case, seeded user) of the register plan, with the field the case's item needs", () => {
    const entries = key()?.entries ?? [];
    expect(planCases().length).toBeGreaterThan(0);
    const missing: string[] = [];
    // The plan names each case's test users by profile; the key names the seeded user each profile resolved to.
    for (const planned of planCases()) {
      const ofCase = entries.filter((candidate) => candidate.caseId === planned.caseId);
      if (new Set(ofCase.map((entry) => entry.seededUser)).size !== planned.testUsers.length) missing.push(`${planned.caseId}: ${ofCase.length} entries for ${planned.testUsers.length} test users`);
      for (const entry of ofCase) {
        if (entry.frItem !== planned.frItem) missing.push(`${planned.caseId} ${entry.seededUser}: item ${entry.frItem}`);
        const fieldMissing = (FIELD_OF_ITEM[planned.frItem] ?? []).every((field) => entry[field] === undefined);
        if (fieldMissing) missing.push(`${planned.caseId} ${entry.seededUser}: none of ${FIELD_OF_ITEM[planned.frItem].join(", ")}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("syn_key_06 every entry names SYS-006 through CON-08, and item 10 entries also SYS-001 through CON-01, each with expected results", () => {
    for (const entry of key()?.entries ?? []) {
      const systems = entry.backends.map((backend) => `${backend.system}/${backend.connector}`);
      expect(systems, entry.caseId).toContain("SYS-006/CON-08");
      if (entry.frItem === 10) expect(systems, entry.caseId).toContain("SYS-001/CON-01");
      for (const backend of entry.backends) expect(backend.connectorTests.length, `${entry.caseId} ${backend.system}`).toBeGreaterThan(0);
    }
  });

  it("syn_gen_03 the key is written before the items: its step comes first in the generation log", () => {
    const log = readJsonIfThere<{ entries: Array<{ step: string; order: number; sha256: string }> }>(PATHS.generationLog);
    const orderOf = (step: string) => log?.entries.find((entry) => entry.step === step)?.order;
    expect(orderOf("register-answer-key")).toBeDefined();
    expect(orderOf("register-items")).toBeDefined();
    expect(orderOf("register-answer-key")!).toBeLessThan(orderOf("register-items")!);
    expect(log?.entries.find((entry) => entry.step === "register-answer-key")?.sha256).toBe(sha256Of(PATHS.registerKey));
  });

  // FR-030 item 5 under FR-020's visible top (hidden levels skipped): the hidden-ancestor pair still gives no warning,
  // and the same-name pair in another unit of the same top organisation still warns.
  it("fr_030 item 5: the hidden-ancestor same-name pair has no match; the other-unit pair has one", () => {
    const matchesOf = (caseId: string) => (key()?.entries ?? []).filter((entry) => entry.caseId === caseId)
      .map((entry) => (entry.duplicate as { matches: unknown[] }).matches.length);
    expect(matchesOf("REG-5-6").length).toBeGreaterThan(0);
    for (const count of matchesOf("REG-5-6")) expect(count).toBe(0);
    for (const count of matchesOf("REG-5-3")) expect(count).toBeGreaterThan(0);
  });

  it("syn_key_01 the key marks itself simulated and holds no name outside the cast", () => {
    const text = readFileSync(PATHS.registerKey, "utf8");
    expect(text).toContain("SIMULATED DATA");
    expect(text).not.toMatch(/@(?!evo-sim\.example|gov-sim\.example)[a-z0-9.-]+\.[a-z]{2,}/i);
  });
});
