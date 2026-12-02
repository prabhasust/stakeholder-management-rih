// Pack-to-mock seed derivation for FR-007 and FR-008, with routing by item (ADR-F048-02).
import { readFileSync } from "node:fs";
import { FLOW_DEFINITIONS, FLOWS_SERVICE_PERSONA } from "./flow-run-items";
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

export interface SeedRouting {
  itemRules: Array<{ ruleId: string; kinds: string[]; sensitivity?: string; seedTargets: string[] }>;
  connectorSystems: Record<string, string>;
}

export interface CatalogueTarget {
  sysId: string;
  conId: string;
}

const FLOWS_TARGET = "SYS-007";

/** Reads the routing table (data-model section 3). */
export function loadSeedRouting(path = "data/synthetic/config/seed-routing.json"): SeedRouting {
  return JSON.parse(readFileSync(path, "utf8")) as SeedRouting;
}

/** Reads the seeded systems from the catalogue. SYS-011 and SYS-012 are not seeded (SYN-SEED-01). */
export function readCatalogueTargets(cataloguePath = "governance/semantics/integration-catalogue.yaml"): CatalogueTarget[] {
  const blocks = readFileSync(cataloguePath, "utf8").split(/\n\s+- id: /).slice(1);
  const targets: CatalogueTarget[] = [];
  for (const block of blocks) {
    const sysId = block.match(/^(SYS-[0-9]+)/)?.[1];
    const conId = block.match(/connector: "(CON-[0-9]+)"/)?.[1];
    if (sysId && conId && sysId !== "SYS-011" && sysId !== "SYS-012") targets.push({ sysId, conId });
  }
  return targets;
}

/** The seeds an ordinary item goes to (rules R1 to R4 and R7). A plant is routed by its own connector. */
export function routeItem(item: Pick<PackItem, "kind" | "sensitivity">, routing: SeedRouting): string[] {
  const targets = routing.itemRules
    .filter((rule) => rule.kinds.includes(item.kind) && (rule.sensitivity === undefined || rule.sensitivity === item.sensitivity))
    .flatMap((rule) => rule.seedTargets);
  return [...new Set(targets)];
}

/** The system that holds a connector's seed. */
export function systemOfConnector(routing: SeedRouting, connectorId: string): string {
  const sysId = routing.connectorSystems[connectorId];
  if (!sysId) throw new Error(`pack-check-failed item-routing ${connectorId}`);
  return sysId;
}

/** The pack items one target is seeded with: the items routed to it. */
export function itemsForTarget(targetSysId: string, items: readonly PackItem[]): PackItem[] {
  return items.filter((item) => item.seedTargets.includes(targetSysId));
}

/**
 * Derives one contract-conforming seed: the items routed to the target and its two fault fixtures (R9).
 * Every seed follows the same rule, the flows seed (F-012) included: the fixtures sit inside the records.
 */
export function deriveMockSeed(
  targetSysId: string,
  targetConId: string,
  packVersion: string,
  packId: string,
  items: readonly PackItem[],
  itemsToKeepOutOfCopies: ReadonlySet<string> = new Set(),
): MockSeed {
  const targetItems = itemsForTarget(targetSysId, items);
  const seed: MockSeed = {
    seedName: targetSysId.toLowerCase(),
    marker: "SIMULATED DATA",
    packId,
    packVersion,
    targetSysId,
    targetConId,
    records: [],
  };
  const records = targetItems.map((item) => deriveSeedItem(item));
  // A copy of the flows access plant would carry its marker, so the duplicate fixture copies an ordinary run.
  const keepOut = new Set([...itemsToKeepOutOfCopies, ...targetItems.filter((item) => item.accessPlant === true).map((item) => item.itemId)]);
  const withFixtures = [...records, ...createFaultFixtures(targetSysId, records, keepOut)];
  // The flows mock also needs the flows it knows and their trigger names (F-012).
  return targetSysId === FLOWS_TARGET
    ? { ...seed, flows: FLOW_DEFINITIONS.map((flow) => ({ ...flow })), records: withFixtures }
    : { ...seed, records: withFixtures };
}

function deriveSeedItem(item: PackItem): MockSeedItem {
  if (item.kind === "flow-run") return deriveFlowSeedItem(item);
  if (item.kind === "directory") return deriveDirectorySeedItem(item);
  return {
    itemId: item.itemId,
    scope: item.scope,
    sensitivity: item.sensitivity,
    responsiblePersonId: item.plant?.plantKind === "access" ? "MOCK-TEST-PERSONA" : "MOCK-READONLY-PERSONA",
    permittedViewers: item.permittedViewers,
    dateOffset: item.dateOffsetDays,
    realInterfaceForm: item.realInterfaceForm,
    mockSeedForm: item.mockSeedForm,
    rebasingRuleId: item.rebasingRuleId ?? "rebasing-t",
    simulatedMarking: true,
    sentiment: item.sentiment ?? null,
    dataClass: item.dataClass,
  };
}

