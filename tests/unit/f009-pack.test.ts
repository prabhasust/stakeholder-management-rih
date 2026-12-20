// T007 (TS-F009-GEN-01 to GEN-06; FR-019 to FR-024, SYN-SEED-01 to -05, SYN-KEY-01, -04, -06, SYN-TIM-01, F-004 FR-033,
// FR-035, FR-036): the pack 2.5.0 change records and their answer key. Every assertion reads what the generator
// produced (the committed files or a fresh in-memory build) and compares it with the counts the specification states.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import type { ChangeRecordsFile } from "../../data/synthetic/directory/generate-directory-changes";
import { CHANGE_RECORDS_SEED_NAME, writeDirectoryChangeFiles } from "../../data/synthetic/directory/generate-directory-changes";
import type { AccessChangeAnswerKey } from "../../data/synthetic/directory/access-change-answer-key";
import type { MockSeed } from "../../data/synthetic/seed-access";
import { validatePackSafety } from "../../data/synthetic/validate-safety";
import { loadChangeRecords } from "../../mocks/identity/change-records";
import { parseScenarioText } from "../../mocks/scenario-engine/scenario-file";
import { validateScenario } from "../../mocks/scenario-engine/scenario-validator";
import { SeedReviewRefused } from "../../mocks/shared/seed-review-check";
import { builtDirectoryPack, temporaryFolder } from "../helpers/directory-build";
import { PACK_VERSION as PACK_VERSION_NOW } from "../helpers/pack-version";

// F-014 raised the pack from 2.5.0 to 2.6.0 (DEC-F014-06), F-017 to 2.7.0 (DEC-F017-14), F-019 to 2.8.0 (CR-F019-06),
// F-050 to 2.9.0 and F-028 to the next minor version, 2.10.0 (DEC-F028-01), which tests/helpers/pack-version.ts works out.
const PACK_VERSION = PACK_VERSION_NOW;
const SEEDS = "data/synthetic/seeds";
const CHANGES_PATH = `${SEEDS}/sys-001-changes.json`;
const ANSWER_KEY_PATH = "data/synthetic/answer-key/access-change-answer-key.json";
const GENERATION_LOG = "data/synthetic/directory/generation-log.json";
const CONTRACTS = "specs/009-joiners-movers-and-leavers/contracts";

// FR-019 items 1 to 9: the twelve change kinds (data-model §2), and FR-019 item 10: the four elevation kinds (§8).
const CHANGE_KINDS = [
  "history_leave", "history_join", "joiner", "mover", "leaver_removed", "leaver_disabled", "acting_role_start",
  "acting_role_end", "scope_removal", "clearance_gain", "clearance_loss", "joiner_reenabled",
];
const ELEVATION_KINDS = ["elevation_approved", "elevation_overlap", "elevation_removal_fails", "elevation_never_approved"];

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const sha256 = (bytes: Buffer | string): string => createHash("sha256").update(bytes).digest("hex");
const changeRecords = () => readJson<ChangeRecordsFile>(CHANGES_PATH);
const answerKey = () => readJson<AccessChangeAnswerKey>(ANSWER_KEY_PATH);
const seedOf = (name: string) => readJson<MockSeed>(join(SEEDS, `${name}.json`));

function validatorFor(schemaFile: string) {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
  addFormats(ajv);
  return ajv.compile(readJson<object>(join(CONTRACTS, schemaFile)));
}

/** Each user of the identity seed with its account state and groups, as the seed holds them. */
function seededAccounts() {
  const seed = seedOf("sys-001");
  const users = seed.records.filter((record) => record.itemKind === "user");
  const groupsOf = (userId: string) => seed.records
    .filter((record) => record.itemKind === "membership" && record.mockSeedForm.memberObjectId === userId)
    .map((record) => String(record.mockSeedForm.groupObjectId)).sort();
  return new Map(users.map((user) => {
    const id = String(user.mockSeedForm.id);
    return [id, { user, accountEnabled: user.mockSeedForm.accountEnabled === true, groupIds: groupsOf(id) }];
  }));
}

