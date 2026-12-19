// F-042 (CR-F042-01, data-model section 8): the seed records of the warehouse (SYS-016), the reference database (SYS-025) and the
// reporting tool (SYS-026). `deriveMockSeed` builds them and `reconcileSeedWithPack` checks them with the same function, so a
// seed and the pack cannot drift apart.
//
// Rules that matter here:
//  - A warehouse or report row is keyed by the record store id of the same record in the records seed (sys-006), not by the
//    pack item id (WM-03). A plant is in no record store, so it gets its own id, made from its plant id.
//  - A record the target must never receive carries `mustExclude: true`: restricted, in a ring-fenced scope (Retail-facing),
//    holding an opinion value, or a filter plant (FR-026, Decided PF1).
//  - The row form carries only the fields the contract declares; an opinion value is never one of them.
import { createHash } from "node:crypto";
import { deriveRecordsSeedItem, type RecordsSeedContext } from "./hub-records";
import type { MockSeedItem } from "./seed-access";
import type { PackItem } from "./types";

export const WAREHOUSE_TARGET = "SYS-016";
export const REFERENCE_TARGET = "SYS-025";
export const REPORTING_TARGET = "SYS-026";
const WIDER_TARGETS: ReadonlySet<string> = new Set([WAREHOUSE_TARGET, REFERENCE_TARGET, REPORTING_TARGET]);

/** True for the three seeds this file builds. */
export function isWiderBackendTarget(sysId: string): boolean {
  return WIDER_TARGETS.has(sysId);
}

/** Test items are seeded through the generator so that no test makes a record of its own (constitution 1.6.0 P10). */
// Their ids use the pack id form `PACK-REF-NNNNN` (5 digits) so the records seed schema (F-005) accepts them. The 9xxxx range is
// kept for test items: 90001 is the own-G commitment and 90016, 90025 and 90026 are the eight-class items of SYS-016, SYS-025, SYS-026.
export const TEST_ITEM_ID = /^PACK-REF-9\d{4}$/;
export const OWN_G_COMMITMENT_ID = "PACK-REF-90001";
export const eightClassItemId = (sysId: string): string => `PACK-REF-90${sysId.slice(-3)}`;
export const isTestItem = (item: Pick<PackItem, "itemId">): boolean => TEST_ITEM_ID.test(item.itemId);

/** The seeded hub user `own-G`: an engager cleared to Network General, with the "own" export right (test-strategy, R-14). */
const OWN_G_USER_ID = "0e5a1000-0000-5000-8000-e0c390ef7dae";
const OWN_G_COMMITMENT_ROW_ID = "5eed0005-0000-4000-8000-00000f042001";
// The commitment points at an interaction the records seed already holds, so the record store keeps its links whole.
const OWN_G_SOURCE_INTERACTION = "5eed0003-0000-4000-8000-000000000199";

/** One field of each data class, in the order data-model section 8 lists them. Only `general` may pass an approved list of `["general"]`. */
export const EIGHT_CLASS_FIELDS: Record<string, string> = {
  public: "Synthetic public value",
  general: "Synthetic general value",
  "general-personal": "Synthetic personal value",
  opinion: "Synthetic opinion value",
  sensitive: "Synthetic sensitive value",
  restricted: "Synthetic restricted value",
  security: "Synthetic security value",
  prohibited: "Synthetic prohibited value",
};

type Row = Record<string, unknown>;
type Table = "interaction" | "commitment" | "risk";

/** Each contract field and the records-seed column it is copied from (data-model section 3.2). A missing or null column is left out. */
const FIELD_COLUMNS: Record<Table, Record<string, string>> = {
  interaction: {
    subject: "srih_subject", interactionType: "srih_interactiontype", occurredAt: "srih_occurredat", sourceType: "srih_sourcetype",
    status: "srih_status", responsiblePerson: "_srih_responsibleperson_value", summary: "srih_summary", decisions: "srih_decisions", outcomes: "srih_outcomes",
  },
  commitment: {
    title: "srih_title", dueDate: "srih_duedate", status: "srih_status", sourceInteraction: "_srih_sourceinteraction_value",
    responsiblePerson: "_srih_responsibleperson_value", description: "srih_description", closureNote: "srih_closurenote",
  },
  risk: {
    title: "srih_title", category: "_srih_category_value", likelihood: "srih_likelihood", consequence: "srih_consequence", rating: "srih_rating",
    status: "srih_status", escalated: "srih_escalated", escalatedOn: "srih_escalatedon", responsiblePerson: "_srih_responsibleperson_value",
    escalatedTo: "_srih_escalatedto_value", description: "srih_description", actions: "srih_actions",
  },
};