// A directory item (F-004, content type 24) carries the identity fields the identity seed schema names. The fields that
// apply only to a user are left out of a group and a membership.
function deriveDirectorySeedItem(item: PackItem): MockSeedItem {
  const detail = item.directory as NonNullable<PackItem["directory"]>;
  const isUser = detail.itemKind === "user";
  return {
    itemId: item.itemId,
    itemKind: detail.itemKind,
    tenantKey: detail.tenantKey,
    ...(isUser ? {
      accountKind: detail.accountKind,
      personaKey: detail.personaKey ?? null,
      storylineRole: detail.storylineRole ?? null,
      joinedOffsetDays: detail.joinedOffsetDays ?? null,
      leftOffsetDays: detail.leftOffsetDays ?? null,
    } : {}),
    scope: item.scope,
    sensitivity: item.sensitivity,
    responsiblePersonId: detail.responsiblePersonId,
    permittedViewers: item.permittedViewers,
    dateOffset: item.dateOffsetDays,
    realInterfaceForm: item.realInterfaceForm,
    mockSeedForm: item.mockSeedForm,
    rebasingRuleId: item.rebasingRuleId ?? "rebasing-t",
    simulatedMarking: true,
    dataClass: item.dataClass,
  };
}

// An ordinary flow run is visible only to the background service identity; the access plant only to the test persona (FR-017).
function deriveFlowSeedItem(item: PackItem): MockSeedItem {
  return {
    itemId: item.itemId,
    kind: "flow-run",
    scope: item.scope,
    sensitivity: item.sensitivity,
    responsiblePersonId: item.accessPlant === true ? "MOCK-TEST-PERSONA" : FLOWS_SERVICE_PERSONA,
    permittedViewers: item.permittedViewers,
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

/** One duplicate and one malformed record, marked so a consumer skips them outside a failure scenario (FR-002). */
function createFaultFixtures(sysId: string, records: readonly MockSeedItem[], itemsToKeepOutOfCopies: ReadonlySet<string>): MockSeedItem[] {
  const original = records.find((record) => !itemsToKeepOutOfCopies.has(record.itemId));
  const duplicateId = `FAULT-${sysId}-DUPLICATE`;
  const malformedId = `FAULT-${sysId}-MALFORMED`;
  const ordinary = { scope: "network", sensitivity: "general" as const, responsiblePersonId: "MOCK-READONLY-PERSONA", permittedViewers: ["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"], dateOffset: 0, rebasingRuleId: "rebasing-t", simulatedMarking: true as const, sentiment: null };
  const duplicate: MockSeedItem = original
    ? { ...structuredClone(original), itemId: duplicateId, mockSeedForm: { ...structuredClone(original.mockSeedForm), faultFixtureId: duplicateId, fault: "duplicate", duplicateOf: original.itemId } }
    : { ...ordinary, itemId: duplicateId, realInterfaceForm: {}, mockSeedForm: { faultFixtureId: duplicateId, fault: "duplicate", duplicateOf: null } };
  const malformed: MockSeedItem = { ...ordinary, itemId: malformedId, realInterfaceForm: {}, mockSeedForm: { faultFixtureId: malformedId, fault: "malformed", payload: "{\"unfinished\": [1, 2" } };
  return [duplicate, malformed];
}

/** True when a seed record is one of the listed fault fixtures. */
export function isFaultFixture(record: { mockSeedForm: Record<string, unknown> }): boolean {
  return typeof record.mockSeedForm.faultFixtureId === "string";
}

/** Rejects a seed that is not exactly the items routed to it, or that names another pack or version (DEC-06). */
export function reconcileSeedWithPack(pack: Pick<SyntheticDataPack, "packId" | "packVersion" | "items">, seed: MockSeed): boolean {
  if (seed.packId !== pack.packId || seed.packVersion !== pack.packVersion) return false;
  if (!seed.seedName || !/^[-A-Za-z0-9]+$/.test(seed.seedName)) return false;
  if (!/^SYS-[0-9]+$/.test(seed.targetSysId) || !/^CON-[0-9]+$/.test(seed.targetConId)) return false;
  if (!Array.isArray(seed.records)) return false;
  const routed = itemsForTarget(seed.targetSysId, pack.items);
  const found = seed.records.filter((record) => !isFaultFixture(record));
  if (found.length !== routed.length) return false;
  const byId = new Map(found.map((record) => [record.itemId, record]));
  if (byId.size !== found.length) return false;
  return routed.every((item) => {
    const record = byId.get(item.itemId);
    return record !== undefined
      && record.scope === item.scope
      && record.sensitivity === item.sensitivity
      && JSON.stringify(record.realInterfaceForm) === JSON.stringify(item.realInterfaceForm)
      && JSON.stringify(record.mockSeedForm) === JSON.stringify(item.mockSeedForm);
  });
}

// F-008 (FR-033, FR-035). Kept from F-008's build on the F-003 generator. The base branch's F-048 generator does not
// call these yet: wiring the SYS-010 seed into the routed pack is a design decision recorded at the F-008 gate.
const SYS_010_CONNECTOR_ID = "CON-12";
const REBASING_RULE_ID = "rebasing-t";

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
