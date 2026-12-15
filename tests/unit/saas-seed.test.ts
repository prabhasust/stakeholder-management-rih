// F-041 T006, T-SEED-03, 05, 07, 08 and 09 (FR-021, FR-022, FR-024; SYN-SEED-01, SYN-SEED-03, SYN-SEED-05, SYN-EXT-01,
// SYN-EXT-02, SYN-EXT-03, SYN-EXT-04, SYN-CHK-15, SYN-CHK-17, SYN-CHK-18, SYN-CHK-19, SYN-SAF-09, SIM-DAT-01, SIM-DAT-03, SIM-DAT-10,
// SIM-PRN-01, SIM-PRN-07, SIM-PRN-08, NFR-SEC-D07): what the SaaS seed holds.
// Out of scope here: SYN-SEED-06 (the assistant mock only) and SYN-EXT-05 (applies when a product is named).
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { buildLocalPack } from "../../data/synthetic/generate-pack";
import {
  isFault, isPlant, SAAS_SEED_PATH, saasSeed, seedEvents, seedFaults, seedPlants, seedRecords, type SaasSeed,
} from "../helpers/saas-seed-file";
import { PACK_VERSION } from "../helpers/pack-version";

interface PackItemView {
  itemId: string;
  kind: string;
  commitment?: { interactionId: string };
  interaction?: { links: Array<{ personId: string }> };
}

const packItems = (): Map<string, PackItemView> => {
  const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { items: PackItemView[] };
  return new Map(pack.items.map((item) => [item.itemId, item]));
};

describe("T-SEED-06 one pack version everywhere (FR-022, SC-012)", () => {
  it("is the next minor after the base, in the pack settings and in every seed", () => {
    const versionIn = (path: string) => (JSON.parse(readFileSync(path, "utf8")) as { packVersion?: string }).packVersion;
    const seeds = readdirSync("data/synthetic/seeds").filter((file) => file.endsWith(".json"));

    expect(seeds.length).toBeGreaterThanOrEqual(25);
    expect(versionIn("data/synthetic/config/pack.json")).toBe(PACK_VERSION);
    expect(seeds.filter((file) => versionIn(`data/synthetic/seeds/${file}`) !== PACK_VERSION)).toEqual([]);
  });
});

describe("T-SEED-07 counts", () => {
  it("holds at least 20 records, each with a title, a date and a linked stakeholder", () => {
    expect(seedRecords().length).toBeGreaterThanOrEqual(20);
    for (const record of seedRecords()) {
      expect(record.mockSeedForm.title, record.itemId).toBeTruthy();
      expect(typeof record.mockSeedForm.dateOffset, record.itemId).toBe("number");
      expect(record.mockSeedForm.linkedStakeholderRef, record.itemId).toMatch(/^GOV-[0-9]{3}$/);
    }
  });

  it("holds webhook events at 40 to 200 records, at least 4, with at least 2 out of order", () => {
    const expected = Math.max(4, Math.ceil((seedRecords().length * 40) / 200));
    const events = seedEvents();
    const byId = new Map(events.map((event) => [event.itemId, event.mockSeedForm]));
    const older = events.filter((event) => event.mockSeedForm.outOfOrderPairOf !== undefined);

    expect(events.length).toBe(expected);
    expect(older.length).toBeGreaterThanOrEqual(2);
    for (const event of older) {
      const newer = byId.get(String(event.mockSeedForm.outOfOrderPairOf));
      expect(newer?.recordId, event.itemId).toBe(event.mockSeedForm.recordId);
      expect(Number(newer?.changedAtOffsetMinutes), event.itemId).toBeGreaterThan(Number(event.mockSeedForm.changedAtOffsetMinutes));
      // The older change arrives after the newer one: that is what "out of order" means here.
      expect(Number(event.mockSeedForm.deliveryOrder), event.itemId).toBeGreaterThan(Number(newer?.deliveryOrder));
    }
  });

  it("holds the 4 filter plants and exactly 2 fault fixtures outside the counts", () => {
    expect(seedPlants().map((plant) => plant.dataClass).sort()).toEqual(["opinion", "opinion", "restricted", "restricted"]);
    expect(seedFaults().map((fault) => fault.itemId).sort()).toEqual(["FAULT-SYS-017-DUPLICATE", "FAULT-SYS-017-MALFORMED"]);
  });
});

