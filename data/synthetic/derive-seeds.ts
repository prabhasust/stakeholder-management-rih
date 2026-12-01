// Pack-to-mock seed derivation for FR-007 and FR-008, and the F-008 SYS-010 seed and answer-key entries (FR-033, FR-035).
import { createAuditItems, MOCK_READONLY_PERSONA, MOCK_TEST_PERSONA } from "./audit-items";
import { createDocumentLabelItems, toSeedItem } from "./document-labels";
import type {
  ConnectorAnswerKeyEntry,
  DocumentLabelItem,
  AuditEventItem,
  ElevationScenarioInput,
  SecurityEventInput,
  Sys010Item,
} from "./pack-additions-types";
import type { MockSeed, MockSeedItem } from "./seed-access";
import { createStaffAccounts } from "./staff-accounts";
import type { PackItem, SyntheticDataPack } from "./types";

const SYS_010_CONNECTOR_ID = "CON-12";
const REBASING_RULE_ID = "rebasing-t";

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

/** The items of the SYS-010 seed: the audit events, then the document labels with their two forms. */
export function createSys010Items(packItems: readonly PackItem[]): Sys010Item[] {
  return [
    ...createAuditItems(packItems, createStaffAccounts()),
    ...createDocumentLabelItems(packItems).map(toSeedItem),
  ];
}

/** Derives the SYS-010 seed. It replaces the generic items F-003 derived for this target (FR-033). */
export function deriveSys010Seed(packId: string, packVersion: string, items: readonly Sys010Item[]): MockSeed {
  return {
    seedName: "sys-010",
    marker: "SIMULATED DATA",
    packId,
    packVersion,
    targetSysId: "SYS-010",
    targetConId: SYS_010_CONNECTOR_ID,
    records: items.map((item) => ({ ...item, rebasingRuleId: REBASING_RULE_ID })),
  };
}

function describeViewers(item: AuditEventItem | DocumentLabelItem): string {
  const refused = item.permittedViewers.includes(MOCK_TEST_PERSONA) ? MOCK_READONLY_PERSONA : MOCK_TEST_PERSONA;
  return `Returned to ${item.permittedViewers.join(" and ")}; not returned to ${refused}`;
}

/**
 * Answer-key entries for every item an F-008 connector test uses (SYN-KEY-06). The key is read by tests only:
 * the hub never loads it (SYN-KEY-04). Inputs for the monitoring and privileged access mocks are seeded nowhere.
 */
export function deriveConnectorAnswerKeyEntries(
  auditItems: readonly AuditEventItem[],
  labelItems: readonly DocumentLabelItem[],
  securityInputs: readonly SecurityEventInput[],
  elevationInputs: readonly ElevationScenarioInput[],
): ConnectorAnswerKeyEntry[] {
  const auditEntries = auditItems.map((item): ConnectorAnswerKeyEntry => ({
    itemId: item.itemId,
    seededBackends: ["SYS-010"],
    expectedConnectorResults: [
      { test: "US3-1 read audit events", expected: `Taken once as ${item.operation} on ${item.objectItemId}, scope ${item.scope}, sensitivity ${item.sensitivity}` },
      ...(item.accessPlant ? [{ test: "US3-5 access plant", expected: describeViewers(item) }] : []),
    ],
  }));
  const labelEntries = labelItems.map((item): ConnectorAnswerKeyEntry => ({
    itemId: item.itemId,
    seededBackends: ["SYS-010"],
    expectedConnectorResults: [
      { test: "US3-3 read the labels of a document", expected: `Drive ${item.driveId}, item ${item.itemIdInDrive}, sensitivity ${item.sensitivity}` },
      ...(item.accessPlant ? [{ test: "US3-7 access plant", expected: describeViewers(item) }] : []),
    ],
  }));
  const securityEntries = securityInputs.map((input): ConnectorAnswerKeyEntry => ({
    itemId: input.inputId,
    seededBackends: [],
    expectedConnectorResults: [{
      test: `${input.userStory} alert rules`,
      expected: `Alerts raised: ${input.expectedAlerts.length > 0 ? input.expectedAlerts.join(", ") : "none"}`,
    }],
  }));
  const elevationEntries = elevationInputs.map((input): ConnectorAnswerKeyEntry => ({
    itemId: input.inputId,
    seededBackends: [],
    expectedConnectorResults: [{
      test: `${input.userStory} elevation outcome`,
      expected: [
        `Outcome ${input.expectedOutcome}`,
        ...(input.expectedRefusalCode ? [`refusal ${input.expectedRefusalCode}`] : []),
        `steps ${input.expectedSteps.join(", ")}`,
      ].join("; "),
    }],
  }));
  return [...auditEntries, ...labelEntries, ...securityEntries, ...elevationEntries];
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
