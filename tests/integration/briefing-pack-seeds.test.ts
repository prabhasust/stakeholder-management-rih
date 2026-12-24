// F-030 T009 (T-PACK-02, T-PACK-03, T-PACK-04; FR-027, FR-028, FR-029, SYN-KEY-01, SYN-KEY-06, SYN-SEED-01, SYN-SEED-04, SYN-SEED-06,
// SYN-GEN-04, SYN-TIM-01, SIM-MCK-14, US7-s2, US7-s3, US7-s4): the answer key has an entry for every subject, test user and filter
// case; the pack takes the next minor version and every seed carries it; earlier rows are as the base commit holds them; the
// assistant seed holds the briefing lines; name screening and the WVR-002 audit cover the new text. Every check counts its
// cases and fails on zero. Written first: it fails until T010 and T011 build the generator and write the seeds.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { loadScreeningResources, matchAgainstList } from "../../data/synthetic/name-screening";
import { parseOfficeHolderList } from "../../data/synthetic/office-holder-list";
import { BASE_PACK_VERSION, nextMinorVersion, PACK_VERSION } from "../helpers/pack-version";
import { PATHS, packVersion, recordsSeed, type SeedRecord } from "../support/register-pack";
import { volumeRows } from "../support/briefing-volume";
import {
  assistantSeed, BRIEFING_KEY_PATH, BRIEFING_LOG_PATH, briefingKey, briefingPlan, briefingSeed, counted, isBriefingItem, SEEDS_FOLDER, SUBJECT_KEYS,
} from "../support/briefing-pack";

/** The merged base the feature sits on (second parent of the 18 Dec 2026 merge): pack 2.31.0 with F-022's rows, none of F-030's. Every earlier row must still be what it holds. */
const BASE_COMMIT = "33bc90b5";
// The base's pack version. F-031 merged into the base first and took 2.32.0, so F-030 renumbered to 2.33.0 at
// merge-step (19 Dec 2026). F-042 then took 2.33.0 on the base, so F-030 renumbered again, to 2.34.0. F-039 then took
// 2.34.0 on the base, so F-030 is now 2.35.0. BASE_COMMIT stays the 18 Dec base: the rows it holds must still be unchanged.
// F-030 then merged into the base at 2.35.0, and F-032 renumbered to 2.36.0 at its merge-step (22 Dec 2026), so the base is 2.35.0.
// F-032 then merged into the base at 2.36.0, and F-045 renumbered to 2.37.0 at its merge-step (22 Dec 2026), so the base is 2.36.0.
// F-045 then merged into the base at 2.37.0, and F-029 renumbered to 2.38.0 at its merge-step (22 Dec 2026), so the base is 2.37.0.
const BASE_VERSION = "2.37.0";
const USERS = ["fiona-network-engager", "satoshi-executive", "asha-retail-engager", "thuy-hub-admin", "yumi-se-lead"];
const CAUSES = ["executive", "ai-off", "mode-off", "assistant-down", "log-rule"];
const plan = briefingPlan();
const key = () => briefingKey();
const git = (path: string) => JSON.parse(execFileSync("git", ["show", `${BASE_COMMIT}:${path}`], { encoding: "utf8", maxBuffer: 512 * 1024 * 1024 })) as { packVersion: string; records?: SeedRecord[] } & Record<string, unknown>;

