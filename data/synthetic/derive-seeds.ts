// Pack-to-mock seed derivation for FR-007 and FR-008, with routing by item (ADR-F048-02).
import { readFileSync } from "node:fs";
import type { MockSeed, MockSeedItem } from "./seed-access";
import type { PackItem, SyntheticDataPack } from "./types";

export interface SeedRouting {
  itemRules: Array<{ ruleId: string; kinds: string[]; sensitivity?: string; seedTargets: string[] }>;
  connectorSystems: Record<string, string>;
}

export interface CatalogueTarget {
  sysId: string;
  conId: string;
}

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

/** Derives one contract-conforming seed: the items routed to the target and its two fault fixtures (R9). */
export function deriveMockSeed(
  targetSysId: string,
  targetConId: string,
  packVersion: string,
  packId: string,
  items: readonly PackItem[],
  itemsToKeepOutOfCopies: ReadonlySet<string> = new Set(),
): MockSeed {
  const records = items.filter((item) => item.seedTargets.includes(targetSysId)).map((item) => deriveSeedItem(item));
  return {
    seedName: targetSysId.toLowerCase(),
    marker: "SIMULATED DATA",
    packId,
    packVersion,
    targetSysId,
    targetConId,
    records: [...records, ...createFaultFixtures(targetSysId, records, itemsToKeepOutOfCopies)],
  };
}

function deriveSeedItem(item: PackItem): MockSeedItem {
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
  const routed = pack.items.filter((item) => item.seedTargets.includes(seed.targetSysId));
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