describe("TS-F009-GEN-01 the change records (FR-019, FR-022, SYN-SEED-01 to -03, SYN-SAF-01, -09, -10, SYN-TIM-01)", () => {
  it("TS-F009-GEN-01 FR-019 validates against the contract and holds 17 records covering all 12 change kinds", () => {
    const file = changeRecords();
    const validate = validatorFor("directory-change-records.schema.json");
    expect(validate(file), JSON.stringify(validate.errors)).toBe(true);
    expect(file.packVersion).toBe(PACK_VERSION);
    expect(file.changes).toHaveLength(17);
    expect([...new Set(file.changes.map((change) => change.changeKind))].sort()).toEqual([...CHANGE_KINDS].sort());
    // A second mover (the other direction) and a second leaver_disabled, paired with joiner_reenabled (FR-019 item 9).
    const count = (kind: string) => file.changes.filter((change) => change.changeKind === kind).length;
    // F-031 (CR-F031-10) adds a third mover, a third leaver_disabled and its rejoiner (CHG-SIM-015 to -017).
    expect(count("mover")).toBe(3);
    expect(count("leaver_disabled")).toBe(3);
    expect(file.changes.filter((change) => change.changeKind === "mover").map((change) => change.targetScope).sort())
      .toEqual(["Network", "Retail-facing", "Retail-facing"]);
  });

  it("TS-F009-GEN-01 FR-022 names only people of the identity seed, marks every record simulated and holds no address or identifier", () => {
    const file = changeRecords();
    const accounts = seededAccounts();
    for (const change of file.changes) {
      expect(accounts.has(change.directoryObjectId), change.changeId).toBe(true);
      expect(change.simulated).toBe(true);
      for (const step of change.steps) expect(step.directoryObjectId).toBe(change.directoryObjectId);
    }
    expect(file.simulated).toBe(true);
    const text = readFileSync(CHANGES_PATH, "utf8");
    // Ids only: no mail address of any domain, so nothing outside the simulation domains can appear.
    expect(text).not.toContain("@");
    expect(validatePackSafety({ items: [], syntheticPersons: [], texts: [text] }).isSafe).toBe(true);
  });

  it("TS-F009-GEN-01 SYN-TIM-01 dates the history at T-45 and T-30, matching the F-004 seed, and starts run-time changes from the seeded state", () => {
    const file = changeRecords();
    const accounts = seededAccounts();
    const leave = file.changes.find((change) => change.changeKind === "history_leave")!;
    const join = file.changes.find((change) => change.changeKind === "history_join")!;
    expect([leave.offsetDays, leave.playedAtRunTime]).toEqual([-45, false]);
    expect([join.offsetDays, join.playedAtRunTime]).toEqual([-30, false]);
    expect(accounts.get(leave.directoryObjectId)?.user.accountKind).toBe("disabled_leaver");
    expect(accounts.get(leave.directoryObjectId)?.user.leftOffsetDays).toBe(-45);
    expect(accounts.get(join.directoryObjectId)?.user.joinedOffsetDays).toBe(-30);

    // History has already happened by T, so its end state is the seed; a run-time change starts from the seed.
    for (const history of [leave, join]) {
      const seeded = accounts.get(history.directoryObjectId)!;
      expect(history.after).toEqual({ accountEnabled: seeded.accountEnabled, groupIds: seeded.groupIds });
    }
    const firstRunTimeChange = new Map<string, ChangeRecordsFile["changes"][number]>();
    for (const change of file.changes) {
      if (change.playedAtRunTime && !firstRunTimeChange.has(change.directoryObjectId)) firstRunTimeChange.set(change.directoryObjectId, change);
    }
    expect(firstRunTimeChange.size).toBeGreaterThanOrEqual(10);
    for (const change of firstRunTimeChange.values()) {
      const seeded = accounts.get(change.directoryObjectId)!;
      expect(change.before, change.changeId).toEqual({ accountEnabled: seeded.accountEnabled, groupIds: seeded.groupIds });
    }
  });
});

