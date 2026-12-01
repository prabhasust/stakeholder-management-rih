// Pack-to-mock seed derivation for FR-007 and FR-008.
import { createFaultFixtures, deriveHubSeedItem } from "./hub-records";
import type { MockSeed, MockSeedItem } from "./seed-access";
import type { PackItem, SyntheticDataPack } from "./types";

const RECORDS_TARGET = "SYS-006";

/**
 * Chooses the pack items one target is seeded with (ADR-004). The records store (SYS-006) holds
 * the hub records; every other target holds the items it held before. A pack with no hub records
 * seeds every target with every item, as F-003 did.
 */
export function selectItemsForTarget(targetSysId: string, items: readonly PackItem[]): PackItem[] {
  if (!items.some((item) => item.hubRecord)) return [...items];
  return items.filter((item) => Boolean(item.hubRecord) === (targetSysId === RECORDS_TARGET));
}

/** The two fault fixtures SYS-006 holds beyond the pack's items (FR-041); no other target has any. */
function faultFixturesFor(targetSysId: string, items: readonly PackItem[]): MockSeedItem[] {
  return targetSysId === RECORDS_TARGET && items.some((item) => item.hubRecord) ? createFaultFixtures() : [];
}

/** Derives one contract-conforming seed for a catalogue target. */
export function deriveMockSeed(
  targetSysId: string,
  targetConId: string,
  packVersion: string,
  packId: string,
  items: readonly PackItem[],
): MockSeed {
  const selected = selectItemsForTarget(targetSysId, items);
  return {
    seedName: targetSysId.toLowerCase(),
    marker: "SIMULATED DATA",
    packId,
    packVersion,
    targetSysId,
    targetConId,
    records: [
      ...selected.map((item) => (item.hubRecord ? deriveHubSeedItem(item) : deriveSeedItem(item))),
      ...faultFixturesFor(targetSysId, items),
    ],
  };
}

function deriveSeedItem(item: PackItem): MockSeedItem {
  return {
    itemId: item.itemId,
    scope: item.scope,
    sensitivity: item.sensitivity,
    responsiblePersonId: "MOCK-READONLY-PERSONA",
    permittedViewers: ["MOCK-READONLY-PERSONA"],
    dateOffset: 0,
    realInterfaceForm: item.realInterfaceForm,
    mockSeedForm: item.mockSeedForm,
    rebasingRuleId: item.rebasingRuleId ?? "rebasing-t",
    simulatedMarking: true,
    sentiment: item.sentiment ?? null,
    dataClass: item.dataClass,
  };
}

/** Rejects a seed that references an item not present in the source pack. */
export function reconcileSeedWithPack(pack: Pick<SyntheticDataPack, "packId" | "packVersion" | "items">, seed: MockSeed): boolean {
  if (seed.packId !== pack.packId || seed.packVersion !== pack.packVersion) return false;
  if (!seed.seedName || !/^[-A-Za-z0-9]+$/.test(seed.seedName)) return false;
  if (!/^SYS-[0-9]+$/.test(seed.targetSysId) || !/^CON-[0-9]+$/.test(seed.targetConId)) return false;
  if (!Array.isArray(seed.records) || (pack.items.length > 0 && seed.records.length === 0)) return false;
  const selected = selectItemsForTarget(seed.targetSysId, pack.items);
  const faultFixtures = seed.records.filter((record) => record.itemId.startsWith("FAULT-SYS006-"));
  if (faultFixtures.length !== faultFixturesFor(seed.targetSysId, pack.items).length) return false;
  const packItemIds = new Set(selected.map((item) => item.itemId));
  const seededRecords = seed.records.filter((record) => !faultFixtures.includes(record));
  if (seededRecords.length !== selected.length) return false;
  const seedItemIds = new Set<string>();
  for (const record of seededRecords) {
    if (!record || typeof record.itemId !== "string" || !packItemIds.has(record.itemId)) return false;
    if (seedItemIds.has(record.itemId)) return false;
    seedItemIds.add(record.itemId);
  }
  if (seedItemIds.size !== packItemIds.size) return false;
  for (const packItem of selected) {
    const seedRecord = seededRecords.find((record) => record.itemId === packItem.itemId);
    if (!seedRecord) return false;
    if (seedRecord.scope !== packItem.scope) return false;
    if (seedRecord.sensitivity !== packItem.sensitivity) return false;
    if (JSON.stringify(seedRecord.realInterfaceForm) !== JSON.stringify(packItem.realInterfaceForm)) return false;
    if (JSON.stringify(seedRecord.mockSeedForm) !== JSON.stringify(packItem.mockSeedForm)) return false;
  }
  return true;
}
