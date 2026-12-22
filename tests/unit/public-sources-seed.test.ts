// T-SEED-01, T-SEED-03, T-SEED-07 (FR-024, FR-025, US4-12, SYN-SEED-02, SYN-SEED-05, SYN-CHK-15, SYN-CHK-18, SYN-CHK-19,
// SYN-PRN-10, FS-ACC-03): both seeds fit the seed schema, every record carries the access values of data-model section 3,
// no personal phone field is accepted, item counts equal the pack's, and every minimum and offset of data-model
// section 4 is met (a seed one short fails).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";
import { PACK_VERSION } from "../helpers/pack-version";
import {
  FEEDS_VIEWER, PORTAL_VIEWER, dataStewardId, feedsSeed, governmentCastPeople, isFaultFixture, portalSeed, publicSourcePackItems,
  type PublicSeed, type SeedRecord,
} from "../helpers/public-sources-data";

const SEED_SCHEMA = "specs/037-public-feeds-and-consultation/contracts/public-sources-seed.schema.json";
const validateSeed = new Ajv2020({ strict: false, allErrors: true }).compile(JSON.parse(readFileSync(SEED_SCHEMA, "utf8")) as object);

const servedFromSeed = (record: SeedRecord): boolean => !isFaultFixture(record) && record.mockSeedForm.servedFrom === "seed";
const changeKindOf = (record: SeedRecord): unknown => record.mockSeedForm.changeKind;
const hasOffset = (records: SeedRecord[], kind: string, offset: number): boolean =>
  records.some((record) => changeKindOf(record) === kind && record.dateOffset === offset);

/**
 * What a seed lacks against data-model section 4, as plain sentences. An empty list means every minimum and offset is met.
 * The feeds seed is checked for the directory, policy and consultation minimums; the portal seed for submissions.
 */
export function seedShortfalls(feeds: PublicSeed, portal: PublicSeed): string[] {
  const shortfalls: string[] = [];
  const directory = feeds.records.filter((record) => record.itemId.startsWith("PACK-ITEM-71"));
  const seeded = directory.filter(servedFromSeed);
  const arrivals = seeded.filter((record) => changeKindOf(record) === "new_arrival" && record.dateOffset >= -400 && record.dateOffset <= -366);
  const arrivedPeople = new Set(arrivals.map((record) => record.mockSeedForm.personId));
  for (const person of governmentCastPeople()) if (!arrivedPeople.has(person.personId)) shortfalls.push(`no new_arrival at -400 to -366 for ${person.personId}`);
  if (!hasOffset(seeded, "new_arrival", -20)) shortfalls.push("no recent new_arrival at -20");
  if (!hasOffset(seeded, "role_change", -5)) shortfalls.push("no role_change at -5");
  if (!hasOffset(seeded, "move", -30)) shortfalls.push("no move at -30");
  if (!hasOffset(seeded, "departure", -14)) shortfalls.push("no departure at -14");
  if (!hasOffset(seeded, "acting_start", -21)) shortfalls.push("no acting_start at -21");
  if (!hasOffset(seeded, "acting_end", -7)) shortfalls.push("no acting_end at -7");
  const modeChange = (mode: string, offset: number): boolean => directory.some((record) => record.mockSeedForm.feedMode === mode && record.dateOffset === offset);
  if (!modeChange("person_not_in_hub", -3)) shortfalls.push("no person_not_in_hub change at -3");
  if (!modeChange("contradicts_confirmed_record", -2)) shortfalls.push("no contradicts_confirmed_record change at -2");
  const policy = feeds.records.filter((record) => record.itemId.startsWith("PACK-ITEM-72"));
  for (const offset of [-60, -20]) if (!policy.some((record) => record.dateOffset === offset)) shortfalls.push(`no policy item at ${offset}`);
  const consultations = feeds.records.filter((record) => record.itemId.startsWith("PACK-ITEM-73")).filter(servedFromSeed);
  const closesAt = (record: SeedRecord): unknown => record.mockSeedForm.closesOffsetDays;
  if (!consultations.some((record) => record.dateOffset === -243 && closesAt(record) === 21)) shortfalls.push("no open consultation -243 to +21");
  if (!consultations.some((record) => record.dateOffset === -120 && closesAt(record) === -30)) shortfalls.push("no closed consultation -120 to -30");
  const submissions = portal.records.filter((record) => record.itemId.startsWith("PACK-ITEM-74")).filter(servedFromSeed);
  const statuses = new Set(submissions.map((record) => record.mockSeedForm.status));
  if (submissions.length < 2 || statuses.size < 2) shortfalls.push("fewer than 2 submissions in 2 statuses");
  if (!submissions.some((record) => record.dateOffset === -10 && record.mockSeedForm.status === "under_review")) shortfalls.push("no submission at -10 under_review");
  if (!submissions.some((record) => record.dateOffset === -2 && record.mockSeedForm.status === "received")) shortfalls.push("no submission at -2 received");
  for (const seed of [feeds, portal]) if (seed.records.filter(isFaultFixture).length !== 2) shortfalls.push(`${seed.seedName} does not hold exactly 2 fault fixtures`);
  return shortfalls;
}