describe("TS-F009-GEN-02 the build is repeatable (FR-023, SYN-SEED-05)", () => {
  it("TS-F009-GEN-02 FR-023 two builds give byte-identical change records and answer key, equal to the committed files", () => {
    const first = builtDirectoryPack().directoryChanges;
    const text = (value: unknown) => `${canonicalJson(value)}\n`;
    expect(text(first.changeRecords)).toBe(readFileSync(CHANGES_PATH, "utf8"));
    expect(text(first.answerKey)).toBe(readFileSync(ANSWER_KEY_PATH, "utf8"));
    // This test runs the first full pack build of the file, which takes about 6 s, so it gets a longer limit than the 5 s default.
  }, 30_000);
});

describe("TS-F009-GEN-03 the answer key (FR-021, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06)", () => {
  it("TS-F009-GEN-03 FR-021 validates and holds one entry per change record and one per elevation kind, at least 18", () => {
    const key = answerKey();
    const validate = validatorFor("access-change-answer-key.schema.json");
    expect(validate(key), JSON.stringify(validate.errors)).toBe(true);
    expect(key.entries.length).toBeGreaterThanOrEqual(18);
    const changeIds = changeRecords().changes.map((change) => change.changeId).sort();
    expect(key.entries.filter((entry) => entry.itemId.startsWith("CHG-")).map((entry) => entry.itemId).sort()).toEqual(changeIds);
    expect(key.entries.filter((entry) => entry.itemId.startsWith("ELV-")).map((entry) => entry.change).sort()).toEqual([...ELEVATION_KINDS].sort());
  });

  it("TS-F009-GEN-03 FR-021 seeds every change on SYS-001 and every elevation on SYS-012", () => {
    for (const entry of answerKey().entries) {
      const needed = entry.itemId.startsWith("ELV-") ? "SYS-012" : "SYS-001";
      expect(entry.seededBackends, entry.itemId).toContain(needed);
    }
  });

  it("TS-F009-GEN-03 SYN-KEY-04 writes the answer key before the change records", () => {
    const written: string[] = [];
    writeDirectoryChangeFiles(builtDirectoryPack().directoryChanges, { seedsPath: "seeds", answerKeyPath: "key" }, (path) => { written.push(path); });
    expect(written).toEqual([join("key", "access-change-answer-key.json"), join("seeds", `${CHANGE_RECORDS_SEED_NAME}.json`)]);
  });

  it("TS-F009-GEN-03 SYN-KEY-06 is imported by no product or mock module", () => {
    const sourceFiles = (folder: string): string[] => readdirSync(folder).flatMap((name) => {
      const path = join(folder, name);
      if (name === "node_modules" || name === "dist") return [];
      return statSync(path).isDirectory() ? sourceFiles(path) : /\.(ts|tsx)$/.test(name) ? [path] : [];
    });
    const importers = ["services", "apps", "packages", "connectors", "mocks"].flatMap(sourceFiles)
      .filter((path) => readFileSync(path, "utf8").includes("access-change-answer-key"));
    expect(importers).toEqual([]);
  });
});

