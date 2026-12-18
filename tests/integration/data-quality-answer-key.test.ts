// F-031 T024 (TS-40; FR-026, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the data quality answer key is complete. It validates against its
// schema; every case names the backends it is seeded into and the tests that use it; every seeded user type has lists, measures,
// a digest and a notice request; the key re-based to another T gives the same results; nothing under services/, mocks/ or apps/
// imports the key; and the generation log writes the key before the items. Every number is read from the key and must be above 0.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { createDataQualityAnswerKey, dataQualityKeyInputsFromFiles } from "../../data/synthetic/data-quality-answer-key";
import { PACK_VERSION } from "../helpers/pack-version";
import { readJsonIfThere } from "../support/register-pack";

const KEY_PATH = "data/synthetic/answer-key/data-quality-answer-key.json";
const SCHEMA_PATH = "specs/031-data-quality-stewardship-and/contracts/data-quality-answer-key.schema.json";
const LOG_PATH = "data/synthetic/generated/data-quality-generation-log.json";

interface Measure { count: number; total: number; percent: number | null }
interface Key {
  pack: { packVersion: string; calendarAnchorT: string; digestTimeAtT: string };
  users: Record<string, string>;
  cases: Array<{ caseId: string; recordType: string; recordId: string; backends: string[]; usedBy: string[] }>;
  dataQualityPage: Array<{ user: string; view: string; refused: boolean; lists: Record<string, Array<{ caseId: string; reasons: string[] }>>; measures: Record<string, Measure> }>;
  recordFlags: Array<{ caseId: string; user: string; stewardState: string; reviewState: string }>;
  digests: Array<{ user: string; refused: boolean; empty: boolean; whatChanged: Array<{ caseId: string; kind: string }>; whatIsOverdue: string[]; whatIsNext: string[]; newInteractionsByRole?: Array<{ roleName: string; retired: boolean; interactions: string[] }> }>;
  notices: Array<{ user: string; requested: boolean; channel: string | null; digestDay: string | null }>;
  directoryChanges: Array<{ caseId: string; event: string; expectedStatus: string; handoverParts: string[] }>;
  counts: Record<string, number>;
}

const key = (): Key => {
  const found = readJsonIfThere<Key>(KEY_PATH);
  expect(found, KEY_PATH).toBeDefined();
  return found!;
};

