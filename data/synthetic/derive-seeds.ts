// Pack-to-mock seed derivation for FR-007 and FR-008.
import type { MockSeed, MockSeedItem } from "./seed-access";
import type { PackItem, SyntheticDataPack } from "./types";

/** Derives one contract-conforming seed for a catalogue target. */
export function deriveMockSeed(
  targetSysId: string,
  targetConId: string,
  packVersion: string,
  packId: string,
  items: readonly PackItem[],
): MockSeed {
  return {
    seedName: targetSysId.toLowerCase(),
    marker: "SIMULATED DATA",
    packId,
    packVersion,
    targetSysId,
    targetConId,
    records: items.map((item) => deriveSeedItem(item)),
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
  const packItemIds = new Set(pack.items.map((item) => item.itemId));
  if (seed.records.length !== pack.items.length) return false;
  const seedItemIds = new Set<string>();
  for (const record of seed.records) {
    if (!record || typeof record.itemId !== "string" || !packItemIds.has(record.itemId)) return false;
    if (seedItemIds.has(record.itemId)) return false;
    seedItemIds.add(record.itemId);
  }
  if (seedItemIds.size !== packItemIds.size) return false;
  for (const packItem of pack.items) {
    const seedRecord = seed.records.find((record) => record.itemId === packItem.itemId);
    if (!seedRecord) return false;
    if (seedRecord.scope !== packItem.scope) return false;
    if (seedRecord.sensitivity !== packItem.sensitivity) return false;
    if (JSON.stringify(seedRecord.realInterfaceForm) !== JSON.stringify(packItem.realInterfaceForm)) return false;
    if (JSON.stringify(seedRecord.mockSeedForm) !== JSON.stringify(packItem.mockSeedForm)) return false;
  }
  return true;
}
