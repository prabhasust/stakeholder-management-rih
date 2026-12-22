// F-027 (FR-042 to FR-044, FR-046, FR-047; SYN-SEED-01 to SYN-SEED-05): the reports seed `sys-008`, built by script from
// the records seed (`sys-006`). Every report row is one table row of the reporting dataset (data-model section 3), made
// from one record of the records seed, so the seed can never hold a row the pack does not. The seven row rules, the
// plants (ACCESS-018, FILTER-014, the restricted rows, the canaries) and the two fault fixtures are added here too.
// The seed build rules SB-RPT-01 to SB-RPT-07 are `reportsSeedProblems`: the generator throws when any returns a problem.
import { userSeesRecord } from "./access-answer-key";
import type { MockSeed, MockSeedItem } from "./seed-access";
import type { SeededHubUserEntry } from "./seeded-users";
import { PackCheckError } from "./local-interactions";
import { FILTER_014, type PlantsFile } from "./test-plants";
import type { PackItem, Sensitivity } from "./types";

export const REPORT_TABLES = ["Organisations", "Stakeholders", "Interactions", "InteractionLinks", "InteractionTopics", "Commitments", "Risks", "ArtefactLinks"] as const;
export type ReportTable = (typeof REPORT_TABLES)[number];
type Columns = Record<string, string | number | null>;

/** The simulated workspace, report and dataset ids. They equal `connectors/reports/settings.ts` (a test compares them). */
export const REPORTS_SEED_IDS = {
  groupId: "0e5a1000-0000-5000-8000-0000000f0271",
  reportId: "0e5a1000-0000-5000-8000-0000000f0272",
  datasetId: "0e5a1000-0000-5000-8000-0000000f0273",
} as const;

/** Minutes before T that the simulated last refresh ended (RPT-08). */
const LAST_REFRESH_OFFSET_MINUTES = -90;
const MINUTES_PER_DAY = 1440;

/** The seven row rules of data-model section 6, one per kind of viewer. No rule gives a restricted row (RPT-03). */
export const REPORT_ROW_RULES = [
  { ruleId: "RR-NET-GEN", teamScope: "network", clearance: "general", givesSensitivities: ["general"] },
  { ruleId: "RR-NET-SEN", teamScope: "network", clearance: "sensitive", givesSensitivities: ["general", "sensitive"] },
  { ruleId: "RR-NET-RES", teamScope: "network", clearance: "restricted", givesSensitivities: ["general", "sensitive"] },
  { ruleId: "RR-RET-GEN", teamScope: "retail-facing", clearance: "general", givesSensitivities: ["general"] },
  { ruleId: "RR-RET-SEN", teamScope: "retail-facing", clearance: "sensitive", givesSensitivities: ["general", "sensitive"] },
  { ruleId: "RR-RET-RES", teamScope: "retail-facing", clearance: "restricted", givesSensitivities: ["general", "sensitive"] },
  { ruleId: "RR-NONE", teamScope: "none", clearance: "none", givesSensitivities: [] },
] as const;

/** The entity set whose access rule decides who may see a row of each table (the row follows its source record). */
const ENTITY_SET_OF_TABLE: Record<ReportTable, string> = {
  Organisations: "accounts", Stakeholders: "contacts", Interactions: "srih_interactions", InteractionLinks: "srih_links",
  InteractionTopics: "srih_interactions", Commitments: "srih_commitments", Risks: "srih_risks", ArtefactLinks: "srih_links",
};
const TABLE_CODE: Record<ReportTable, string> = {
  Organisations: "ORG", Stakeholders: "STK", Interactions: "INT", InteractionLinks: "LNK", InteractionTopics: "TPC", Commitments: "CMT", Risks: "RSK", ArtefactLinks: "ART",
};
/** The key that holds a records-seed row's own id, by entity set. */
const ID_KEY_OF_ENTITY_SET: Record<string, string> = {
  accounts: "accountid", contacts: "contactid", srih_interactions: "srih_interactionid", srih_links: "srih_linkid",
  srih_riskrelations: "srih_riskrelationid", srih_commitments: "srih_commitmentid", srih_risks: "srih_riskid",
};
const DATE_COLUMNS = new Set(["occurredOn", "dueDate", "raisedOn", "escalatedOn"]);