describe("TS-40 the data quality answer key is complete (FR-026)", () => {
  it("fr_026 validates against contracts/data-quality-answer-key.schema.json", () => {
    const ajv = new Ajv2020({ allErrors: true, strict: false });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")));
    expect(validate(key()), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
  });

  it("fr_026 carries the pack version, the anchor T and the digest time at T (Monday 07:00 Canberra before T)", () => {
    expect([key().pack.packVersion, key().pack.calendarAnchorT]).toEqual([PACK_VERSION, "2026-12-01"]);
    expect(key().pack.digestTimeAtT).toBe("2026-11-29T20:00:00.000Z");
  });

  it("fr_026 every case names the backends it is seeded into and the tests that use it, and none list is empty", () => {
    expect(key().cases.length).toBeGreaterThan(0);
    for (const one of key().cases) {
      expect(one.backends.length, one.caseId).toBeGreaterThan(0);
      expect(one.usedBy.length, one.caseId).toBeGreaterThan(0);
      expect(one.recordId.length, one.caseId).toBeGreaterThan(0);
    }
    const ids = key().cases.map((one) => one.caseId);
    expect(new Set(ids).size, "case ids are unique").toBe(ids.length);
    for (const wanted of ["DQ-NO-STEWARD", "DQ-STEWARD-INELIGIBLE", "DQ-REVIEW-OVERDUE", "DQ-POSITION-OVERDUE", "DQ-REVIEW-DUE-TODAY", "DQ-REVIEW-SOON",
      "DQ-UNVERIFIED", "DQ-NO-PRIMARY-OWNER", "DQ-STALE-NO-CONTACT", "DQ-STALE-BOUNDARY-60", "DQ-STALE-BOUNDARY-61", "DQ-STALE-DRAFT-ONLY", "DQ-STALE-HIDDEN-CONTACT",
      "DQ-EXTERNAL-MOVED", "DQ-EXTERNAL-LEFT", "DQ-DIR-LEAVER", "DQ-DIR-MOVER", "DQ-DIR-REJOINER", "DQ-CHOICE-EMAIL", "DQ-CHOICE-TEAMS", "DQ-CHOICE-DAY", "DQ-SETTINGS"]) {
      expect(ids.some((id) => id === wanted || id.startsWith(`${wanted}-`)), wanted).toBe(true);
    }
  });

  it("fr_026 the 12 seeded user types each have both Data quality views' answer, a digest and a notice request", () => {
    const names = Object.keys(key().users);
    expect(names).toHaveLength(12);
    for (const name of names) {
      const id = key().users[name];
      expect(key().digests.some((digest) => digest.user === name), `${name} digest`).toBe(true);
      expect(key().notices.some((notice) => notice.user === name), `${name} notice`).toBe(true);
      expect(key().dataQualityPage.some((page) => page.user === name), `${name} page`).toBe(true);
      expect(id).toMatch(/^[0-9a-f-]{36}$/);
    }
    // The two data stewards and the two leads open the page; the hub administrator is refused by every route.
    const stewardMine = key().dataQualityPage.find((page) => page.user === "networkSteward" && page.view === "mine")!;
    expect(stewardMine.refused).toBe(false);
    expect(stewardMine.lists["reviews-due"].length).toBeGreaterThan(0);
    expect(key().dataQualityPage.find((page) => page.user === "hubAdministrator")!.refused).toBe(true);
    expect(key().digests.find((digest) => digest.user === "hubAdministrator")!.refused).toBe(true);
  });

  it("fr_026 each list and measure the page holds is worked out, with a total above 0 for a user who may open it", () => {
    const lead = key().dataQualityPage.find((page) => page.user === "leadA" && page.view === "all")!;
    for (const list of ["reviews-due", "stale", "unverified", "no-steward"]) expect(lead.lists[list].length, list).toBeGreaterThan(0);
    for (const measure of ["completeness", "currency", "stewardCoverage", "unverified"]) expect(lead.measures[measure].total, measure).toBeGreaterThan(0);
    // Ring-fence: for some user, a record is stewarded by someone who may not open it (the Network steward on a Retail-facing record).
    const cannotOpen = key().recordFlags.filter((flag) => flag.stewardState === "cannot-open");
    expect(cannotOpen.length, "a record stewarded by someone who may not open it").toBeGreaterThan(0);
  });

  it("fr_026 every digest section the cases need is filled for at least one user, and the empty digest is empty", () => {
    const all = key().digests;
    expect(all.some((digest) => digest.whatChanged.some((item) => item.kind === "changed"))).toBe(true);
    expect(all.some((digest) => digest.whatChanged.some((item) => item.kind === "recertified"))).toBe(true);
    expect(all.some((digest) => digest.whatChanged.some((item) => item.kind === "confirmed"))).toBe(true);
    expect(all.some((digest) => digest.whatIsOverdue.length > 0)).toBe(true);
    expect(all.some((digest) => digest.whatIsNext.length > 0)).toBe(true);
    expect(all.some((digest) => (digest.newInteractionsByRole ?? []).some((group) => group.retired))).toBe(true);
    expect(all.some((digest) => (digest.newInteractionsByRole ?? []).some((group) => group.interactions.length > 0))).toBe(true);
    const empty = key().digests.find((digest) => digest.user === "emptyDigest")!;
    expect([empty.empty, empty.whatChanged.length, empty.whatIsOverdue.length, empty.whatIsNext.length]).toEqual([true, 0, 0, 0]);
  });

  it("fr_026 notices: a business role is requested once, an administrator or reviewer not at all, and a choice sets channel and day", () => {
    const notice = (name: string) => key().notices.find((one) => one.user === name)!;
    expect(notice("hubAdministrator").requested).toBe(false);
    expect(notice("complianceReviewer").requested).toBe(false);
    expect(notice("networkSteward").requested).toBe(true);
    expect(key().notices.some((one) => one.channel === "email"), "an email choice").toBe(true);
    expect(key().notices.some((one) => one.channel === "teams"), "a Teams choice").toBe(true);
    expect(key().notices.some((one) => one.digestDay !== null && one.digestDay !== "monday"), "a day other than Monday").toBe(true);
  });

  it("syn_key_04 the key re-based to another T gives the same results (every date moves by 21 days, the anchor with it)", () => {
    const here = createDataQualityAnswerKey(dataQualityKeyInputsFromFiles(0));
    const later = createDataQualityAnswerKey(dataQualityKeyInputsFromFiles(21));
    const withoutDates = (value: Key) => ({ ...value, pack: { ...value.pack, calendarAnchorT: "", digestTimeAtT: "" } });
    expect(canonicalJson(withoutDates(later as unknown as Key))).toBe(canonicalJson(withoutDates(here as unknown as Key)));
    expect(later.pack.calendarAnchorT).toBe("2026-12-22");
    expect(canonicalJson(here)).toBe(canonicalJson(key()));
  });

  it("syn_key_06 no module under services/, mocks/ or apps/ imports the key, its generator or its output file", () => {
    const sources = (folder: string): string[] => readdirSync(folder).flatMap((name) => {
      if (name === "node_modules" || name === "dist") return [];
      const path = join(folder, name);
      return statSync(path).isDirectory() ? sources(path) : /\.(ts|tsx|js|mjs)$/.test(name) ? [path] : [];
    });
    for (const folder of ["services", "mocks", "apps"]) {
      const offenders = sources(folder).filter((file) => /data-quality-answer-key|data-quality-layout/.test(readFileSync(file, "utf8")));
      expect(offenders, folder).toEqual([]);
    }
  });

  it("syn_key_01 the key is written before the items it describes: the generation log says so and holds the key's hash", () => {
    const log = readJsonIfThere<{ packVersion: string; entries: Array<{ step: string; order: number; sha256: string }> }>(LOG_PATH);
    expect(log?.packVersion).toBe(PACK_VERSION);
    expect(log?.entries.map((entry) => [entry.step, entry.order])).toEqual([["data-quality-answer-key", 1], ["data-quality-items", 2]]);
    const keyHash = createHash("sha256").update(`${canonicalJson(key())}\n`, "utf8").digest("hex");
    expect(log?.entries[0].sha256).toBe(keyHash);
  });
});
