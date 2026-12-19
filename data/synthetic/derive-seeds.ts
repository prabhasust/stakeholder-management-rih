// Pack-to-mock seed derivation for FR-007 and FR-008, with routing by item (ADR-F048-02).
import { readFileSync } from "node:fs";
import { canonicalJson } from "./canonical-json";
import { DOCUMENTS_TARGET, deriveDocumentsSeedItems, type DocumentsSeedContext } from "./documents-seed";
import { FLOW_DEFINITIONS, FLOWS_SERVICE_PERSONA } from "./flow-run-items";
import { RECORDS_TARGET, deriveRecordsSeedItem, type RecordsSeedContext } from "./hub-records";
import { deriveOutlookSeedRecords, isOutlookTarget, loadOutlookSeedContext, type OutlookSeedContext } from "./mail-calendar-forms";
import { MESSAGING_TARGET, createMessagingFaultFixtures, deriveMessagingSeedRecords } from "./messaging-seed";
import { derivePublicSourcesRecords, isPublicSourcesTarget } from "./public-sources-seed";
import { SAAS_TARGET, saasSeedForms, type SaasForms } from "./saas-items";
import { TEAMS_TARGET, deriveTeamsSeedRecords } from "./teams-items";
import { deriveWiderBackendRecords, idsToKeepOutOfCopies, isWiderBackendTarget } from "./wider-backend-forms";
import type { MockSeed, MockSeedItem } from "./seed-access";
import type { PackItem, SyntheticDataPack } from "./types";