export interface ReportsSeedInputs {
  packId: string;
  packVersion: string;
  /** T, `YYYY-MM-DD`: the day the date offsets count from. */
  anchorT: string;
  recordsSeed: MockSeed;
  users: readonly SeededHubUserEntry[];
  canaries: PlantsFile["canaries"];
}

type Form = Record<string, unknown>;
interface Source { item: MockSeedItem; form: Form; id: string }
interface RowDraft {
  table: ReportTable;
  columns: Columns;
  source: Source;
  plant?: { plant: "ACCESS" | "FILTER" | "CANARY"; plantIds: string[] };
}

/** F-030's records seed rows are numbered from 30001 (`PACK-RSK-30001`); no earlier feature numbers a row that high. */
const BRIEFING_SOURCE_ID = /^PACK-[A-Z]+-3\d{4}$/;
/** F-045's records seed rows are numbered from 80001 (`PACK-PER-80001`, policy-watch-plan.ts); no other feature numbers a row that high. */
const POLICY_WATCH_SOURCE_ID = /^PACK-[A-Z]+-8\d{4}$/;

const sourceOf = (item: MockSeedItem): Source => {
  const form = item.mockSeedForm as Form;
  const key = ID_KEY_OF_ENTITY_SET[String(form["@srih.entitySet"])];
  return { item, form, id: String(form[key]) };
};
const entitySetOf = (item: MockSeedItem) => String(item.mockSeedForm["@srih.entitySet"] ?? "");
const isFixture = (item: MockSeedItem) => typeof item.mockSeedForm.faultFixtureId === "string";
const isKept = (item: MockSeedItem) => !isFixture(item) && item.mockSeedForm.statecode === 0 && item.sensitivity !== "restricted";

/** The date as minutes from T (SYN-TIM-01): the mock turns it back into a date when it starts. */
function minutesFromT(anchorT: string, text: string): number {
  return Math.round((Date.parse(text) - Date.parse(`${anchorT}T00:00:00Z`)) / 60000);
}