describe("T-SEED-03 every record and event traces to the pack", () => {
  it("links each record to a pack commitment, its interaction and a stakeholder at that interaction", () => {
    const items = packItems();
    for (const record of seedRecords()) {
      const commitment = items.get(record.itemId);
      const interaction = items.get(String(record.mockSeedForm.madeIn));

      expect(commitment?.kind, record.itemId).toBe("commitment");
      expect(commitment?.commitment?.interactionId, record.itemId).toBe(record.mockSeedForm.madeIn);
      expect(interaction?.interaction?.links.map((link) => link.personId), record.itemId).toContain(record.mockSeedForm.linkedStakeholderRef);
    }
  });

  it("names a seeded record in each event, and leaves only the fault fixtures outside the pack", () => {
    const items = packItems();
    const productIds = new Set(seedRecords().map((record) => record.mockSeedForm.productId));

    for (const event of seedEvents()) expect(productIds.has(event.mockSeedForm.recordId), event.itemId).toBe(true);
    for (const item of saasSeed().records) expect(items.has(item.itemId), item.itemId).toBe(!isFault(item));
  });
});

describe("T-SEED-05 both forms carry the same content", () => {
  it("says the same in hub terms and in product terms for each record and plant", () => {
    for (const record of [...seedRecords(), ...seedPlants()]) {
      const hub = record.mockSeedForm;
      expect(record.realInterfaceForm, record.itemId).toEqual({
        id: hub.productId, subject: hub.title, occursOnOffsetDays: hub.dateOffset, contactRef: hub.linkedStakeholderRef,
        modifiedAtOffsetMinutes: hub.changedAtOffsetMinutes, simulatedMarking: "SIMULATED DATA",
      });
    }
  });

  it("says the same in both forms of each event", () => {
    for (const event of seedEvents()) {
      const hub = event.mockSeedForm;
      expect(event.realInterfaceForm, event.itemId).toEqual({
        eventId: hub.eventId, recordId: hub.recordId, changedAtOffsetMinutes: hub.changedAtOffsetMinutes,
        eventType: "record.changed", simulatedMarking: "SIMULATED DATA",
      });
      expect(hub.eventId).toBe(event.itemId);
    }
  });
});

/** What may not be in the seed outside the filter plants (regression guard). */
function unsafeContentIn(seed: SaasSeed): string[] {
  const problems: string[] = [];
  for (const item of seed.records.filter((record) => !isPlant(record))) {
    if (item.sensitivity === "restricted" || item.dataClass === "restricted" || item.dataClass === "opinion") problems.push(`${item.itemId} content`);
    if (item.scope.includes("retail-facing")) problems.push(`${item.itemId} ring-fenced scope`);
  }
  for (const item of seed.records) {
    const text = JSON.stringify([item.mockSeedForm, item.realInterfaceForm]);
    // No address, and no run of digits long enough to be a government, financial or health identifier.
    if (/@/.test(text) || /\d{8,}|\d{3}[ -]\d{3}[ -]\d{3}/.test(text)) problems.push(`${item.itemId} identifier`);
  }
  return problems;
}

describe("T-SEED-08 no unsafe content (regression guard)", () => {
  it("finds nothing restricted, opinion, ring-fenced or identifying outside the plants", () => {
    expect(unsafeContentIn(saasSeed())).toEqual([]);
  });

  it("is not blind: a record moved to a ring-fenced scope is reported", () => {
    const copy = saasSeed();
    copy.records[0] = { ...copy.records[0]!, scope: "retail-facing" };

    expect(unsafeContentIn(copy)).toEqual([`${copy.records[0].itemId} ring-fenced scope`]);
  });
});

describe("T-SEED-09 the build is repeatable", () => {
  it("builds the committed sys-017.json twice, byte for byte", () => {
    const build = (): string => {
      const built = buildLocalPack({ fixedSeed: "2026-12-01", configPath: "data/synthetic/config/pack.json" });
      return `${canonicalJson(built.seeds.find((seed) => seed.targetSysId === "SYS-017"))}\n`;
    };
    const first = build();

    expect(build()).toBe(first);
    expect(readFileSync(SAAS_SEED_PATH, "utf8")).toBe(first);
  }, 120_000);
});