const ACCESS_VALUES_OF = (seed: PublicSeed, record: SeedRecord): Pick<SeedRecord, "scope" | "sensitivity" | "permittedViewers"> => ({
  scope: record.itemId.startsWith("PACK-ITEM-74") ? record.scope : "network",
  sensitivity: "general",
  permittedViewers: [seed.seedName === "sys-013" ? FEEDS_VIEWER : PORTAL_VIEWER],
});

describe("T-SEED-01 both seeds fit the seed schema (FR-025)", () => {
  it.each([["sys-013", feedsSeed], ["sys-023", portalSeed]] as const)("fr_025 %s validates against public-sources-seed.schema.json and records the pack version", (_name, read) => {
    const seed = read();

    expect(validateSeed(seed), JSON.stringify(validateSeed.errors?.slice(0, 3))).toBe(true);
    expect(seed.packVersion).toBe(PACK_VERSION);
    expect(seed.marker).toBe("SIMULATED DATA");
  });

  it.each([["sys-013", feedsSeed], ["sys-023", portalSeed]] as const)("fs_acc_03 every record of %s has one scope, general sensitivity, one viewer and a responsible person (fault fixtures too)", (_name, read) => {
    const seed = read();

    for (const record of seed.records) {
      const expected = ACCESS_VALUES_OF(seed, record);
      expect(record.scope, record.itemId).toBe(expected.scope);
      expect(record.sensitivity, record.itemId).toBe(expected.sensitivity);
      expect(record.permittedViewers, record.itemId).toEqual(expected.permittedViewers);
      expect(record.responsiblePersonId, record.itemId).toBeTruthy();
    }
  });

  it("fr_025 every public item of the feeds seed and every fault fixture is the data steward's (DEC-F037-17)", () => {
    for (const record of feedsSeed().records) expect(record.responsiblePersonId, record.itemId).toBe(dataStewardId());
  });

  it.each(["realInterfaceForm", "mockSeedForm"] as const)("syn_prn_10 a copy of the feeds seed with homePhone in its %s is refused", (form) => {
    const seed = feedsSeed();
    const withPhone = { ...seed, records: seed.records.map((record, index) => (index === 0 ? { ...record, [form]: { ...record[form], homePhone: "0400 000 000" } } : record)) };

    // The seed itself must be good, or the refusal below would prove nothing.
    expect(validateSeed(seed)).toBe(true);
    expect(validateSeed(withPhone)).toBe(false);
  });
});

describe("T-SEED-03 the seed counts match the pack (US4-5, SYN-CHK-15)", () => {
  it("syn_chk_15 the pack holds exactly the seed items of each kind, and the seeds add exactly 2 fault fixtures each", () => {
    const packed = publicSourcePackItems();
    const seeded = [...feedsSeed().records, ...portalSeed().records].filter((record) => !isFaultFixture(record));

    expect(packed.length).toBeGreaterThan(0);
    expect(seeded.map((record) => record.itemId).sort()).toEqual(packed.map((item) => item.itemId).sort());
  });
});

describe("T-SEED-07 the seed minimums and offsets (FR-024, US4-12)", () => {
  it("fr_024 both seeds meet every minimum and offset of data-model section 4", () => {
    expect(seedShortfalls(feedsSeed(), portalSeed())).toEqual([]);
  });

  it("fr_024 a feeds seed one record short of a minimum fails the check", () => {
    const feeds = feedsSeed();
    const withoutRoleChange = { ...feeds, records: feeds.records.filter((record) => !(changeKindOf(record) === "role_change" && record.dateOffset === -5)) };

    // The full seed must pass, or the shortfall below would prove nothing.
    expect(seedShortfalls(feeds, portalSeed())).toEqual([]);
    expect(seedShortfalls(withoutRoleChange, portalSeed())).toContain("no role_change at -5");
  });

  it("fr_024 a portal seed with one submission fails the check", () => {
    const portal = portalSeed();
    // F-045 (T035) adds submission 740004, so 740002 and 740004 both go to leave the one submission, 740001.
    const oneSubmission = { ...portal, records: portal.records.filter((record) => record.itemId !== "PACK-ITEM-740002" && record.itemId !== "PACK-ITEM-740004") };

    // The full seed must pass, or the shortfall below would prove nothing.
    expect(seedShortfalls(feedsSeed(), portal)).toEqual([]);
    expect(seedShortfalls(feedsSeed(), oneSubmission)).toContain("fewer than 2 submissions in 2 statuses");
  });
});