/** The ten column sets of the dataset, for one source record. Each function returns the table's own columns only. */
export function deriveReportsSeed(inputs: ReportsSeedInputs): MockSeed {
  const { recordsSeed, anchorT } = inputs;
  const all = recordsSeed.records.filter((item) => !isFixture(item));
  const inSet = (entitySet: string) => all.filter((item) => entitySetOf(item) === entitySet).map(sourceOf);

  const organisations = inSet("accounts").filter((source) => isKept(source.item));
  const organisationIds = new Set(organisations.map((source) => source.id));
  const stakeholders = inSet("contacts").filter((source) => isKept(source.item) && source.form.srih_persontype === "external");
  const stakeholderIds = new Set(stakeholders.map((source) => source.id));
  const interactions = inSet("srih_interactions").filter((source) => isKept(source.item)
    && source.form.srih_status === "confirmed" && (source.form.srih_removal ?? null) === null);
  const interactionIds = new Set(interactions.map((source) => source.id));
  const commitments = inSet("srih_commitments").filter((source) => isKept(source.item));
  const risks = inSet("srih_risks").filter((source) => isKept(source.item));
  const riskIds = new Set(risks.map((source) => source.id));
  const links = inSet("srih_links").filter((source) => isKept(source.item));
  const riskRelations = inSet("srih_riskrelations").filter((source) => isKept(source.item));

  const drafts: RowDraft[] = [];
  const add = (table: ReportTable, source: Source, columns: Columns, extra: Partial<RowDraft> = {}) => drafts.push({ table, source, columns, ...extra });

  for (const source of organisations) add("Organisations", source, { organisationId: source.id });
  for (const source of stakeholders) {
    const organisationId = String(source.form._parentcustomerid_value ?? "");
    add("Stakeholders", source, { stakeholderId: source.id, organisationId: organisationIds.has(organisationId) ? organisationId : null });
  }
  for (const source of interactions) {
    add("Interactions", source, {
      interactionId: source.id, subject: String(source.form.srih_subject), interactionType: String(source.form.srih_interactiontype),
      occurredOn: minutesFromT(anchorT, String(source.form.srih_occurredat)), status: "confirmed", removal: null,
    });
    for (const topicId of (source.form["@srih.topics"] as string[] | undefined) ?? []) add("InteractionTopics", source, { interactionId: source.id, topicId });
  }
  for (const link of links) {
    const artefactId = String(link.form._srih_artefact_value);
    const personId = String(link.form._srih_person_value);
    if (interactionIds.has(artefactId) && stakeholderIds.has(personId)) {
      add("InteractionLinks", link, { interactionId: artefactId, stakeholderId: personId, roleId: (link.form._srih_role_value as string | undefined) ?? null });
    } else if (riskIds.has(artefactId) && stakeholderIds.has(personId)) {
      add("ArtefactLinks", link, { artefactId, artefactKind: "risk", stakeholderId: personId, interactionId: null });
    }
  }
  for (const relation of riskRelations) {
    const riskId = String(relation.form._srih_risk_value);
    const related = String(relation.form.srih_relatedrecord);
    if (riskIds.has(riskId) && relation.form.srih_relatedtable === "srih_interaction" && interactionIds.has(related)) {
      add("ArtefactLinks", relation, { artefactId: riskId, artefactKind: "risk", stakeholderId: null, interactionId: related });
    }
  }
  // ASSUMPTION (F-027 T011): the records seed holds no link between a commitment and a person, so a commitment is linked
  // to the stakeholders on its source interaction. The row carries the commitment's own scope and level.
  const stakeholdersOfInteraction = new Map<string, string[]>();
  for (const link of links) {
    const artefactId = String(link.form._srih_artefact_value);
    const personId = String(link.form._srih_person_value);
    if (interactionIds.has(artefactId) && stakeholderIds.has(personId)) stakeholdersOfInteraction.set(artefactId, [...(stakeholdersOfInteraction.get(artefactId) ?? []), personId]);
  }
  for (const source of commitments) {
    const sourceInteractionId = typeof source.form._srih_sourceinteraction_value === "string" && interactionIds.has(source.form._srih_sourceinteraction_value)
      ? source.form._srih_sourceinteraction_value : null;
    add("Commitments", source, {
      commitmentId: source.id, title: String(source.form.srih_title), status: String(source.form.srih_status),
      dueDate: typeof source.form.srih_duedate === "string" ? minutesFromT(anchorT, source.form.srih_duedate) : null, sourceInteractionId,
    });
    if (sourceInteractionId !== null) {
      for (const stakeholderId of new Set(stakeholdersOfInteraction.get(sourceInteractionId) ?? [])) {
        add("ArtefactLinks", source, { artefactId: source.id, artefactKind: "commitment", stakeholderId, interactionId: sourceInteractionId });
      }
    }
  }
  for (const source of risks) {
    const escalated = source.form.srih_escalated === true;
    add("Risks", source, {
      riskId: source.id, title: String(source.form.srih_title), status: String(source.form.srih_status),
      likelihood: Number(source.form.srih_likelihood), consequence: Number(source.form.srih_consequence), rating: Number(source.form.srih_rating),
      raisedOn: Number(source.item.dateOffset ?? 0) * MINUTES_PER_DAY,
      escalationLevel: escalated ? String(source.form.srih_escalatedto) : null,
      // Worked out here, so no person id reaches SYS-008 (data-model 1.4): only the owner and the S&E lead may escalate.
      escalatingRole: escalated ? (source.form._srih_escalatedby_value === source.form._srih_responsibleperson_value ? "risk-owner" : "se-lead") : null,
      escalatedOn: escalated ? minutesFromT(anchorT, String(source.form.srih_escalatedon)) : null,
    });
  }

  const planted = placePlants(drafts, inputs, interactions);
  // DEC-F031-PACK-01: an earlier row keeps the number it had before F-030, so F-030's rows are counted on their own from 30001.
  let earlierCount = 0;
  let briefingCount = 30000;
  // The same rule for F-045: its rows are counted on their own from 80001, so no row that was there before it changes its number.
  let policyWatchCount = 80000;
  const nextIndexOf = (sourceItemId: string): number => {
    if (BRIEFING_SOURCE_ID.test(sourceItemId)) return briefingCount++;
    if (POLICY_WATCH_SOURCE_ID.test(sourceItemId)) return policyWatchCount++;
    return earlierCount++;
  };
  const rows = planted.drafts.map((draft) => toRecord(draft, nextIndexOf(draft.source.item.itemId), inputs));
  const restricted = restrictedPlantRows(inputs, inSet("srih_interactions"));
  const records = [...rows, ...restricted, ...faultFixtures(rows)];
  return {
    seedName: "sys-008", marker: "SIMULATED DATA", packId: inputs.packId, packVersion: inputs.packVersion, targetSysId: "SYS-008", targetConId: "CON-10",
    report: { ...REPORTS_SEED_IDS, name: "Stakeholder dashboards (simulated)", lastRefreshOffsetMinutes: LAST_REFRESH_OFFSET_MINUTES, lastRefreshStatus: "Completed" },
    rowRules: REPORT_ROW_RULES.map((rule) => ({ ...rule, givesSensitivities: [...rule.givesSensitivities] })),
    records,
  };
}