describe("TS-F009-GEN-04 the FR-020 additions and seed items (FR-020, FR-024, SYN-SEED-01)", () => {
  it("TS-F009-GEN-04 FR-020 gives each leaver and mover at least one record they are responsible for", () => {
    const records = seedOf("sys-006").records;
    const subjects = changeRecords().changes.filter((change) => ["leaver_removed", "leaver_disabled", "mover"].includes(change.changeKind));
    expect(subjects).toHaveLength(7);
    for (const change of subjects) {
      const owned = records.filter((record) => record.responsiblePersonId === change.directoryObjectId).length;
      expect(owned, `${change.changeId} ${change.changeKind}`).toBeGreaterThanOrEqual(1);
    }
  });

  it("TS-F009-GEN-04 FR-020 holds a document of a record in Network and one in Retail-facing", () => {
    const documents = seedOf("sys-004").records;
    expect(documents.filter((record) => record.scope === "network").length).toBeGreaterThanOrEqual(1);
    expect(documents.filter((record) => record.scope === "retail-facing").length).toBeGreaterThanOrEqual(1);
  });

  it("TS-F009-GEN-04 FR-020 holds a restricted record in a scope an elevation opens and one in a scope it does not", () => {
    const approved = answerKey().entries.find((entry) => entry.change === "elevation_approved")!;
    const opened = new Set(approved.expectedDuring!.scopes);
    const restricted = seedOf("sys-006").records.filter((record) => record.sensitivity === "restricted");
    expect(opened.size).toBeGreaterThanOrEqual(1);
    expect(restricted.filter((record) => opened.has(String(record.scope))).length).toBeGreaterThanOrEqual(1);
    expect(restricted.filter((record) => ["network", "retail-facing"].includes(String(record.scope)) && !opened.has(String(record.scope))).length)
      .toBeGreaterThanOrEqual(1);
  });

  it("TS-F009-GEN-04 FR-021 names the records and documents backends for movers and leavers who own records", () => {
    const byId = new Map(answerKey().entries.map((entry) => [entry.itemId, entry]));
    for (const change of changeRecords().changes.filter((candidate) => ["leaver_removed", "leaver_disabled", "mover"].includes(candidate.changeKind))) {
      expect(byId.get(change.changeId)?.seededBackends, change.changeId).toContain("SYS-006");
    }
    for (const change of changeRecords().changes.filter((candidate) => candidate.changeKind === "mover")) {
      expect(byId.get(change.changeId)?.seededBackends, change.changeId).toContain("SYS-004");
    }
  });

  it("TS-F009-GEN-04 SYN-SEED-01 every mock seed item carries scope, sensitivity, responsible person and viewers, at pack 2.5.0", () => {
    const mockSeeds = readdirSync(SEEDS).filter((name) => /^sys-\d{3}\.json$/.test(name));
    expect(mockSeeds).toHaveLength(24);
    for (const name of mockSeeds) {
      const seed = readJson<MockSeed>(join(SEEDS, name));
      expect(seed.packVersion, name).toBe(PACK_VERSION);
      for (const record of seed.records) {
        expect(record.scope, `${name} ${record.itemId}`).toBeTruthy();
        expect(record.sensitivity, `${name} ${record.itemId}`).toBeTruthy();
        expect(record.responsiblePersonId, `${name} ${record.itemId}`).toBeTruthy();
        // F-027 (CR-F027-08 A): a restricted plant row of the reports seed names no viewer on purpose, so no fixed user sees it.
        if (record.mockSeedForm.plant === "RESTRICTED-ROW") expect(record.permittedViewers, `${name} ${record.itemId}`).toEqual([]);
        else expect(record.permittedViewers?.length, `${name} ${record.itemId}`).toBeGreaterThan(0);
      }
    }
  });
});

