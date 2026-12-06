// Records seed derived from the pack (T-SEED-01, T-SEED-02, T-SEED-08, T-SEED-09; SC-006).
// FR-036, FR-037, FR-042, SYN-SEED-01, SYN-SEED-02, SYN-SEED-05, SYN-SAF-10, SYN-SAF-11, SIM-DAT-09.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { createHubRecordItems } from "../../data/synthetic/hub-records";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { configuredPackVersion, countBy, entitySetOf, entitySetOfPackItem, isFaultFixture, loadPack, loadRecordsSeed } from "../support/records-fixtures";

describe("T-SEED-01 the pack's hub records are the same on every run", () => {
  it("creates byte-identical hub records twice", () => {
    expect(canonicalJson(createHubRecordItems())).toBe(canonicalJson(createHubRecordItems()));
  });
});

describe("T-SEED-02 every seed item carries its access fields and the pack version", () => {
  const seed = loadRecordsSeed();
  const pack = loadPack();

  it("names the pack version of the pack file", () => {
    expect(pack.packVersion).toBe(configuredPackVersion());
    expect(seed.packVersion).toBe(pack.packVersion);
  });

  it("gives each item scope, sensitivity, responsible person and at least one permitted viewer", () => {
    // F-006 (T031 (d)): a seeded hub user is named by its hub user id from the identity seed.
    const hubUserIds = new Set(seededUsers().map((user) => user.hubUserId));
    expect(hubUserIds.has("SEED-USER-004")).toBe(false);
    expect(hubUserIds.has("00000000-0000-4000-8000-0000000000ff")).toBe(false);
    for (const record of seed.records) {
      expect(record.scope, record.itemId).toBeTruthy();
      expect(["general", "sensitive", "restricted"], record.itemId).toContain(record.sensitivity);
      // The fault fixtures are F-048's and name a mock persona; every other row names a seeded hub user.
      if (!isFaultFixture(record)) expect(hubUserIds.has(record.responsiblePersonId), `${record.itemId} ${record.responsiblePersonId}`).toBe(true);
      expect(record.permittedViewers.length, record.itemId).toBeGreaterThan(0);
    }
  });

  it("marks every item simulated", () => {
    expect(seed.marker).toBe("SIMULATED DATA");
    for (const record of seed.records) expect(record.simulatedMarking, record.itemId).toBe(true);
  });
});

describe("T-SEED-08 the seed holds the pack's items and nothing else but the 2 fault fixtures", () => {
  const seed = loadRecordsSeed();
  const pack = loadPack();
  // Every pack item routed to SYS-006: the hub-only records and the pack's own interactions, commitments and access plants.
  const hubItems = pack.items.filter((item) => entitySetOfPackItem(item) !== undefined);
  const seedItems = seed.records.filter((record) => !isFaultFixture(record));

  it("holds exactly 2 fault fixtures, left out of every count", () => {
    expect(seed.records.filter(isFaultFixture).map((record) => record.itemId).sort())
      .toEqual(["FAULT-SYS-006-DUPLICATE", "FAULT-SYS-006-MALFORMED"]);
    expect(hubItems.some((item) => item.itemId.startsWith("FAULT-"))).toBe(false);
  });

  it("makes every seed item an item of the pack", () => {
    const packIds = new Set(pack.items.map((item) => item.itemId));
    for (const record of seedItems) expect(packIds.has(record.itemId), record.itemId).toBe(true);
  });

  it("holds the same count per table as the pack, in both directions", () => {
    const seedCounts = countBy(seedItems, entitySetOf);
    const packCounts = countBy(hubItems, (item) => entitySetOfPackItem(item)!);
    expect(seedCounts).toEqual(packCounts);
  });

  it("fails when a pack item is missing from the seed", () => {
    const seededIds = new Set(seedItems.map((record) => record.itemId));
    const missing = hubItems.filter((item) => !seededIds.has(item.itemId)).map((item) => item.itemId);
    expect(missing).toEqual([]);
  });
});

describe("T-SEED-09 new hub-record text is in the writing audit (SYN-GEN-01, SYN-GEN-07)", () => {
  it("has an audit entry for every hub-record item", () => {
    const audit = JSON.parse(readFileSync("data/synthetic/answer-key/writing-audit.json", "utf8")) as Array<{ itemId: string; modelSetting: string }>;
    const audited = new Map(audit.map((entry) => [entry.itemId, entry]));
    for (const item of loadPack().items.filter((candidate) => candidate.hubRecord)) {
      expect(audited.has(item.itemId), item.itemId).toBe(true);
      expect(audited.get(item.itemId)!.modelSetting).toContain("build-time coding agent");
    }
  });
});
