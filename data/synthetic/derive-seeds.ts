// Pack-to-mock seed derivation for FR-007 and FR-008.
import { createFlowFaultFixtures, FLOW_DEFINITIONS, FLOWS_SERVICE_PERSONA } from "./flow-run-items";
import type { MockSeed, MockSeedItem } from "./seed-access";
import type { PackItem, SyntheticDataPack } from "./types";

const FLOWS_TARGET = "SYS-007";

/** The pack items one target is seeded with: flow runs for the flows target, everything else for the others. */
export function itemsForTarget(targetSysId: string, items: readonly PackItem[]): PackItem[] {
  return items.filter((item) => (targetSysId === FLOWS_TARGET) === (item.kind === "flow-run"));
}

/** Derives one contract-conforming seed for a catalogue target. */
export function deriveMockSeed(
  targetSysId: string,
  targetConId: string,
  packVersion: string,
  packId: string,
  items: readonly PackItem[],
): MockSeed {
  const targetItems = itemsForTarget(targetSysId, items);
  const seed: MockSeed = {
    seedName: targetSysId.toLowerCase(),
    marker: "SIMULATED DATA",
    packId,
    packVersion,
    targetSysId,
    targetConId,
    records: targetItems.map((item) => (item.kind === "flow-run" ? deriveFlowSeedItem(item) : deriveSeedItem(item))),
  };
  if (targetSysId !== FLOWS_TARGET) return seed;
  // Fault fixtures sit beside the records, not in them, so volume counts leave them out (SYN-CHK-19).
  return { ...seed, flows: FLOW_DEFINITIONS.map((flow) => ({ ...flow })), faultFixtures: createFlowFaultFixtures(targetItems) };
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

// A flow run is visible only to the background service persona, so the access plant can be checked (FR-017).
function deriveFlowSeedItem(item: PackItem): MockSeedItem {
  return {
    itemId: item.itemId,
    kind: "flow-run",
    scope: item.scope,
    sensitivity: item.sensitivity,
    responsiblePersonId: FLOWS_SERVICE_PERSONA,
    permittedViewers: [FLOWS_SERVICE_PERSONA],
    accessPlant: item.accessPlant === true,
    dataClass: item.dataClass,
    startOffsetMinutes: item.startOffsetMinutes,
    endOffsetMinutes: item.endOffsetMinutes,
    realInterfaceForm: item.realInterfaceForm,
    mockSeedForm: item.mockSeedForm,
    rebasingRuleId: item.rebasingRuleId ?? "rebasing-t",
    simulatedMarking: true,
  };
}

/** Rejects a seed that references an item not present in the source pack. */
export function reconcileSeedWithPack(pack: Pick<SyntheticDataPack, "packId" | "packVersion" | "items">, seed: MockSeed): boolean {
  if (seed.packId !== pack.packId || seed.packVersion !== pack.packVersion) return false;
  if (!seed.seedName || !/^[-A-Za-z0-9]+$/.test(seed.seedName)) return false;
  if (!/^SYS-[0-9]+$/.test(seed.targetSysId) || !/^CON-[0-9]+$/.test(seed.targetConId)) return false;
  const targetItems = itemsForTarget(seed.targetSysId, pack.items);
  if (!Array.isArray(seed.records) || (targetItems.length > 0 && seed.records.length === 0)) return false;
  const packItemIds = new Set(targetItems.map((item) => item.itemId));
  if (seed.records.length !== targetItems.length) return false;
  const seedItemIds = new Set<string>();
  for (const record of seed.records) {
    if (!record || typeof record.itemId !== "string" || !packItemIds.has(record.itemId)) return false;
    if (seedItemIds.has(record.itemId)) return false;
    seedItemIds.add(record.itemId);
  }
  if (seedItemIds.size !== packItemIds.size) return false;
  for (const packItem of targetItems) {
    const seedRecord = seed.records.find((record) => record.itemId === packItem.itemId);
    if (!seedRecord) return false;
    if (seedRecord.scope !== packItem.scope) return false;
    if (seedRecord.sensitivity !== packItem.sensitivity) return false;
    if (JSON.stringify(seedRecord.realInterfaceForm) !== JSON.stringify(packItem.realInterfaceForm)) return false;
    if (JSON.stringify(seedRecord.mockSeedForm) !== JSON.stringify(packItem.mockSeedForm)) return false;
  }
  return true;
}