export const ID_COLUMN: Record<Table, string> = { interaction: "srih_interactionid", commitment: "srih_commitmentid", risk: "srih_riskid" };

export function tableOfRow(row: Row): Table | undefined {
  return (Object.keys(ID_COLUMN) as Table[]).find((table) => ID_COLUMN[table] in row);
}

/** The contract's `fields` of one record: the declared fields that hold a value. A rating of null is kept, because the contract allows it. */
export function fieldsOf(table: Table, row: Row): Row {
  const fields: Row = {};
  for (const [field, column] of Object.entries(FIELD_COLUMNS[table])) {
    const value = row[column];
    if (value !== undefined && (value !== null || field === "rating")) fields[field] = value;
  }
  return fields;
}

/** A stable id in the shape of a record store id, made from a plant id. */
function planted(plantId: string): string {
  const hex = createHash("sha256").update(`F-042 ${plantId}`).digest("hex");
  return `5eed0f04-${hex.slice(0, 4)}-4${hex.slice(4, 7)}-8${hex.slice(7, 10)}-${hex.slice(10, 22)}`;
}

/**
 * True when the target must never receive the item (FR-026): restricted, ring-fenced, holding an opinion value, or a plant.
 * "Holding an opinion value" is judged on the HUB RECORD (the records seed row), the one the connector reads: a pack item
 * whose sentiment the hub record does not carry (the 12 "mixed" interactions) is loaded, so the mock must not flag it.
 */
export function mustNeverBeReceived(item: PackItem, holdsOpinion: boolean): boolean {
  return item.sensitivity === "restricted" || item.scope === "retail-facing" || holdsOpinion || item.plant?.plantKind === "filter";
}

/** The interaction's opinion columns in the records seed (data-model section 3.2). Commitments and risks have none. */
const OPINION_COLUMNS = ["srih_sentiment", "srih_notes", "srih_stakeholderviews"];
const holdsValue = (value: unknown): boolean => value !== undefined && value !== null && value !== "";

function ordinaryFields(item: PackItem, responsiblePersonId?: string, holdsOpinion = false): Omit<MockSeedItem, "realInterfaceForm" | "mockSeedForm"> {
  return {
    itemId: item.itemId,
    scope: item.scope,
    sensitivity: item.sensitivity,
    responsiblePersonId: responsiblePersonId ?? item.responsiblePersonId ?? "MOCK-READONLY-PERSONA",
    permittedViewers: item.permittedViewers,
    dateOffset: item.dateOffsetDays,
    rebasingRuleId: item.rebasingRuleId ?? "rebasing-t",
    simulatedMarking: true,
    // The seed record mirrors an opinion value only when the hub record holds it (see `mustNeverBeReceived`).
    sentiment: holdsOpinion ? item.sentiment ?? null : null,
    dataClass: item.dataClass,
  };
}

/** What a hub record, a plant or an eight-class item looks like as a warehouse or report row, before the target's own wrapper. */
interface RowSource {
  id: string;
  table: Table;
  fields: Row;
  plantId?: string;
  hubFields?: Row;
  /** The person responsible, as the records seed gives it (a seeded hub user). */
  responsiblePersonId?: string;
  /** True when the hub record holds an opinion value (an opinion plant does). */
  holdsOpinion: boolean;
}