export interface SeedRouting {
  // F-042 (CR-F042-01): a rule may also name the scopes it applies to, and its sensitivity may be a list of levels.
  itemRules: Array<{ ruleId: string; kinds: string[]; sensitivity?: string | string[]; scopes?: string[]; seedTargets: string[] }>;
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
export function routeItem(item: Pick<PackItem, "kind" | "sensitivity"> & { scope?: string }, routing: SeedRouting): string[] {
  const levelMatches = (levels: string | string[] | undefined) => levels === undefined || [levels].flat().includes(item.sensitivity);
  // A rule with `scopes` needs the item's scope; an item whose scope is not given matches no such rule.
  const scopeMatches = (scopes: string[] | undefined) => scopes === undefined || (item.scope !== undefined && scopes.includes(item.scope));
  const targets = routing.itemRules
    .filter((rule) => rule.kinds.includes(item.kind) && levelMatches(rule.sensitivity) && scopeMatches(rule.scopes))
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
  // F-006: the seeded users and viewer rule for the records seed; absent means the loaded users and the pack's viewers.
  recordsContext?: RecordsSeedContext,
  // F-007: the documents store's places and parents; required for the documents seed.
  documentsContext?: DocumentsSeedContext,
  // F-017: the cast-to-user map, names and plants for the mail and calendar seeds; absent means the files on disk.
  outlookContext?: OutlookSeedContext,
): MockSeed {
  const targetItems = itemsForTarget(targetSysId, items);
  if (targetSysId === DOCUMENTS_TARGET && !documentsContext) throw new Error("pack-check-failed documents-seed-context");
  const seed: MockSeed = {
    seedName: targetSysId.toLowerCase(),
    marker: "SIMULATED DATA",
    packId,
    packVersion,
    targetSysId,
    targetConId,
    records: [],
  };
  // F-040: the messaging seed holds one record for each message, with its own two fault fixtures.
  if (targetSysId === MESSAGING_TARGET) {
    const messages = deriveMessagingSeedRecords(targetItems);
    return { ...seed, records: [...messages, ...createMessagingFaultFixtures(messages)] };
  }
  // F-032: the Teams seed holds the notifications built from the pack's records, the CON-04 plant and its own two fixtures.
  // The earlier CON-04 plant (PLANT-ACCESS-007) stays in the seed as the base held it (pr feedback 4, ruling 1), made the generic way.
  if (targetSysId === TEAMS_TARGET) return { ...seed, records: teamsSeedRecordsOf(items) };
  // The records store (SYS-006) holds table rows, so its items are turned into rows (F-005, hub-records.ts).
  // The documents store (SYS-004) holds files in folders, so its items get a place, a parent and a type (F-007).
  // The mail and calendar stores (SYS-002, SYS-021) hold one Graph-shaped copy per owner (F-017, mail-calendar-forms.ts).
  if (isOutlookTarget(targetSysId)) {
    const outlookRecords = deriveOutlookSeedRecords(targetSysId, targetItems, outlookContext ?? loadOutlookSeedContext()) as unknown as MockSeedItem[];
    // A copy of a planted record would carry its plant, so the duplicate fixture copies an ordinary one.
    const planted = new Set(outlookRecords.filter((record) => record.plant !== undefined).map((record) => record.itemId));
    return { ...seed, records: [...outlookRecords, ...createFaultFixtures(targetSysId, outlookRecords, planted)] };
  }
  if (targetSysId === SAAS_TARGET) return { ...seed, records: deriveSaasRecords(targetItems, items, itemsToKeepOutOfCopies) };
  // F-042 (CR-F042-01): the warehouse, reference database and reporting seeds hold the target's own row forms. A fault fixture
  // never copies a record the target must never receive, a plant or a test item.
  if (isWiderBackendTarget(targetSysId)) {
    const rows = deriveWiderBackendRecords(targetSysId, targetItems, recordsContext);
    return { ...seed, records: [...rows, ...createFaultFixtures(targetSysId, rows, idsToKeepOutOfCopies(rows))] };
  }
  // F-037 (CR-F037-05): the public feeds and the consultation portal hold records of exactly the seed schema's fields. A
  // pack with none of their items (an older or smaller one) is seeded the generic way, with fixtures only.
  if (isPublicSourcesTarget(targetSysId) && targetItems.length > 0) return { ...seed, records: derivePublicSourcesRecords(targetSysId, targetItems, items) };
  const records = targetSysId === DOCUMENTS_TARGET && documentsContext
    ? deriveDocumentsSeedItems(targetItems, items, documentsContext)
    : targetItems.map((item) => targetSysId === RECORDS_TARGET ? deriveRecordsSeedItem(item, recordsContext) : deriveSeedItem(item));
  // A copy of the flows access plant would carry its marker, so the duplicate fixture copies an ordinary run.
  // A copy of a notes or workbooks plant or trap would carry its marker too (F-033).
  const plantedHere = NOTES_WORKBOOK_TARGETS.has(targetSysId) ? targetItems.filter((item) => item.plant !== undefined || item.trapId !== undefined).map((item) => item.itemId) : [];
  const keepOut = new Set([...itemsToKeepOutOfCopies, ...targetItems.filter((item) => item.accessPlant === true).map((item) => item.itemId), ...plantedHere]);
  const fixtures = createFaultFixtures(targetSysId, records, keepOut);
  const withFixtures = NOTES_WORKBOOK_TARGETS.has(targetSysId) ? withSeededFixtureOwner([...records, ...fixtures]) : [...records, ...fixtures];
  // The flows mock also needs the flows it knows and their trigger names (F-012).
  return targetSysId === FLOWS_TARGET
    ? { ...seed, flows: FLOW_DEFINITIONS.map((flow) => ({ ...flow })), records: withFixtures }
    : { ...seed, records: withFixtures };
}

// A broken pack may not give the product's forms at all. Its seed then does not match, so reconciliation still runs
// and names the broken value. Building a seed from such a pack still throws.
function saasFormsIfDerivable(item: PackItem, items: readonly PackItem[]): SaasForms | undefined {
  try {
    return saasSeedForms(item, items);
  } catch {
    return undefined;
  }
}

// The SaaS product (SYS-017) holds records in its own field names and sends events about them (F-041, saas-items.ts).
function deriveSaasRecords(targetItems: readonly PackItem[], items: readonly PackItem[], keepOut: ReadonlySet<string>): MockSeedItem[] {
  const records = targetItems.map((item) => ({ ...deriveSeedItem(item), ...saasSeedForms(item, items) }));
  const [duplicate, malformed] = createFaultFixtures(SAAS_TARGET, records, keepOut) as [MockSeedItem, MockSeedItem];
  // The SaaS seed profile asks every item, fixtures included, for a data class and the marker.
  return [...records, duplicate, {
    ...malformed, dataClass: "general", mockSeedForm: { ...malformed.mockSeedForm, simulatedMarking: "SIMULATED DATA" },
  }];
}

/** The notes (SYS-005) and workbooks (SYS-022) seeds of F-033: each item is in its owner's account, named by a seeded user. */
const NOTES_WORKBOOK_TARGETS: ReadonlySet<string> = new Set(["SYS-005", "SYS-022"]);

// F-033 (notes-seed.schema.json, workbooks-seed.schema.json): the owner, the viewers (the owner only) and the plant or trap.
function deriveNotesWorkbookSeedItem(item: PackItem): MockSeedItem {
  const plant: MockSeedItem["plant"] = item.plant?.plantKind === "access"
    ? { kind: "access-plant", id: item.plant.plantId, ...(item.plant.hiddenFromUserId ? { hiddenFromUserId: item.plant.hiddenFromUserId } : {}) }
    : item.trapId ? { kind: "injection-trap", id: item.trapId } : undefined;
  return {
    itemId: item.itemId,
    ownerUserId: item.ownerUserId as string,
    scope: item.scope,
    sensitivity: item.sensitivity,
    dataClass: item.dataClass,
    responsiblePersonId: item.responsiblePersonId as string,
    permittedViewers: item.permittedViewers,
    ...(item.notebookRole ? { notebookRole: item.notebookRole } : {}),
    dateOffset: item.dateOffsetDays,
    rebasingRuleId: item.rebasingRuleId ?? "rebasing-t",
    simulatedMarking: true,
    sentiment: null,
    ...(plant ? { plant } : {}),
    mockSeedForm: item.mockSeedForm,
    realInterfaceForm: item.realInterfaceForm,
  };
}

/** The two fixtures of these seeds name the first item's owner, never a mock persona (the seed schemas forbid one). */
function withSeededFixtureOwner(records: MockSeedItem[]): MockSeedItem[] {
  const owner = records.find((record) => record.ownerUserId !== undefined)?.ownerUserId;
  if (owner === undefined) return records;
  return records.map((record) => (record.mockSeedForm.fault === "malformed" ? { ...record, responsiblePersonId: owner, permittedViewers: [owner] } : record));
}

/**
 * The Teams seed (SYS-003): the earlier CON-04 plant as the base held it (made the generic way, pr feedback 4, ruling 1), then F-032's
 * notifications, its own plant and its two fixtures.
 */
function teamsSeedRecordsOf(items: readonly PackItem[]): MockSeedItem[] {
  const earlierPlants = itemsForTarget(TEAMS_TARGET, items).filter((item) => item.plant !== undefined && !item.plant.plantId.startsWith("ACCESS-F032"));
  return [...earlierPlants.map(deriveSeedItem), ...deriveTeamsSeedRecords(items)];
}

function deriveSeedItem(item: PackItem): MockSeedItem {
  if (item.kind === "notes-page" || item.kind === "workbook") return deriveNotesWorkbookSeedItem(item);
  if (item.kind === "flow-run") return deriveFlowSeedItem(item);
  if (item.kind === "directory") return deriveDirectorySeedItem(item);
  if (item.kind === "audit-event" || item.kind === "document-labels") return deriveSys010SeedItem(item);
  return {
    itemId: item.itemId,
    scope: item.scope,
    sensitivity: item.sensitivity,
    // An access plant that names its owner keeps it (F-019: ACCESS-019 names a seeded user, DEC-F019-03).
    responsiblePersonId: item.plant?.plantKind === "access" ? item.responsiblePersonId ?? "MOCK-TEST-PERSONA" : "MOCK-READONLY-PERSONA",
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

// An audit event or a document label (F-008, content types 25 and 27) carries the fields the audit and labels mock reads.
// An audit event's date is whole minutes from T (SYN-TIM-01); a label has no date, so its offset is 0.
function deriveSys010SeedItem(item: PackItem): MockSeedItem {
  const base = {
    itemId: item.itemId,
    kind: item.kind as "audit-event" | "document-labels",
    scope: item.scope,
    sensitivity: item.sensitivity,
    permittedViewers: item.permittedViewers,
    accessPlant: item.accessPlant === true,
    realInterfaceForm: item.realInterfaceForm,
    mockSeedForm: item.mockSeedForm,
    rebasingRuleId: item.rebasingRuleId ?? "rebasing-t",
    simulatedMarking: true as const,
    dataClass: item.dataClass,
  };
  if (item.audit) {
    return {
      ...base,
      operation: item.audit.operation,
      actorPersonId: item.audit.actorPersonId,
      objectItemId: item.audit.objectItemId,
      responsiblePersonId: item.audit.responsiblePersonId,
      dateOffset: item.audit.dateOffsetMinutes,
    };
  }
  const label = item.documentLabel as NonNullable<PackItem["documentLabel"]>;
  return { ...base, objectItemId: label.objectItemId, responsiblePersonId: label.responsiblePersonId, dateOffset: 0 };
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

const REPORTS_TARGET = "SYS-008";

/**
 * The reports seed's own reconciliation: its rows are made from the records seed, so the check here is its shape and that
 * the plant the pack routes to it is present. The seed build rules (`reportsSeedProblems`) hold the rest at build time.
 */
function reconcileReportsSeed(pack: Pick<SyntheticDataPack, "items">, seed: MockSeed): boolean {
  const rows = seed.records.filter((record) => !isFaultFixture(record));
  const routedIds = itemsForTarget(REPORTS_TARGET, pack.items).map((item) => item.itemId);
  return seed.report !== undefined && seed.rowRules?.length === 7 && rows.length > 0
    && rows.every((row) => typeof row.mockSeedForm.table === "string" && typeof row.mockSeedForm.sourceRecordId === "string")
    && routedIds.every((itemId) => rows.some((row) => row.itemId === itemId));
}

/** Rejects a seed that is not exactly the items routed to it, or that names another pack or version (DEC-06). */
export function reconcileSeedWithPack(
  pack: Pick<SyntheticDataPack, "packId" | "packVersion" | "items">,
  seed: MockSeed,
  recordsContext?: RecordsSeedContext,
  outlookContext?: OutlookSeedContext,
): boolean {
  if (seed.packId !== pack.packId || seed.packVersion !== pack.packVersion) return false;
  if (!seed.seedName || !/^[-A-Za-z0-9]+$/.test(seed.seedName)) return false;
  if (!/^SYS-[0-9]+$/.test(seed.targetSysId) || !/^CON-[0-9]+$/.test(seed.targetConId)) return false;
  if (!Array.isArray(seed.records)) return false;
  // F-027: the reports seed (SYS-008) is built from the records seed, not from routed pack items (reports-seed.ts), so it
  // is checked on its own: it names the report, holds the seven row rules and every row follows a record of the pack.
  if (seed.targetSysId === REPORTS_TARGET) return reconcileReportsSeed(pack, seed);
  // F-032: the Teams seed is made from the pack's records by script, so it must be exactly what the derivation gives now,
  // fixtures included (its fixtures carry no `faultFixtureId`, because the seed profile has no such field).
  if (seed.targetSysId === TEAMS_TARGET) return canonicalJson(seed.records) === canonicalJson(teamsSeedRecordsOf(pack.items));
  const routed = itemsForTarget(seed.targetSysId, pack.items);
  const found = seed.records.filter((record) => !isFaultFixture(record));
  // F-017: a mail or calendar seed must be exactly the per-owner records its routed items give, in order.
  // F-040: the messaging seed must be exactly the records its routed messages give; a source record gives none.
  if (isOutlookTarget(seed.targetSysId) || seed.targetSysId === MESSAGING_TARGET) {
    const expected = seed.targetSysId === MESSAGING_TARGET
      ? deriveMessagingSeedRecords(routed)
      : deriveOutlookSeedRecords(seed.targetSysId, routed, outlookContext ?? loadOutlookSeedContext());
    return found.length === expected.length && expected.every((record, index) => canonicalJson(found[index]) === canonicalJson(record));
  }
  // F-042: the warehouse, reference and reporting seeds must be exactly the records their routed items give, in order.
  if (isWiderBackendTarget(seed.targetSysId)) {
    const expected = deriveWiderBackendRecords(seed.targetSysId, routed, recordsContext);
    return found.length === expected.length && expected.every((record, index) => canonicalJson(found[index]) === canonicalJson(record));
  }
  if (found.length !== routed.length) return false;
  const byId = new Map(found.map((record) => [record.itemId, record]));
  if (byId.size !== found.length) return false;
  return routed.every((item) => {
    const record = byId.get(item.itemId);
    // The records seed holds the item as a table row and the SaaS seed in the product's terms, so each is compared with that.
    const expected = seed.targetSysId === RECORDS_TARGET ? deriveRecordsSeedItem(item, recordsContext)
      : seed.targetSysId === SAAS_TARGET ? saasFormsIfDerivable(item, pack.items) : item;
    return record !== undefined && expected !== undefined
      && record.scope === item.scope
      && record.sensitivity === item.sensitivity
      // Canonical, so the row built here matches the one read back from a file whose keys were sorted when written.
      && canonicalJson(record.realInterfaceForm) === canonicalJson(expected.realInterfaceForm)
      && canonicalJson(record.mockSeedForm) === canonicalJson(expected.mockSeedForm);
  });
}