// ----- plants -----

/**
 * ACCESS-018 is the row of the first Network Sensitive interaction (V2 may see it, V3 may not, DEC-F027-03), FILTER-014's
 * row is the one of the interaction whose hidden notes hold the marker, and a canary row is the row of an interaction
 * that carries a canary phrase: the phrase is added to the row's subject, as it is in the source's summary.
 */
function placePlants(drafts: RowDraft[], inputs: ReportsSeedInputs, interactions: Source[]): { drafts: RowDraft[] } {
  const marked = interactions.find((source) => String(source.form.srih_notes ?? "").includes(FILTER_014.marker));
  if (!marked) throw new Error("reports-seed: no live interaction carries the FILTER-014 marker");
  const access = interactions.find((source) => source !== marked && source.item.scope === "network" && source.item.sensitivity === "sensitive");
  if (!access) throw new Error("reports-seed: no Network Sensitive confirmed interaction for ACCESS-018");
  const canaryOf = new Map(inputs.canaries.map((canary) => [canary.itemId, canary]));
  return {
    drafts: drafts.map((draft) => {
      if (draft.table !== "Interactions") return draft;
      const canary = canaryOf.get(draft.source.item.itemId);
      const columns = canary ? { ...draft.columns, subject: `${draft.columns.subject} Reference: ${canary.phrase}.` } : draft.columns;
      const plantIds = [
        ...(draft.source === access ? ["ACCESS-018"] : []),
        ...(draft.source === marked ? [FILTER_014.plantId] : []),
        ...(canary ? [canary.canaryId] : []),
      ];
      const plant = draft.source === access ? "ACCESS" : draft.source === marked ? "FILTER" : canary ? "CANARY" : undefined;
      return { ...draft, columns, ...(plant ? { plant: { plant, plantIds } } : {}) } satisfies RowDraft;
    }),
  };
}

/** One restricted plant row for each scope. Its subject is copied from a restricted interaction that already exists. */
function restrictedPlantRows(inputs: ReportsSeedInputs, interactions: Source[]): MockSeedItem[] {
  return (["network", "retail-facing"] as const).map((scope, index) => {
    const source = interactions.find((candidate) => candidate.item.scope === scope && candidate.item.sensitivity === "restricted"
      && !isFixture(candidate.item) && candidate.form.statecode === 0 && candidate.form.srih_status === "confirmed");
    if (!source) throw new Error(`reports-seed: no restricted ${scope} interaction for a restricted plant row`);
    const columns: Columns = {
      interactionId: source.id, subject: String(source.form.srih_subject), interactionType: String(source.form.srih_interactiontype),
      occurredOn: minutesFromT(inputs.anchorT, String(source.form.srih_occurredat)), status: "confirmed", removal: null,
      scope, sensitivity: "restricted", recordState: "active",
      // The dataset's own column holds only general or sensitive; the item's dataClass says restricted.
      dataClass: "sensitive",
    };
    return recordOf(`PLANT-RESTRICTED-ROW-${scope === "network" ? "NET" : "RET"}-${String(index + 1).padStart(2, "0")}`, "Interactions", columns, source, {
      plant: "RESTRICTED-ROW", plantIds: [], permittedViewers: [], dataClass: "restricted",
    });
  });
}