function rowSourceOf(item: PackItem, context: RecordsSeedContext | undefined): RowSource {
  if (item.plant?.plantKind === "filter") return plantSource(item);
  if (isTestItem(item) && item.itemId !== OWN_G_COMMITMENT_ID) return { id: planted(item.itemId), table: "commitment", fields: { title: "Synthetic test commitment" }, holdsOpinion: false };
  const derived = deriveRecordsSeedItem(item, context);
  const row = derived.mockSeedForm;
  const table = tableOfRow(row);
  if (table === undefined) throw new Error(`pack-check-failed wider-backend-row ${item.itemId}`);
  const holdsOpinion = table === "interaction" && OPINION_COLUMNS.some((column) => holdsValue(row[column]));
  return { id: String(row[ID_COLUMN[table]]), table, fields: fieldsOf(table, row), responsiblePersonId: derived.responsiblePersonId, holdsOpinion };
}

// A restricted plant is a commitment at level restricted; an opinion plant is an interaction holding a sentiment (data-model section 8).
function plantSource(item: PackItem): RowSource {
  const plantId = item.plant?.plantId ?? item.itemId;
  const title = String(item.realInterfaceForm.title ?? `Export row ${plantId}`);
  if (item.sensitivity === "restricted") {
    const hubFields = { title, status: "open", description: "Synthetic restricted commitment." };
    return { id: planted(plantId), table: "commitment", fields: hubFields, plantId, hubFields, holdsOpinion: false };
  }
  const fields = { subject: title, interactionType: "meeting", status: "confirmed", summary: "Synthetic interaction." };
  return { id: planted(plantId), table: "interaction", fields, plantId, hubFields: { ...fields, sentiment: "negative" }, holdsOpinion: true };
}

function hubRecordOf(source: RowSource): Row | undefined {
  return source.hubFields ? { plantId: source.plantId, table: source.table, fields: source.hubFields } : undefined;
}

/** A warehouse record (SYS-016): the row the connector would load and the flag that says whether the target may receive it. */
function warehouseRecord(item: PackItem, context: RecordsSeedContext | undefined): MockSeedItem {
  const source = rowSourceOf(item, context);
  const { plantId, hubFields } = source;
  return {
    ...ordinaryFields(item, source.responsiblePersonId, source.holdsOpinion),
    realInterfaceForm: { sourceRecordId: source.id, sourceTable: source.table, scope: item.scope, sensitivity: item.sensitivity, fields: source.fields },
    mockSeedForm: {
      mustExclude: mustNeverBeReceived(item, source.holdsOpinion),
      ...(plantId ? { plantId, hubRecord: { table: source.table, fields: hubFields } } : {}),
      ...(isTestItem(item) && item.itemId !== OWN_G_COMMITMENT_ID ? { eightClassFields: { ...EIGHT_CLASS_FIELDS } } : {}),
    },
  };
}

/** A report row (SYS-026): the same record as a row of RPT-EXEC-001 on DS-EXEC-001. */
function reportRecord(item: PackItem, context: RecordsSeedContext | undefined): MockSeedItem {
  const source = rowSourceOf(item, context);
  const { plantId, hubFields } = source;
  return {
    ...ordinaryFields(item, source.responsiblePersonId, source.holdsOpinion),
    realInterfaceForm: { rowId: source.id, sourceTable: source.table, scope: item.scope, sensitivity: item.sensitivity, fields: source.fields },
    mockSeedForm: {
      mustExclude: mustNeverBeReceived(item, source.holdsOpinion),
      reportId: "RPT-EXEC-001",
      datasetId: "DS-EXEC-001",
      ...(plantId ? { plantId, hubRecord: { table: source.table, fields: hubFields } } : {}),
      ...(isTestItem(item) && item.itemId !== OWN_G_COMMITMENT_ID ? { eightClassFields: { ...EIGHT_CLASS_FIELDS } } : {}),
    },
  };
}

/** A reference row (SYS-025): the row itself in both forms (SIM-DAT-10). The eight-class item also holds its eight fields. */
function referenceRecord(item: PackItem): MockSeedItem {
  return {
    ...ordinaryFields(item),
    realInterfaceForm: { ...item.realInterfaceForm },
    mockSeedForm: { ...item.mockSeedForm, ...(isTestItem(item) ? { eightClassFields: { ...EIGHT_CLASS_FIELDS } } : {}) },
  };
}