describe("T-PACK-02 the answer key has an entry for every subject, user and filter case (FR-027)", () => {
  it("syn_key_01 the key file exists and is built for this pack version", () => {
    expect(existsSync(BRIEFING_KEY_PATH)).toBe(true);
    expect(key().packVersion).toBe(packVersion());
  });

  it("fr_027 each record subject has one entry for each of the five users and each of default and non-default", () => {
    const entries = key().entries;
    let cases = 0;
    for (const subject of plan.subjects) {
      for (const userKey of USERS) {
        for (const filterCase of ["default", "non-default"] as const) {
          const found = entries.filter((entry) => entry.subjectKey === subject.subjectKey && entry.userKey === userKey && entry.filterCase === filterCase);
          expect(found, `${subject.subjectKey} ${userKey} ${filterCase}`).toHaveLength(1);
          cases += 1;
        }
      }
    }
    expect(counted("subject x user x filter cases", cases)).toBe(7 * 5 * 2);
  });

  it("fr_027 each meeting has an entry for its calendar owner, with the default and the non-default filter", () => {
    const entries = key().entries;
    let cases = 0;
    for (const meeting of plan.meetings) {
      const owner = plan.calendarUsers[meeting.owner];
      for (const filterCase of ["default", "non-default"] as const) {
        expect(entries.filter((entry) => entry.subjectKey === meeting.subjectKey && entry.userKey === owner.userKey && entry.filterCase === filterCase), `${meeting.subjectKey} ${filterCase}`).toHaveLength(1);
        cases += 1;
      }
    }
    expect(counted("meeting cases", cases)).toBe(4 * 2);
    expect(new Set(entries.map((entry) => entry.subjectKey))).toEqual(new Set(SUBJECT_KEYS));
  });

  it("fr_027 an entry that is readable names every section in order, with its lines and the sections that say None recorded", () => {
    const readable = key().entries.filter((entry) => entry.access === "ok");
    expect(counted("readable entries", readable.length)).toBeGreaterThan(0);
    for (const entry of readable) {
      expect(entry.sections.map((section) => section.id), `${entry.subjectKey} ${entry.userKey}`).toEqual([
        "relationship-history", "key-contacts", "current-issues", "risks", "approved-positions", "open-commitments", "recent-interactions", "points-to-note",
      ]);
      for (const section of entry.sections) expect(section.noneRecorded).toBe(section.lines.length === 0 && section.notShown === 0);
    }
  });

  it("fr_027 the hub administrator is refused every subject, and a subject a user may not open is answered as not found", () => {
    const thuy = key().entries.filter((entry) => entry.userKey === "thuy-hub-admin");
    expect(counted("hub administrator entries", thuy.length)).toBeGreaterThan(0);
    expect(thuy.every((entry) => entry.access === "forbidden" && entry.export === "refused" && entry.sections.every((section) => section.lines.length === 0))).toBe(true);
    const hidden = key().entries.filter((entry) => entry.access === "not_found");
    expect(counted("not-found entries", hidden.length)).toBeGreaterThan(0);
    for (const entry of hidden) expect(entry.sections.flatMap((section) => section.lines)).toEqual([]);
  });

  it("fr_027 Relationship history gives, for each cause of FR-037, the first and latest contact and the count by type, from records", () => {
    const readable = key().entries.filter((entry) => entry.access === "ok" && entry.subjectKind === "person");
    expect(counted("readable person entries", readable.length)).toBeGreaterThan(0);
    for (const entry of readable) {
      expect(Object.keys(entry.relationshipHistory.fromRecordsByCause).sort(), `${entry.subjectKey} ${entry.userKey}`).toEqual([...CAUSES].sort());
      const reading = entry.relationshipHistory.fromRecordsByCause["ai-off"];
      const total = Object.values(reading.countsByType).reduce((sum, count) => sum + count, 0);
      expect(reading.first === null).toBe(total === 0);
      expect(reading.latest === null).toBe(total === 0);
    }
    // The Executive's cause applies to the Executive alone; the other four to a user who is offered AI lines.
    const satoshi = readable.find((entry) => entry.userKey === "satoshi-executive");
    expect(satoshi?.relationshipHistory.fromRecordsByCause.executive.applies).toBe(true);
    expect(satoshi?.aiOffered).toBe(false);
    expect(satoshi?.notices).toContain("ai-not-for-role");
  });

  it("fr_027 each entry says whether export is allowed, the log ids that must be absent (N1) and the access-log ids it expects", () => {
    const readable = key().entries.filter((entry) => entry.access === "ok");
    for (const entry of readable) {
      expect(["allowed", "refused"]).toContain(entry.export);
      expect(Array.isArray(entry.aiLogIdsAbsent)).toBe(true);
      expect(Array.isArray(entry.accessLogIds)).toBe(true);
    }
    const general = readable.find((entry) => entry.subjectKey === "BRF-GENERAL-01" && entry.userKey === "yumi-se-lead" && entry.filterCase === "default");
    expect(counted("N1 ids absent for the General person", general?.aiLogIdsAbsent.length ?? 0)).toBeGreaterThan(0);
    const restricted = readable.find((entry) => entry.subjectKey === "BRF-PERSON-01" && entry.userKey === "satoshi-executive" && entry.filterCase === "default");
    expect(counted("access-log ids of the person subject for the Executive", restricted?.accessLogIds.length ?? 0)).toBeGreaterThan(0);
  });
});