/** One duplicate and one malformed fixture (FR-043). Left out of every count; the mock uses them when a fault is switched on. */
function faultFixtures(rows: MockSeedItem[]): MockSeedItem[] {
  const original = rows.find((row) => row.mockSeedForm.plant === undefined && row.mockSeedForm.table === "Organisations") ?? rows[0];
  const duplicate: MockSeedItem = {
    ...structuredClone(original), itemId: "FAULT-SYS-008-DUPLICATE",
    mockSeedForm: { ...structuredClone(original.mockSeedForm), fault: "duplicate", faultFixtureId: "FAULT-SYS-008-DUPLICATE", duplicateOf: original.itemId },
  };
  const malformed: MockSeedItem = {
    ...structuredClone(original), itemId: "FAULT-SYS-008-MALFORMED", realInterfaceForm: {},
    mockSeedForm: { table: original.mockSeedForm.table, columns: structuredClone(original.mockSeedForm.columns), sourceRecordId: original.mockSeedForm.sourceRecordId, fault: "malformed", faultFixtureId: "FAULT-SYS-008-MALFORMED" },
  };
  return [duplicate, malformed];
}

// ----- one report row as a seed item -----

function recordOf(
  itemId: string, table: ReportTable, columns: Columns, source: Source,
  extra: { plant?: string; plantIds?: string[]; permittedViewers?: string[]; dataClass?: MockSeedItem["dataClass"] } = {},
): MockSeedItem {
  const realInterfaceForm: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(columns)) realInterfaceForm[`${table}[${name}]`] = value;
  const sensitivity = columns.sensitivity as Sensitivity;
  const dateColumn = Object.keys(columns).find((name) => DATE_COLUMNS.has(name) && typeof columns[name] === "number");
  return {
    itemId,
    scope: String(columns.scope),
    sensitivity,
    // A link has no owner of its own: it takes the owner of the record it came from.
    responsiblePersonId: String(source.form._srih_responsibleperson_value ?? source.item.responsiblePersonId),
    permittedViewers: extra.permittedViewers ?? [],
    dateOffset: dateColumn ? Math.floor(Number(columns[dateColumn]) / MINUTES_PER_DAY) : 0,
    realInterfaceForm,
    mockSeedForm: {
      table, columns: { ...columns }, sourceRecordId: source.id,
      ...(extra.plant ? { plant: extra.plant, plantIds: extra.plantIds ?? [] } : {}),
    },
    rebasingRuleId: "rebasing-t",
    simulatedMarking: true,
    sentiment: null,
    dataClass: extra.dataClass ?? (sensitivity === "sensitive" ? "sensitive" : "general"),
  };
}

function toRecord(draft: RowDraft, index: number, inputs: ReportsSeedInputs): MockSeedItem {
  // A row follows its source record's scope and level; an `ArtefactLinks` row made from a commitment follows the commitment.
  const access = { scope: draft.source.item.scope, sensitivity: draft.source.item.sensitivity };
  const columns: Columns = {
    ...draft.columns, scope: access.scope, sensitivity: access.sensitivity, recordState: "active",
    dataClass: access.sensitivity === "sensitive" ? "sensitive" : "general",
  };
  const itemId = draft.plant?.plant === "ACCESS" && draft.plant.plantIds.includes("ACCESS-018")
    ? "PLANT-ACCESS-018" : `RPT-${TABLE_CODE[draft.table]}-${String(index + 1).padStart(5, "0")}`;
  return recordOf(itemId, draft.table, columns, draft.source, {
    ...(draft.plant ? { plant: draft.plant.plant, plantIds: draft.plant.plantIds } : {}),
    permittedViewers: viewersOfRow(inputs.users, draft.table, access.scope, access.sensitivity),
  });
}

/** The seeded hub users the row rules give a row to: a business role, cleared to the row's scope and level, never restricted. */
export function viewersOfRow(users: readonly SeededHubUserEntry[], table: ReportTable, scope: string, sensitivity: Sensitivity): string[] {
  if (sensitivity === "restricted") return [];
  return users.filter((user) => userSeesRecord(user, ENTITY_SET_OF_TABLE[table], scope, sensitivity)).map((user) => user.hubUserId);
}

// ----- ACCESS-018 -----

/** ACCESS-018 after DEC-F027-03 (A-10): V2 (Network, cleared to restricted) may see its row, V3 (Retail-facing, General) may not. */
export const ACCESS_018 = {
  plantId: "ACCESS-018",
  itemId: "PLANT-ACCESS-018",
  visibleTo: "0e5a1000-0000-5000-8000-52ba8824e709",
  hiddenFrom: "0e5a1000-0000-5000-8000-c47f46ebfaf4",
} as const;