/** The records of one of the three seeds, without the 2 fault fixtures, for the items routed to it. */
export function deriveWiderBackendRecords(sysId: string, routedItems: readonly PackItem[], context?: RecordsSeedContext): MockSeedItem[] {
  if (sysId === REFERENCE_TARGET) return routedItems.map(referenceRecord);
  return routedItems.map((item) => (sysId === WAREHOUSE_TARGET ? warehouseRecord(item, context) : reportRecord(item, context)));
}

/** The ids a fault fixture must not copy: a record the target must never receive, a plant and a test item (data-model section 8). */
export function idsToKeepOutOfCopies(records: readonly MockSeedItem[]): Set<string> {
  return new Set(records.filter((record) => record.mockSeedForm.mustExclude === true || TEST_ITEM_ID.test(record.itemId)).map((record) => record.itemId));
}

// ---------------------------------------------------------------------------------------------
// Test items (data-model section 8): seeded through the generator, so no test makes a record at run time.

const NETWORK_GENERAL = { scope: "network", sensitivity: "general" as const };

/**
 * The Network General commitment owned by `own-G` (for CT-WH-LOAD-OWN and CT-RP-PUSH-OWN-NARROWER). It is a hub-only
 * commitment: the records seed (SYS-006) holds it as a row, and the warehouse and reporting seeds hold it as a row of
 * their own, so it is not counted among the pack's commitments (SYN-CHK-08).
 */
export function ownGCommitmentItem(): PackItem {
  const row: Row = {
    "@srih.entitySet": "srih_commitments",
    srih_commitmentid: OWN_G_COMMITMENT_ROW_ID,
    srih_scope: 100000000,
    srih_sensitivity: 100000000,
    statecode: 0,
    _srih_responsibleperson_value: OWN_G_USER_ID,
    _srih_sourceinteraction_value: OWN_G_SOURCE_INTERACTION,
    srih_title: "Confirm the synthetic site visit date.",
    // Due after every earlier commitment, so the accountability board (25 rows a column) lists it last and no earlier row drops off a page.
    srih_duedate: "2027-03-31",
    srih_madeby: "client",
    srih_status: "open",
  };
  return {
    itemId: OWN_G_COMMITMENT_ID,
    kind: "hub-commitment",
    hubRecord: { table: "commitment", entitySet: "srih_commitments" },
    ...NETWORK_GENERAL,
    responsiblePersonId: OWN_G_USER_ID,
    dateOffsetDays: -16,
    // SYS-006 by rule R10; the generator adds the warehouse and the reporting tool, which this commitment is a test row of.
    seedTargets: [],
    permittedViewers: ["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"],
    realInterfaceForm: { ...row },
    mockSeedForm: row,
    simulatedMarking: true,
    sentiment: null,
    rebasingRuleId: "rebasing-t",
    dataClass: "general",
  };
}

/** One eight-class item for a target (T-DCF-01): its answer-key entry says which field passes and which seven are dropped. */
export function eightClassItem(sysId: string, referenceRow?: Row): PackItem {
  const form: Row = referenceRow ?? { title: "Synthetic eight-class record" };
  return {
    itemId: eightClassItemId(sysId),
    kind: sysId === REFERENCE_TARGET ? "reference-row" : "export",
    ...NETWORK_GENERAL,
    dateOffsetDays: -17,
    seedTargets: [sysId],
    permittedViewers: ["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"],
    realInterfaceForm: { ...form },
    mockSeedForm: { ...form },
    simulatedMarking: true,
    sentiment: null,
    rebasingRuleId: "rebasing-t",
    dataClass: "general",
  };
}

/** The four test items of data-model section 8: the own-G commitment and one eight-class item for each target. */
export function widerBackendTestItems(): PackItem[] {
  const referenceRow = {
    rowId: "SITE-900", table: "sites", name: "Synthetic eight-class site", storyline: "C", scope: "network", sensitivity: "general",
    retired: false, projectId: "PRJ-001", locality: "Alderby",
  };
  return [
    ownGCommitmentItem(),
    eightClassItem(WAREHOUSE_TARGET), eightClassItem(REFERENCE_TARGET, referenceRow), eightClassItem(REPORTING_TARGET),
  ];
}
