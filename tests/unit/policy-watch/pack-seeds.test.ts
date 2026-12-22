// F-045 T026 (T-PACK-03, seed half; FR-019, SYN-SEED-05, SYN-TIM-01, FS-ACC-03): every changed seed fits its schema; every new record carries
// scope, sensitivity, responsible person and permittedViewers; dates are offsets from T and the B4 consultation is open at T and closes
// 21 days after it; new feed items continue F-037's ranges above the highest used; the seeds' item counts equal the pack's.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";

const FEEDS = "data/synthetic/seeds/sys-013.json";
const PORTAL = "data/synthetic/seeds/sys-023.json";
const RECORDS = "data/synthetic/seeds/sys-006.json";
const PACK = "data/synthetic/generated/pack.json";
const PUBLIC_SCHEMA = "specs/037-public-feeds-and-consultation/contracts/public-sources-seed.schema.json";
const RECORDS_SCHEMA = "specs/005-record-store-connector-and/contracts/records-seed.schema.json";
const MOCK_SEED_SCHEMA = "specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json";

interface Rec { itemId: string; dateOffset: number; scope: string; sensitivity: string; responsiblePersonId: string; permittedViewers: string[]; mockSeedForm: Record<string, unknown>; rebasingRuleId: string }
interface Seed { packVersion: string; records: Rec[] }
interface PackItem { itemId: string; kind: string; seedTargets: string[] }

const read = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const seeds = () => ({ feeds: read<Seed>(FEEDS), portal: read<Seed>(PORTAL), records: read<Seed>(RECORDS) });
const isFault = (record: Rec) => record.itemId.startsWith("FAULT-");

// F-045's own items: the new 72nnnn, 73nnnn and 74nnnn above F-037's, and the new SYS-006 rows numbered from 80001.
const HIGHEST = { "PACK-ITEM-72": 720002, "PACK-ITEM-73": 730003, "PACK-ITEM-74": 740003 } as const;
const newFeedItems = (seed: Seed): Rec[] => seed.records.filter((record) => Object.entries(HIGHEST).some(([prefix, top]) => record.itemId.startsWith(prefix) && Number(record.itemId.slice(-6)) > top));
const newRecordRows = (seed: Seed): Rec[] => seed.records.filter((record) => /^PACK-(PER|ISS|LNK)-8\d{4}$/.test(record.itemId));

describe("T-PACK-03 seed half: the new records (fr_019)", () => {
  it("fr_019 the feeds and portal seeds fit the public-sources seed schema", () => {
    const check = new Ajv2020({ strict: false, allErrors: true }).compile(read<object>(PUBLIC_SCHEMA));
    for (const seed of [seeds().feeds, seeds().portal]) expect(check(seed), JSON.stringify(check.errors?.slice(0, 3))).toBe(true);
  });

  it("fr_019 the records seed fits the records seed schema", () => {
    // The records profile points at the F-003 schema by a relative path; register that schema under the same id.
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    ajv.addSchema(read<object>(MOCK_SEED_SCHEMA), "../../003-synthetic-data-pack-and/contracts/mock-seed.schema.json");
    const check = ajv.compile(read<object>(RECORDS_SCHEMA));
    expect(check(seeds().records), JSON.stringify(check.errors?.slice(0, 3))).toBe(true);
  });

  it("fr_019 each new record has scope, sensitivity, a responsible person and permittedViewers (counts above zero)", () => {
    const fresh = [...newFeedItems(seeds().feeds), ...newFeedItems(seeds().portal), ...newRecordRows(seeds().records)];
    expect(fresh.length).toBeGreaterThan(0);
    for (const record of fresh) {
      expect(["network", "retail-facing", "network-and-retail-facing", "hub-wide"], record.itemId).toContain(record.scope);
      expect(["general", "sensitive", "restricted"], record.itemId).toContain(record.sensitivity);
      expect(record.responsiblePersonId, record.itemId).toMatch(/^[0-9a-f-]{36}$/);
      expect(record.permittedViewers.length, record.itemId).toBeGreaterThan(0);
    }
  });

  it("syn_tim_01 each new record's date is a whole offset from T, re-based by the T rule", () => {
    const fresh = [...newFeedItems(seeds().feeds), ...newFeedItems(seeds().portal)];
    expect(fresh.length).toBeGreaterThan(0);
    for (const record of fresh) {
      expect(Number.isInteger(record.dateOffset), record.itemId).toBe(true);
      expect(record.rebasingRuleId, record.itemId).toBe("rebasing-t");
    }
  });

  it("fr_019 the B4 consultation is open at T and closes 21 days after it", () => {
    const b4 = seeds().feeds.records.find((record) => record.itemId === "PACK-ITEM-730001");
    expect(b4?.mockSeedForm.closesOffsetDays).toBe(21);
    expect(b4?.dateOffset).toBeLessThanOrEqual(0);
  });

  it("fr_019 new feed items continue F-037's ranges, above the highest used, and each kind has at least one", () => {
    const fresh = newFeedItems(seeds().feeds).concat(newFeedItems(seeds().portal));
    for (const prefix of Object.keys(HIGHEST)) expect(fresh.filter((record) => record.itemId.startsWith(prefix)).length, prefix).toBeGreaterThan(0);
    expect(new Set(fresh.map((record) => record.itemId)).size).toBe(fresh.length);
  });

  it("fr_019 the new SYS-006 rows hold at least one person, one issue and one link", () => {
    const rows = newRecordRows(seeds().records);
    for (const prefix of ["PACK-PER-", "PACK-ISS-", "PACK-LNK-"]) expect(rows.filter((record) => record.itemId.startsWith(prefix)).length, prefix).toBeGreaterThan(0);
  });
});

describe("T-PACK-03 seed half: counts equal the pack's (syn_chk_18)", () => {
  it.each([["SYS-013", FEEDS, 2], ["SYS-023", PORTAL, 2], ["SYS-006", RECORDS, 2]] as const)("syn_chk_18 %s holds the pack's items plus its fault fixtures", (target, path, faultFixtures) => {
    const pack = read<{ items: PackItem[] }>(PACK).items.filter((item) => item.seedTargets.includes(target));
    const seed = read<Seed>(path);
    expect(pack.length).toBeGreaterThan(0);
    expect(seed.records.filter((record) => !isFault(record)).length).toBe(pack.length);
    expect(seed.records.filter(isFault).length).toBe(faultFixtures);
  });
});