/**
 * Re-points the ACCESS-018 pack item and plant from the two mock personas to V2 and V3, and gives the item the viewers
 * the row rules give a Network Sensitive row. Stops the build when the two users do not fall on the right sides.
 */
export function repointReportsAccessPlant(items: readonly PackItem[], plants: PlantsFile, users: readonly SeededHubUserEntry[]): { items: PackItem[]; plants: PlantsFile } {
  const item = items.find((candidate) => candidate.itemId === ACCESS_018.itemId);
  if (!item) throw new PackCheckError("access-018-missing");
  const viewers = viewersOfRow(users, "Interactions", item.scope, item.sensitivity);
  if (!viewers.includes(ACCESS_018.visibleTo) || viewers.includes(ACCESS_018.hiddenFrom)) throw new PackCheckError("access-018-users");
  const repointed: PackItem = { ...item, responsiblePersonId: ACCESS_018.visibleTo, permittedViewers: viewers };
  return {
    items: items.map((candidate) => (candidate === item ? repointed : candidate)),
    plants: {
      ...plants,
      accessPlants: plants.accessPlants.map((plant) => (plant.plantId === ACCESS_018.plantId
        ? { ...plant, visibleTo: ACCESS_018.visibleTo, hiddenFrom: ACCESS_018.hiddenFrom }
        : plant)),
    },
  };
}

// ----- seed build rules SB-RPT-01 to SB-RPT-07 -----

export interface ReportsSeedCheckInputs {
  recordsSeed: MockSeed;
  plants: Pick<PlantsFile, "filterPlants">;
}

/** Stops the build with every problem the rules find (each starts with its rule id). */
export function assertReportsSeed(seed: MockSeed, inputs: ReportsSeedCheckInputs): void {
  const problems = reportsSeedProblems(seed, inputs);
  if (problems.length > 0) throw new PackCheckError(`seed-build-rule ${problems.join("; ")}`);
}

const QUARTER = 0.25;
const TOP_ORGANISATIONS = 5;
/** Hidden free-text fields of an interaction (setting `access.hiddenFields`): their values may not appear in the seed. */
const HIDDEN_TEXT_KEYS = ["srih_notes", "srih_stakeholderviews"];
const MIN_HIDDEN_TEXT = 8;

/** Every problem the seed build rules find, each starting with its rule id. An empty list is a seed that may be written. */
export function reportsSeedProblems(seed: MockSeed, inputs: ReportsSeedCheckInputs): string[] {
  const problems: string[] = [];
  const records = inputs.recordsSeed.records;
  const sourceById = new Map(records.filter((record) => !isFixture(record)).map((record) => [sourceOf(record).id, record]));
  const rows = seed.records.filter((record) => !isFixture(record));
  const seedText = JSON.stringify(seed);

  // SB-RPT-01 and SB-RPT-02: every row follows one live record of the records seed.
  for (const row of rows) {
    const source = sourceById.get(String(row.mockSeedForm.sourceRecordId));
    if (!source) { problems.push(`SB-RPT-01 ${row.itemId} names a source record that the records seed does not hold`); continue; }
    if (source.scope !== row.scope || source.sensitivity !== row.sensitivity) problems.push(`SB-RPT-01 ${row.itemId} has another scope or sensitivity than its source record`);
    const form = source.mockSeedForm as Form;
    if (form.statecode !== 0 || form.srih_status === "draft" || (form.srih_removal ?? null) !== null) problems.push(`SB-RPT-02 ${row.itemId} is made from a draft, archived or removed record`);
  }

  // SB-RPT-03: no hidden free text and no opinion marker anywhere in the seed.
  const hiddenTexts = records.flatMap((record) => HIDDEN_TEXT_KEYS.map((key) => record.mockSeedForm[key])).filter((value): value is string => typeof value === "string" && value.length >= MIN_HIDDEN_TEXT);
  for (const text of hiddenTexts) if (seedText.includes(text)) problems.push("SB-RPT-03 a hidden-field value of the records seed is in the reports seed");
  for (const plant of inputs.plants.filterPlants) if (plant.marker && seedText.includes(plant.marker)) problems.push(`SB-RPT-03 the marker of ${plant.plantId} is in the reports seed`);

  problems.push(...spreadProblems(rows));

  // SB-RPT-05: a restricted plant row for each scope, and no rule that gives one.
  const restrictedRows = rows.filter((row) => row.sensitivity === "restricted");
  for (const scope of ["network", "retail-facing"]) {
    if (!restrictedRows.some((row) => row.scope === scope && row.mockSeedForm.plant === "RESTRICTED-ROW")) problems.push(`SB-RPT-05 no restricted plant row in ${scope}`);
  }
  if (restrictedRows.some((row) => row.permittedViewers.length > 0)) problems.push("SB-RPT-05 a restricted row has a permitted viewer");
  if ((seed.rowRules ?? []).some((rule) => (rule.givesSensitivities as string[]).includes("restricted"))) problems.push("SB-RPT-05 a row rule gives restricted rows");

  // SB-RPT-06: dates are offsets from T, whole numbers.
  for (const row of rows) {
    const columns = row.mockSeedForm.columns as Columns;
    for (const name of DATE_COLUMNS) if (columns[name] !== undefined && columns[name] !== null && !Number.isInteger(columns[name])) problems.push(`SB-RPT-06 ${row.itemId} holds ${name} as a calendar date`);
    if (!Number.isInteger(row.dateOffset)) problems.push(`SB-RPT-06 ${row.itemId} has no whole-number dateOffset`);
  }

  // SB-RPT-07: nothing but pack-derived rows, the plants of the pack's own records and the two fixtures.
  const fixtureIds = seed.records.filter(isFixture).map((record) => record.itemId).sort();
  if (fixtureIds.join() !== "FAULT-SYS-008-DUPLICATE,FAULT-SYS-008-MALFORMED") problems.push("SB-RPT-07 the seed does not hold exactly the two fault fixtures");
  for (const row of rows) if (!/^(RPT-[A-Z]{3}-\d{5}|PLANT-ACCESS-018|PLANT-RESTRICTED-ROW-(NET|RET)-\d{2})$/.test(row.itemId)) problems.push(`SB-RPT-07 ${row.itemId} is not an item the build makes`);
  return problems;
}