describe("TS-F009-GEN-05 the generation is logged and the seed is refused until reviewed (FR-023, F-004 FR-033)", () => {
  it("TS-F009-GEN-05 FR-023 logs the change-record generation under the review record id the seed names", () => {
    const file = changeRecords();
    const log = readJson<{ changeRecordGenerations: Array<{ generationId: string; packVersion: string; seedSha256: string; review: { recordPath: string } }> }>(GENERATION_LOG);
    const entry = log.changeRecordGenerations.find((candidate) => candidate.generationId === file.generation.reviewRecordId);
    expect(file.generation.reviewRecordId).toMatch(/^GEN-009(-R\d+)?$/);
    expect(entry?.packVersion).toBe(PACK_VERSION);
    expect(entry?.seedSha256).toBe(sha256(readFileSync(CHANGES_PATH)));
    expect(entry?.review.recordPath).toBe(`governance/approvals/009-joiners-movers-and-leavers/change-records-review-${file.generation.reviewRecordId}.yaml`);
  });

  /** A copy of the seed folder and log, so a test can add a review record without touching governance/. */
  function reviewWorkspace(outcome: "approved" | "pending" | "none", seedSha256 = sha256(readFileSync(CHANGES_PATH))) {
    const folder = temporaryFolder();
    const seedsFolder = join(folder, "seeds");
    mkdirSync(seedsFolder);
    const seedPath = join(seedsFolder, "sys-001-changes.json");
    copyFileSync(CHANGES_PATH, seedPath);
    const generationId = changeRecords().generation.reviewRecordId;
    const recordPath = join(folder, "review.yaml");
    let recordSha256: string | null = null;
    if (outcome !== "none") {
      const record = `generationId: ${generationId}\noutcome: ${outcome}\nseedSha256: ${seedSha256}\n`;
      writeFileSync(recordPath, record);
      recordSha256 = sha256(record);
    }
    const logPath = join(folder, "generation-log.json");
    writeFileSync(logPath, JSON.stringify({
      logVersion: "1.0.0", entries: [],
      changeRecordGenerations: [{ generationId, review: { recordPath, recordSha256, outcome: outcome === "none" ? "pending" : outcome } }],
    }));
    return { seedPath, checks: { seedsFolder, logPath } };
  }

  it("TS-F009-GEN-05 F-004 FR-033 refuses the seed with no review record", () => {
    const { seedPath, checks } = reviewWorkspace("none");
    expect(() => loadChangeRecords(seedPath, checks)).toThrow(SeedReviewRefused);
  });

  it("TS-F009-GEN-05 F-004 FR-033 refuses the seed while its review is pending, and when the review names another seed", () => {
    const pending = reviewWorkspace("pending");
    expect(() => loadChangeRecords(pending.seedPath, pending.checks)).toThrow(SeedReviewRefused);
    const other = reviewWorkspace("approved", "0".repeat(64));
    expect(() => loadChangeRecords(other.seedPath, other.checks)).toThrow(SeedReviewRefused);
  });

  it("TS-F009-GEN-05 F-004 FR-033 loads the seed once an approved review names it", () => {
    const { seedPath, checks } = reviewWorkspace("approved");
    expect(loadChangeRecords(seedPath, checks).changes).toHaveLength(17);
  });
});

describe("TS-F009-GEN-06 the F-004 directory is unchanged (FR-035, FR-036)", () => {
  it("TS-F009-GEN-06 FR-035 keeps the account-kind counts 43, 25, 1, 1 in the committed seed and in a fresh build", () => {
    const countKinds = (records: MockSeed["records"]) => {
      const counts: Record<string, number> = {};
      for (const record of records) if (record.itemKind === "user") counts[String(record.accountKind)] = (counts[String(record.accountKind)] ?? 0) + 1;
      return counts;
    };
    const expected = { hub_user_active: 43, gov_sim_mailbox: 25, no_hub_group: 1, disabled_leaver: 1 };
    expect(countKinds(seedOf("sys-001").records)).toEqual(expected);
    const built = builtDirectoryPack().seeds.find((seed) => seed.seedName === "sys-001")!;
    expect(countKinds(built.records)).toEqual(expected);
  });
});

