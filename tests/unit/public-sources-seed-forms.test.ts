// T-SEED-04, T-SEED-05, T-SEED-09 (FR-025, SYN-SEED-03, SYN-TIM-01, SYN-PRN-09, SYN-CHK-16, SIM-DAT-10): after re-basing,
// the B4 consultation is open at T and closes 21 days after it; each item's two forms hold the same content; every F-037
// item id is in the range of its kind and no other item is in PACK-ITEM-700000 to PACK-ITEM-799999.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  allPackItems, feedsSeed, isFaultFixture, portalSeed, publicSourcePackItems,
  type SeedRecord,
} from "../helpers/public-sources-data";

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
const RUN_TIME = new Date("2026-12-10T00:00:00.000Z");
const SIMULATION_CAST_PATH = "data/synthetic/generated/simulation/simulation-cast.json";

/** Re-bases a day offset from T, as the mocks do at run start (SYN-TIM-01). */
const rebased = (offsetDays: number): Date => new Date(RUN_TIME.getTime() + offsetDays * MILLISECONDS_PER_DAY);

const allSeedRecords = (): SeedRecord[] => [...feedsSeed().records, ...portalSeed().records].filter((record) => !isFaultFixture(record));

/** The fields only the mock seed form carries, by item kind; the real interface form never holds them. */
const MOCK_ONLY_FIELDS: Record<string, string[]> = {
  "PACK-ITEM-71": ["personId", "feedMode", "servedFrom"],
  "PACK-ITEM-72": [],
  "PACK-ITEM-73": ["servedFrom"],
};

function without(form: Record<string, unknown>, fieldNames: string[]): Record<string, unknown> {
  return Object.fromEntries(Object.entries(form).filter(([name]) => !fieldNames.includes(name)));
}

describe("T-SEED-04 the B4 consultation after re-basing (FR-025, US4-6)", () => {
  const b4 = (): SeedRecord => feedsSeed().records.find((record) => record.itemId === "PACK-ITEM-730001")!;

  it("syn_tim_01 PACK-ITEM-730001 opens before T and closes 21 days after T, so it is open at T", () => {
    const opensAt = rebased(b4().dateOffset);
    const closesAt = rebased(b4().mockSeedForm.closesOffsetDays as number);

    expect(opensAt.getTime()).toBeLessThanOrEqual(RUN_TIME.getTime());
    expect(closesAt.getTime() - RUN_TIME.getTime()).toBe(21 * MILLISECONDS_PER_DAY);
    expect(closesAt.getTime()).toBeGreaterThan(RUN_TIME.getTime());
  });

  it("syn_tim_01 the closed consultation PACK-ITEM-730002 closed before T", () => {
    const closed = feedsSeed().records.find((record) => record.itemId === "PACK-ITEM-730002")!;

    expect(rebased(closed.mockSeedForm.closesOffsetDays as number).getTime()).toBeLessThan(RUN_TIME.getTime());
  });
});

describe("T-SEED-05 the two forms of each item hold the same content (FR-025, SYN-PRN-09)", () => {
  it("syn_prn_09 a directory change, policy item or consultation has the same fields in both forms but the mock-only ones", () => {
    const records = allSeedRecords().filter((record) => !record.itemId.startsWith("PACK-ITEM-74"));

    expect(records.length).toBeGreaterThan(0);
    for (const record of records) {
      const mockOnly = MOCK_ONLY_FIELDS[record.itemId.slice(0, 12)];
      expect(without(record.mockSeedForm, mockOnly), record.itemId).toEqual(record.realInterfaceForm);
    }
  });

  it("syn_prn_09 a submission's lodging body is the same text and consultation in both forms", () => {
    const submissions = allSeedRecords().filter((record) => record.itemId.startsWith("PACK-ITEM-74"));

    expect(submissions.length).toBeGreaterThan(0);
    for (const record of submissions) {
      expect(record.realInterfaceForm.consultationItemId, record.itemId).toBe(record.mockSeedForm.consultationItemId);
      expect(record.realInterfaceForm.text, record.itemId).toBe(record.mockSeedForm.text);
    }
  });

  it("syn_chk_16 the pack item holds the same two forms as its seed record", () => {
    const records = new Map(allSeedRecords().map((record) => [record.itemId, record]));

    expect(publicSourcePackItems().length).toBeGreaterThan(0);
    for (const item of publicSourcePackItems()) {
      expect(item.realInterfaceForm, item.itemId).toEqual(records.get(item.itemId)?.realInterfaceForm);
      expect(item.mockSeedForm, item.itemId).toEqual(records.get(item.itemId)?.mockSeedForm);
    }
  });
});

describe("T-SEED-09 the identifier range (data-model section 2)", () => {
  const RANGE_OF_KIND: Record<string, RegExp> = {
    "directory-change": /^PACK-ITEM-71\d{4}$/,
    "policy-item": /^PACK-ITEM-72\d{4}$/,
    consultation: /^PACK-ITEM-73\d{4}$/,
    submission: /^PACK-ITEM-74\d{4}$/,
  };
  const inF037Range = (itemId: string): boolean => /^PACK-ITEM-7\d{5}$/.test(itemId);

  it("sim_dat_10 each F-037 pack item's id is in the range of its kind", () => {
    const items = publicSourcePackItems();

    expect(items.length).toBeGreaterThan(0);
    for (const item of items) expect(item.itemId, `${item.kind} ${item.itemId}`).toMatch(RANGE_OF_KIND[item.kind]);
  });

  it("sim_dat_10 no other pack item is in PACK-ITEM-700000 to PACK-ITEM-799999", () => {
    const others = allPackItems().filter((item) => !(item.kind in RANGE_OF_KIND) && inF037Range(item.itemId));

    expect(others.map((item) => item.itemId)).toEqual([]);
  });

  it("sim_dat_10 no simulation-cast item is in that range", () => {
    const cast = JSON.parse(readFileSync(SIMULATION_CAST_PATH, "utf8")) as { items: Array<{ itemId: string }> };

    expect(cast.items.length).toBeGreaterThan(0);
    expect(cast.items.filter((item) => inF037Range(item.itemId))).toEqual([]);
  });
});