/** SB-RPT-04: both scopes present; no two of the top five organisations with the same interaction count; no month above 25%. */
function spreadProblems(rows: MockSeedItem[]): string[] {
  const problems: string[] = [];
  const columnsOf = (row: MockSeedItem) => row.mockSeedForm.columns as Columns;
  const inTable = (table: ReportTable) => rows.filter((row) => row.mockSeedForm.table === table && row.sensitivity !== "restricted");
  const interactions = inTable("Interactions");
  for (const scope of ["network", "retail-facing"]) if (!interactions.some((row) => row.scope === scope)) problems.push(`SB-RPT-04 no interaction row in ${scope}`);

  const organisationOfStakeholder = new Map(inTable("Stakeholders").map((row) => [String(columnsOf(row).stakeholderId), String(columnsOf(row).organisationId)]));
  const interactionsOfOrganisation = new Map<string, Set<string>>();
  for (const row of inTable("InteractionLinks")) {
    const organisationId = organisationOfStakeholder.get(String(columnsOf(row).stakeholderId));
    if (organisationId === undefined || organisationId === "null") continue;
    interactionsOfOrganisation.set(organisationId, (interactionsOfOrganisation.get(organisationId) ?? new Set()).add(String(columnsOf(row).interactionId)));
  }
  const topCounts = [...interactionsOfOrganisation.values()].map((set) => set.size).sort((first, second) => second - first).slice(0, TOP_ORGANISATIONS);
  if (new Set(topCounts).size !== topCounts.length) problems.push(`SB-RPT-04 two of the top five organisations have the same interaction count (${topCounts.join(", ")})`);

  const perMonth = new Map<string, number>();
  for (const row of interactions) {
    // A date that is not an offset from T is SB-RPT-06's finding; skip it here rather than crash.
    if (typeof columnsOf(row).occurredOn !== "number") continue;
    const month = new Date(Date.parse("2026-12-01T00:00:00Z") + Number(columnsOf(row).occurredOn) * 60000).toISOString().slice(0, 7);
    perMonth.set(month, (perMonth.get(month) ?? 0) + 1);
  }
  const busiest = Math.max(0, ...perMonth.values());
  if (busiest > QUARTER * interactions.length) problems.push(`SB-RPT-04 one month holds ${busiest} of ${interactions.length} interactions, over 25%`);
  return problems;
}