// T048 (TS-F009-GEN-02 for the scenario files; FR-017, FR-019, SC-009, SIM-RT-06): the engine scenario files are
// generated from the change records and the answer key, never written by hand, and together cover every change kind
// of FR-019 (items 1 to 9 in one file, item 10 one file per elevation kind).
describe("TS-F009-GEN-02 T048 the generated engine scenario files (FR-017, FR-019, SC-009)", () => {
  const SCENARIOS = "tests/scenarios/f009";
  const ELEVATION_FILES = ["elevation-approved.yaml", "elevation-overlap.yaml", "elevation-removal-fails.yaml", "elevation-never-approved.yaml"];
  const scenarioText = (name: string) => readFileSync(join(SCENARIOS, name), "utf8");
  const parsed = (name: string) => validateScenario(parseScenarioText(scenarioText(name)));
  const fileOf = (change: string) => `${change.replace(/_/g, "-")}.yaml`;

  it("TS-F009-GEN-02 T048 the folder holds exactly every-change-kind.yaml and the four elevation files", () => {
    expect(readdirSync(SCENARIOS).sort()).toEqual(["every-change-kind.yaml", ...ELEVATION_FILES].sort());
  });

  it("TS-F009-GEN-02 FR-023 each committed file is byte for byte what the generator builds", () => {
    const built = builtDirectoryPack().changeScenarios;
    expect([...built.keys()].sort()).toEqual(readdirSync(SCENARIOS).sort());
    for (const [name, text] of built) expect(scenarioText(name), name).toBe(text);
  });

  it("TS-F009-GEN-02 FR-019 items 1 to 9: one planned step per run-time record, and all 12 change kinds named in trace", () => {
    const scenario = parsed("every-change-kind.yaml");
    const played = scenario.steps.filter((step) => step.event === "identity.change");
    expect(played.every((step) => step.action === "planned")).toBe(true);
    const runTime = changeRecords().changes.filter((record) => record.playedAtRunTime);
    expect(played.map((step) => step.change).sort()).toEqual(runTime.map((record) => record.changeId).sort());
    const kindOf = new Map(changeRecords().changes.map((record) => [record.changeId, record.changeKind]));
    const tracedKinds = scenario.trace.filter((id) => kindOf.has(id)).map((id) => kindOf.get(id));
    expect([...new Set(tracedKinds)].sort()).toEqual([...CHANGE_KINDS].sort());
    const ticks = scenario.steps.filter((step) => step.event === "tick");
    expect(ticks.length).toBeGreaterThan(0);
    expect(ticks.every((step) => step.job === "directory-pickup")).toBe(true);
  });

  it("TS-F009-GEN-02 SC-009 every step has an expectation, so the run report gives an expected and actual result for each", () => {
    for (const name of ["every-change-kind.yaml", ...ELEVATION_FILES]) {
      const scenario = parsed(name);
      const expected = new Set((scenario.expect ?? []).map((expectation) => {
        const value = expectation as Record<string, { step?: string } | undefined>;
        return (value.target_received ?? value.event_outcome)?.step;
      }));
      for (const step of scenario.steps) expect(expected.has(step.id), `${name} ${step.id}`).toBe(true);
    }
  });

  it("TS-F009-GEN-02 FR-019 item 1: the history records are named in trace and never played, as the seed already holds them", () => {
    const scenario = parsed("every-change-kind.yaml");
    const history = changeRecords().changes.filter((record) => !record.playedAtRunTime).map((record) => record.changeId);
    expect(history).toHaveLength(2);
    for (const id of history) {
      expect(scenario.trace).toContain(id);
      expect(scenario.steps.some((step) => step.change === id), id).toBe(false);
    }
  });

  it("TS-F009-GEN-02 FR-019 item 10: one file per elevation kind, each carrying its answer-key item id", () => {
    for (const entry of answerKey().entries.filter((candidate) => ELEVATION_KINDS.includes(candidate.change))) {
      const name = fileOf(entry.change);
      const scenario = parsed(name);
      expect(scenario.trace, name).toContain(entry.itemId);
      expect(scenario.steps.every((step) => step.event === "pam.request"), name).toBe(true);
      const approvals = scenario.steps.filter((step) => step.action === "approve").length;
      const requests = scenario.steps.filter((step) => (step.action ?? "request") === "request").length;
      expect(approvals, name).toBe(entry.change === "elevation_never_approved" ? 0 : requests);
      if (entry.change === "elevation_overlap") expect(requests, name).toBe(2);
    }
  });

  it("TS-F009-GEN-02 CR-F009-05 each elevation file names its administrator at the identity-seed address", () => {
    const users = seededAccounts();
    for (const entry of answerKey().entries.filter((candidate) => candidate.itemId.startsWith("ELV-"))) {
      const address = String(users.get(entry.directoryObjectId)!.user.mockSeedForm.userPrincipalName);
      expect(parsed(fileOf(entry.change)).steps[0].user).toBe(address);
    }
  });
});