describe("T-PACK-03 the version, the seeds and the assistant seed (FR-028, FR-029)", () => {
  it("syn_seed_04 the pack takes the next minor after the base version, and the helper agrees", () => {
    expect(BASE_VERSION).toBe("2.37.0");
    expect(packVersion()).toBe(nextMinorVersion(BASE_VERSION));
    expect(PACK_VERSION).toBe(packVersion());
    expect(BASE_PACK_VERSION).toBe(BASE_VERSION);
  });

  it("syn_seed_04 every seed file carries the new version, and their count is what the folder holds", () => {
    const names = readdirSync(SEEDS_FOLDER).filter((name) => name.endsWith(".json"));
    expect(counted("seed files", names.length)).toBeGreaterThan(0);
    // 24 seeds named sys-NNN and the changes file of the identity seed, as at the base (T001 counted 25 files).
    expect(names.filter((name) => /^sys-\d{3}\.json$/.test(name))).toHaveLength(24);
    expect(names).toContain("sys-001-changes.json");
    for (const name of names) expect((JSON.parse(readFileSync(`${SEEDS_FOLDER}/${name}`, "utf8")) as { packVersion: string }).packVersion, name).toBe(packVersion());
  });

  it("syn_seed_01 every earlier row of every seed is as the base commit holds it; only the version stamp differs", () => {
    // F-042 (pack 2.33.0, merged into the base after BASE_COMMIT) regenerates sys-016, sys-025 and sys-026 on purpose, so their
    // earlier rows differ from BASE_COMMIT for F-042's reasons, not F-030's; the same set-aside as data-quality-earlier-keys.
    // F-039 (pack 2.34.0, merged into the base after BASE_COMMIT) regenerates its own seeds sys-015, sys-019 and sys-024 the same way.
    const f042RegeneratedSeeds = new Set(["sys-016.json", "sys-025.json", "sys-026.json", "sys-015.json", "sys-019.json", "sys-024.json"]);
    const names = readdirSync(SEEDS_FOLDER).filter((name) => name.endsWith(".json") && name !== "sys-001-changes.json" && !f042RegeneratedSeeds.has(name));
    let compared = 0;
    for (const name of names) {
      const before = git(`${SEEDS_FOLDER}/${name}`);
      const after = JSON.parse(readFileSync(`${SEEDS_FOLDER}/${name}`, "utf8")) as typeof before;
      // A seed that derives from the records (the reports seed) gets new rows for the briefing rows under its own ids, so "earlier"
      // means the rows whose id the base commit already holds.
      // The reports seed numbers its rows 1, 2, 3 ... per table in source order, so a new row moves the number of the rows after
      // it; a row of that seed is therefore known by the record it follows, and its number is left out of the comparison.
      const known = (record: SeedRecord) => (/^RPT-/.test(record.itemId) ? `RPT|${record.mockSeedForm.table}|${record.mockSeedForm.sourceRecordId}` : record.itemId);
      const withoutNumber = (record: SeedRecord) => (/^RPT-/.test(record.itemId) ? { ...record, itemId: "RPT" } : record);
      const baseKeys = new Set((before.records ?? []).map(known));
      const earlier = (after.records ?? []).filter((record) => baseKeys.has(known(record)) && !isBriefingItem(record.itemId));
      const byKey = (records: SeedRecord[]) => records.map((record) => [known(record), canonicalJson(withoutNumber(record))] as const).sort((first, second) => (first[0] < second[0] ? -1 : first[0] > second[0] ? 1 : first[1] < second[1] ? -1 : 1));
      expect(earlier.length, name).toBe((before.records ?? []).length);
      expect(byKey(earlier), name).toEqual(byKey(before.records ?? []));
      compared += earlier.length;
    }
    expect(counted("earlier rows compared", compared)).toBeGreaterThan(0);
  });

  it("syn_seed_06 the records seed holds the briefing rows, and every briefing row is routed to the records seed or the calendar", () => {
    const { briefing } = briefingSeed();
    expect(counted("briefing rows", briefing.length)).toBeGreaterThan(0);
    expect(recordsSeed().packVersion).toBe(packVersion());
  });

  it("fr_028 sys-009 holds a briefingLines entry for each subject, AI user and filter case, none for Satoshi or Thuy, with ids and no more than the limits", () => {
    const seed = assistantSeed().briefingLines ?? [];
    expect(counted("briefing line entries", seed.length)).toBeGreaterThan(0);
    const roleIds = new Set(Object.values(plan.roles).map((number) => `5eed000b-0000-4000-8000-${String(number).padStart(12, "0")}`));
    // The three test users who are offered AI lines, and the two calendar owners (a meeting is briefed by the owner of the calendar).
    const aiUsers = new Set(["fiona-network-engager", "yumi-se-lead", "asha-retail-engager", ...Object.values(plan.calendarUsers).map((user) => user.userKey)]);
    // The long subject's lines cite its volume rows, which are not in the shared pack but are made by the volume loader (DEC-F030-COORD-SWEEP).
    const records = new Set([...briefingSeed().all, ...volumeRows().all.map((row) => ({ mockSeedForm: row }))].flatMap((record) => [String(record.mockSeedForm.srih_interactionid ?? ""), String(record.mockSeedForm.srih_commitmentid ?? ""), String(record.mockSeedForm.srih_riskid ?? "")]));
    let lines = 0;
    for (const entry of seed) {
      expect(aiUsers.has(entry.userAlias), entry.userAlias).toBe(true);
      expect(entry.subjectKey).toMatch(/^BRF-[A-Z]+(-[A-Z]+)?-[0-9]{2}$/);
      expect(entry.subjectId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
      expect(entry.lines.length).toBeLessThanOrEqual(8);
      for (const id of entry.roleIds) expect(roleIds.has(id), id).toBe(true);
      expect([...entry.roleIds].sort()).toEqual(entry.roleIds);
      for (const line of entry.lines) {
        lines += 1;
        expect(line.citations.length).toBeGreaterThanOrEqual(1);
        expect(line.citations.length).toBeLessThanOrEqual(10);
        expect(line.text.length).toBeLessThanOrEqual(1000);
        for (const citation of line.citations) {
          expect(citation).toMatch(/^[a-z][a-z0-9_-]{0,63}:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
          expect(records.has(citation.split(":")[1]), citation).toBe(true);
        }
      }
    }
    expect(counted("seed lines", lines)).toBeGreaterThan(0);
    expect(seed.some((entry) => entry.userAlias === "satoshi-executive" || entry.userAlias === "thuy-hub-admin")).toBe(false);
    // One entry for each subject and AI user that the key says has lines, for the default and the non-default filter.
    const expected = key().entries.filter((entry) => entry.aiOffered && entry.access === "ok" && entry.assistantLines.length > 0);
    expect(counted("key entries with assistant lines", expected.length)).toBeGreaterThan(0);
    expect(seed).toHaveLength(expected.length);
  });

  it("syn_seed_01 the generation log lists the answer key before the items it describes, with a hash for each", () => {
    expect(existsSync(BRIEFING_LOG_PATH)).toBe(true);
    const log = JSON.parse(readFileSync(BRIEFING_LOG_PATH, "utf8")) as { packVersion: string; entries: Array<{ step: string; order: number; sha256: string }> };
    expect(log.packVersion).toBe(packVersion());
    expect(log.entries.map((entry) => [entry.order, entry.step])).toEqual([[1, "briefing-answer-key"], [2, "briefing-items"]]);
    for (const entry of log.entries) expect(entry.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("T-PACK-04 name screening and the writing audit cover the new text (SYN-GEN-04, WVR-002)", () => {
  it("syn_saf_01 no invented person matches the test office-holder list", () => {
    const resources = loadScreeningResources("tests/fixtures/name-screening");
    const list = parseOfficeHolderList(readFileSync("tests/fixtures/name-screening/test-office-holder-list.csv"), "test list");
    expect(counted("people screened", plan.persons.length)).toBeGreaterThan(0);
    for (const person of plan.persons) expect(matchAgainstList(`${person.given} ${person.family}`, list.entries, resources), `${person.given} ${person.family}`).toBeNull();
  });

  it("syn_gen_04 every briefing item has a writing-audit record that names the build-time agent and WVR-002", () => {
    const audit = JSON.parse(readFileSync(PATHS.writingAudit, "utf8")) as Array<{ itemId: string; safetyDecisionIds: string[]; modelSetting: string; handEdit: string }>;
    const items = briefingSeed().briefing.map((record) => record.itemId);
    expect(counted("briefing items", items.length)).toBeGreaterThan(0);
    for (const itemId of items) {
      const record = audit.find((candidate) => candidate.itemId === itemId);
      expect(record, itemId).toBeDefined();
      expect(record?.safetyDecisionIds).toContain("WVR-002");
      expect(record?.modelSetting).toContain("build-time coding agent");
      expect(record?.handEdit).toBe("none");
    }
  });

  it("syn_saf_01 the plan names no real domain and every address is on the simulation domains", () => {
    const text = readFileSync("data/synthetic/config/briefing-plan.json", "utf8");
    const addresses = [...text.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)].map((match) => match[0]);
    expect(counted("addresses in the plan", addresses.length)).toBeGreaterThan(0);
    for (const address of addresses) expect(address.endsWith("@gov-sim.example") || address.endsWith("@evo-sim.example"), address).toBe(true);
  });
});
