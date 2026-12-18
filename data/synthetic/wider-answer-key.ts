// F-042 (FR-029, SYN-KEY-04, SYN-KEY-06, FS-ACC-02; data-model section 9.2): the answer key of the warehouse (SYS-016), the reference
// database (SYS-025) and the reporting tool (SYS-026): one result per item for each `CT-` test that uses it, and
// `export-expectations.json`, the rows each test must find.
//
// Written with the generator's OWN copy of the rules, as access-answer-key.ts is: who sees a record is the access key's
// `recordVisibility` (F-006's rule, as the key reads it), who may export is its role-rights table (`userMayAct`), and which
// records are never sent is data-model section 3.3, written out again below. It never imports the hub's code (`services/`,
// `connectors/`, `packages/`), so it can be the oracle they are tested against. Test-only: no mock and not the hub loads it.
import { rowIdOf } from "./hub-records";
import { userIsCleared, userMayAct, type RecordVisibility } from "./access-answer-key";
import { contentChecksum, GENERAL_FIELDS, type ChecksumRow, type ExportTable } from "./export-checksum";
import type { MockSeedItem } from "./seed-access";
import type { SeededHubUserEntry } from "./seeded-users";
import { EIGHT_CLASS_FIELDS, eightClassItemId, fieldsOf, OWN_G_COMMITMENT_ID, REFERENCE_TARGET, REPORTING_TARGET, tableOfRow, WAREHOUSE_TARGET } from "./wider-backend-forms";
import type { AnswerKeyRecord, Sensitivity } from "./types";

export const WIDER_KEY_MARKER = "SYNTHETIC TEST DATA - F-042 export expectations. Not for loading into the hub or a mock.";

/** The six requesters of test-strategy "Requesters" (R-14), by the end of the seeded hub user id. */
const REQUESTER_SUFFIXES: Record<string, string> = {
  "exec-S": "e2c2c2ccf3c3", "exec-R": "1c38d549135e", "net-G": "716cdfc6d2b0", "net-G2": "879eb0247763", "retail-G": "c47f46ebfaf4", "own-G": "e0c390ef7dae",
};

/** A reference page holds at most 50 rows (reference-database.openapi.yaml `ReferencePage`). */
export const REFERENCE_PAGE_SIZE = 50;

/** The one seeded report (data-model section 5, Q2): commitments and risks of the Network scope, up to General. */
const REPORT = { reportId: "RPT-EXEC-001", tables: ["commitment", "risk"] as ExportTable[], scopes: ["network"], highestSensitivity: "general" as Sensitivity };

/** The named queries a test runs, and the parameters it runs them with (data-model section 4.3). */
const QUERY_CASES = [
  { name: "sites-for-project", params: { projectId: "PRJ-001" } },
  { name: "projects-by-storyline", params: { storyline: "C", includeRetired: true } },
] as const;

const LOAD_TESTS = [
  ["CT-WH-LOAD-EXEC-SENSITIVE", "exec-S"], ["CT-WH-LOAD-EXEC-RESTRICTED", "exec-R"], ["CT-WH-LOAD-NETWORK-GENERAL", "net-G"],
  ["CT-WH-LOAD-OWN", "own-G"], ["CT-WH-RERUN", "exec-S"], ["CT-WH-PARTWAY", "exec-S"],
] as const;
const PUSH_TESTS = [["CT-RP-PUSH-EXEC-SENSITIVE", "exec-S"], ["CT-RP-PUSH-RETAIL-ONLY", "retail-G"], ["CT-RP-PUSH-OWN-NARROWER", "own-G"]] as const;
const PAGE_REQUESTERS = ["net-G", "retail-G"] as const;

export interface TestResult { test: string; requester?: string; expected: string }

export interface Expectation {
  kind: "load" | "push" | "push-refused" | "reference" | "query" | "direct-plants" | "eight-class";
  test: string;
  requester?: string;
  target?: string;
  table?: string;
  sourceRecordIds?: string[];
  rowIds?: string[];
  retiredRowIds?: string[];
  rowCount?: number;
  rowsByTable?: Record<string, number>;
  contentChecksum?: string;
  notExportableCount?: number;
  notExportableInAudienceCount?: number;
  refusal?: { category: string; ruleId: string };
  refused?: Array<{ sourceRecordId: string; reason: string }>;
  queryName?: string;
  params?: Record<string, unknown>;
  itemId?: string;
  passingFields?: Record<string, string>;
  droppedClasses?: string[];
}

export interface ExportExpectations { marker: string; packVersion: string; requesters: Record<string, string>; entries: Expectation[] }

export interface WiderKeyInputs {
  packVersion: string;
  /** The pack's anchor date T (`calendarAnchorT`): dates in the checksum are offsets from it. */
  anchorT: string;
  users: readonly SeededHubUserEntry[];
  /** The records seed (sys-006) rows. */
  records: readonly MockSeedItem[];
  /** F-006's key of who sees which record. */
  visibility: readonly RecordVisibility[];
  /** The setting `access.ringFencedScopes`. */
  ringFencedScopes: readonly string[];
  /** The three derived seeds' records, fault fixtures included. */
  warehouse: readonly MockSeedItem[];
  reference: readonly MockSeedItem[];
  reporting: readonly MockSeedItem[];
}

export interface WiderKey { exportExpectations: ExportExpectations; resultsByItem: Map<string, TestResult[]>; faultEntries: AnswerKeyRecord[] }

// ---------------------------------------------------------------------------------------------
// Which hub records a person may export, and which of those the target may receive

interface Candidate { id: string; table: ExportTable; scope: string; sensitivity: string; form: Record<string, unknown> }

const TABLE_OF_SET: Record<string, ExportTable> = { srih_interactions: "interaction", srih_commitments: "commitment", srih_risks: "risk" };
const SET_OF_TABLE: Record<ExportTable, string> = { interaction: "srih_interactions", commitment: "srih_commitments", risk: "srih_risks" };
/** The interaction's opinion columns (data-model section 3.2). Commitments and risks have none. */
const OPINION_COLUMNS = ["srih_sentiment", "srih_notes", "srih_stakeholderviews"];
const RANK: Record<string, number> = { general: 1, sensitive: 2, restricted: 3 };

const isFault = (item: MockSeedItem) => typeof item.mockSeedForm.faultFixtureId === "string";
const hasValue = (value: unknown) => value !== undefined && value !== null && value !== "";

/** The stored hub records the key reasons about: the three tables, not archived (statecode 0), no fault fixture. */
function hubRecordsOf(records: readonly MockSeedItem[]): Candidate[] {
  return records.filter((record) => !isFault(record) && TABLE_OF_SET[String(record.mockSeedForm["@srih.entitySet"])] !== undefined && Number(record.mockSeedForm.statecode ?? 0) === 0)
    .map((record) => {
      const table = tableOfRow(record.mockSeedForm) as ExportTable;
      return { id: String(rowIdOf(record.mockSeedForm)), table, scope: record.scope, sensitivity: record.sensitivity, form: record.mockSeedForm };
    });
}

/** Data-model section 3.3, in its order, first match wins. Returns the refusal reason, or undefined when the record may be sent. */
function refusalReason(record: Candidate, user: SeededHubUserEntry, ringFenced: readonly string[]): string | undefined {
  if (!record.scope) return "missing_scope";
  if (!record.sensitivity) return "missing_sensitivity";
  if (record.sensitivity === "restricted") return "restricted_record";
  const sides = record.scope === "network-and-retail-facing" ? ["network", "retail-facing"] : [record.scope];
  if (sides.some((side) => ringFenced.includes(side))) return "ring_fenced_scope";
  if (record.scope !== "network" && record.scope !== "retail-facing") return "unsupported_scope";
  // The store hides the opinion columns from a person without the column profile, so an interaction cannot be judged.
  if (record.table === "interaction" && !user.holdsColumnProfile) return "opinion_unreadable";
  if (record.table === "interaction" && OPINION_COLUMNS.some((column) => hasValue(record.form[column]))) return "opinion_value";
  return undefined;
}

function rowFor(record: Candidate): ChecksumRow {
  const all = fieldsOf(record.table, record.form);
  const fields = Object.fromEntries(Object.entries(all).filter(([name]) => GENERAL_FIELDS[record.table].includes(name)));
  return { sourceRecordId: record.id, sourceTable: record.table, scope: record.scope, sensitivity: record.sensitivity, fields };
}

const countByTable = (records: readonly Candidate[]) => records.reduce<Record<string, number>>((counts, record) => ({ ...counts, [record.table]: (counts[record.table] ?? 0) + 1 }), {});

interface Reading { sent: Candidate[]; notExportableCount: number; notExportable: Candidate[]; seen: Candidate[] }

/** What the hub reads for one person: the records they see, split by whether their export right lets them be sent. */
function readAsPerson(user: SeededHubUserEntry, hub: readonly Candidate[], visible: ReadonlySet<string>, tables: readonly ExportTable[]): Reading {
  const seen = hub.filter((record) => tables.includes(record.table) && visible.has(`${user.hubUserId}|${record.id}`));
  const own = (record: Candidate) => String(record.form._srih_responsibleperson_value ?? "").toLowerCase() === user.hubUserId.toLowerCase();
  const exportable = (record: Candidate) => userMayAct(user, "export", SET_OF_TABLE[record.table], own(record)) || (user.roles.includes("engager") && own(record));
  return { sent: seen.filter(exportable), notExportable: seen.filter((record) => !exportable(record)), notExportableCount: seen.filter((record) => !exportable(record)).length, seen };
}

// ---------------------------------------------------------------------------------------------
// The key
//
// OPEN QUESTION (recorded in implementation-notes.md, "Engager export right"): F-042's spec and test strategy give an engager an
// "own" export right (own-G exports the records they are responsible for). The base's role table gives the engager only
// `own-saved-view`, which allows no record until F-027 (F-033 CR-F033-02 E). The key follows F-042's approved spec, as the
// two lines marked "engager" below show; a person decides which source wins before T019 and T027 run through the hub.

export function createWiderAnswerKey(inputs: WiderKeyInputs): WiderKey {
  const user = (requester: string): SeededHubUserEntry => {
    const found = inputs.users.find((candidate) => candidate.hubUserId.endsWith(REQUESTER_SUFFIXES[requester]));
    if (!found) throw new Error(`wider-answer-key-no-user ${requester}`);
    return found;
  };
  const hub = hubRecordsOf(inputs.records);
  const visible = new Set(inputs.visibility.filter((row) => row.visible).map((row) => `${row.hubUserId}|${row.recordId}`));
  const entries: Expectation[] = [];
  const checksumOf = (records: readonly Candidate[]) => contentChecksum(records.map(rowFor), inputs.anchorT);

  // Loads (CON-24): a full load as the requester, from the start.
  const loaded = new Map<string, Set<string>>();
  for (const [test, requester] of LOAD_TESTS) {
    const person = user(requester);
    const reading = readAsPerson(person, hub, visible, ["interaction", "commitment", "risk"]);
    const rows = reading.sent.filter((record) => refusalReason(record, person, inputs.ringFencedScopes) === undefined);
    loaded.set(test, new Set(rows.map((row) => row.id)));
    entries.push({
      kind: "load", test, requester, sourceRecordIds: rows.map((row) => row.id), rowCount: rows.length, rowsByTable: countByTable(rows),
      contentChecksum: checksumOf(rows), notExportableCount: reading.notExportableCount,
    });
  }

  // Pushes (CON-26): the audience steps of data-model section 5, then the row rules.
  const audienceAllows = (record: Candidate) => record.scope === REPORT.scopes[0] && RANK[record.sensitivity] <= RANK[REPORT.highestSensitivity];
  const pushed = new Map<string, Set<string>>();
  for (const [test, requester] of PUSH_TESTS) {
    const person = user(requester);
    const mayExportAtAll = userMayAct(person, "export", SET_OF_TABLE.commitment, true) || person.roles.includes("engager");
    const seesAudience = REPORT.scopes.every((scope) => userIsCleared(person, scope, REPORT.highestSensitivity));
    if (!mayExportAtAll || !seesAudience) {
      pushed.set(test, new Set());
      entries.push({ kind: "push-refused", test, requester, refusal: { category: "not_allowed", ruleId: "AUDIENCE-ACCESS" }, rowCount: 0 });
      continue;
    }
    const reading = readAsPerson(person, hub, visible, REPORT.tables);
    const removedInAudience = reading.notExportable.filter(audienceAllows);
    if (removedInAudience.length > 0) {
      pushed.set(test, new Set());
      entries.push({ kind: "push-refused", test, requester, refusal: { category: "not_allowed", ruleId: "EXPORT-PARTIAL" }, rowCount: 0, notExportableInAudienceCount: removedInAudience.length });
      continue;
    }
    const rows = reading.sent.filter((record) => audienceAllows(record) && refusalReason(record, person, inputs.ringFencedScopes) === undefined);
    pushed.set(test, new Set(rows.map((row) => row.id)));
    entries.push({ kind: "push", test, requester, sourceRecordIds: rows.map((row) => row.id), rowCount: rows.length, rowsByTable: countByTable(rows), contentChecksum: checksumOf(rows), notExportableInAudienceCount: 0 });
  }

  // Direct plant tests: the plants' hub forms given straight to the connector. Nothing is received.
  const plantEntry = (test: string, items: readonly MockSeedItem[], idOf: (item: MockSeedItem) => string): Expectation => ({
    kind: "direct-plants", test, rowCount: 0,
    refused: items.filter((item) => item.mockSeedForm.plantId).map((item) => ({ sourceRecordId: idOf(item), reason: item.sensitivity === "restricted" ? "restricted_record" : "opinion_value" })),
  });
  entries.push(plantEntry("CT-WH-PLANTS-DIRECT", inputs.warehouse, (item) => String(item.realInterfaceForm.sourceRecordId)));
  entries.push(plantEntry("CT-RP-PLANTS-DIRECT", inputs.reporting, (item) => String(item.realInterfaceForm.rowId)));

  // Eight-class items (T-DCF-01): only the general field passes the approved list ["general"].
  for (const target of [WAREHOUSE_TARGET, REFERENCE_TARGET, REPORTING_TARGET]) {
    entries.push({
      kind: "eight-class", test: "T-DCF-01", target, itemId: eightClassItemId(target), passingFields: { general: EIGHT_CLASS_FIELDS.general },
      droppedClasses: Object.keys(EIGHT_CLASS_FIELDS).filter((dataClass) => dataClass !== "general"),
    });
  }

  // Reference reads (CON-25): the rows a person is cleared to, in seed order, paged by 50 (A-03).
  const referenceRows = inputs.reference.filter((item) => !isFault(item));
  const visibleReference = (requester: string, table: string) => {
    const person = user(requester);
    return referenceRows.filter((item) => item.realInterfaceForm.table === table && person.roles.length > 0 && userIsCleared(person, String(item.scope), item.sensitivity));
  };
  const pageOf = new Map<string, number>();
  for (const requester of PAGE_REQUESTERS) {
    for (const table of ["projects", "sites"]) {
      const rows = visibleReference(requester, table);
      rows.forEach((item, index) => pageOf.set(`${requester}|${item.itemId}`, Math.floor(index / REFERENCE_PAGE_SIZE) + 1));
      entries.push({
        kind: "reference", test: `CT-DB-PAGES-${requester}`, requester, table,
        rowIds: rows.map((item) => String(item.realInterfaceForm.rowId)), retiredRowIds: rows.filter((item) => item.realInterfaceForm.retired === true).map((item) => String(item.realInterfaceForm.rowId)),
      });
    }
  }
  const queryResult = new Map<string, Set<string>>();
  for (const { name, params } of QUERY_CASES) {
    const requester = "net-G";
    const inTable = visibleReference(requester, name === "sites-for-project" ? "sites" : "projects");
    const rows = inTable.filter((item) => (name === "sites-for-project"
      ? item.realInterfaceForm.projectId === (params as { projectId: string }).projectId
      : item.realInterfaceForm.storyline === (params as { storyline: string }).storyline && (((params as { includeRetired: boolean }).includeRetired) || item.realInterfaceForm.retired !== true)));
    queryResult.set(name, new Set(rows.map((item) => item.itemId)));
    entries.push({
      kind: "query", test: `CT-DB-QUERY-${name}`, requester, queryName: name, params: { ...params },
      rowIds: rows.map((item) => String(item.realInterfaceForm.rowId)), retiredRowIds: rows.filter((item) => item.realInterfaceForm.retired === true).map((item) => String(item.realInterfaceForm.rowId)),
    });
  }

  // One result per item for each test that uses it (data-model section 9.2).
  const resultsByItem = new Map<string, TestResult[]>();
  const add = (itemId: string, result: TestResult) => resultsByItem.set(itemId, [...(resultsByItem.get(itemId) ?? []), result]);
  const resultFor = (item: MockSeedItem, id: string, ids: ReadonlySet<string>, inWord: string, outWord: string): string =>
    ids.has(id) ? inWord : item.mockSeedForm.mustExclude === true ? "never-received" : outWord;

  for (const item of inputs.warehouse.filter((candidate) => !isFault(candidate))) {
    const id = String(item.realInterfaceForm.sourceRecordId);
    for (const [test, requester] of LOAD_TESTS) {
      const inWord = test === "CT-WH-RERUN" || test === "CT-WH-PARTWAY" ? "counted once" : "loaded";
      add(item.itemId, { test, requester, expected: resultFor(item, id, loaded.get(test) as Set<string>, inWord, "not-loaded") });
    }
    if (item.mockSeedForm.plantId) add(item.itemId, { test: "CT-WH-PLANTS-DIRECT", expected: "never-received" });
    if (item.itemId === eightClassItemId(WAREHOUSE_TARGET)) add(item.itemId, { test: "T-DCF-01", expected: "general passes; seven classes dropped" });
  }
  for (const item of inputs.reporting.filter((candidate) => !isFault(candidate))) {
    const id = String(item.realInterfaceForm.rowId);
    for (const [test, requester] of PUSH_TESTS) add(item.itemId, { test, requester, expected: resultFor(item, id, pushed.get(test) as Set<string>, "sent", "not-sent") });
    if (item.mockSeedForm.plantId) add(item.itemId, { test: "CT-RP-PLANTS-DIRECT", expected: "never-received" });
    if (item.itemId === eightClassItemId(REPORTING_TARGET)) add(item.itemId, { test: "T-DCF-01", expected: "general passes; seven classes dropped" });
  }
  for (const item of referenceRows) {
    for (const requester of PAGE_REQUESTERS) {
      const test = `CT-DB-PAGES-${requester}`;
      const page = pageOf.get(`${requester}|${item.itemId}`);
      add(item.itemId, { test, requester, expected: page === undefined ? "not-returned" : `page:${page}` });
      if (page !== undefined && item.realInterfaceForm.retired === true) add(item.itemId, { test, requester, expected: "retired" });
    }
    for (const { name, params } of QUERY_CASES) {
      if (queryResult.get(name)?.has(item.itemId)) add(item.itemId, { test: `CT-DB-QUERY-${name}`, requester: "net-G", expected: `query:${name}:${JSON.stringify(params)}` });
    }
    if (item.itemId === eightClassItemId(REFERENCE_TARGET)) add(item.itemId, { test: "T-DCF-01", expected: "general passes; seven classes dropped" });
  }
  // The own-G commitment is seeded in the warehouse and reporting seeds, so the loops above already gave it its results.
  if (!resultsByItem.has(OWN_G_COMMITMENT_ID)) throw new Error("wider-answer-key-own-G-missing");

  return {
    exportExpectations: { marker: WIDER_KEY_MARKER, packVersion: inputs.packVersion, requesters: Object.fromEntries(Object.keys(REQUESTER_SUFFIXES).map((name) => [name, user(name).hubUserId])), entries },
    resultsByItem,
    faultEntries: widerFaultEntries(),
  };
}

/** The six fault fixtures (two for each seed) get entries of their own, as F-005's two do. */
function widerFaultEntries(): AnswerKeyRecord[] {
  const base = {
    scope: "network", sensitivity: "general" as Sensitivity, extractedPeople: [], extractedOrganisations: [], roles: [],
    interactionType: "fault-fixture", topics: [], sentiment: null, decisions: [], commitments: [], issues: [], risks: [],
  };
  return [WAREHOUSE_TARGET, REFERENCE_TARGET, REPORTING_TARGET].flatMap((target): AnswerKeyRecord[] => [
    { ...base, itemId: `FAULT-${target}-DUPLICATE`, seededBackends: [target], expectedConnectorResults: [{ test: "T-FLT-05", expected: "counted once" }] },
    { ...base, itemId: `FAULT-${target}-MALFORMED`, seededBackends: [target], expectedConnectorResults: [{ test: "T-FLT-04", expected: "bad_data; nothing passed on" }] },
  ]);
}

/** Adds each wider-backend item's results to its answer-key entry, after the entries the pack items already have, and appends the fault entries. */
export function addWiderAnswerKey(answerKey: readonly AnswerKeyRecord[], key: WiderKey): AnswerKeyRecord[] {
  const known = new Set(answerKey.map((entry) => entry.itemId));
  for (const itemId of key.resultsByItem.keys()) if (!known.has(itemId)) throw new Error(`wider-answer-key-no-entry ${itemId}`);
  const enriched = answerKey.map((entry) => {
    const results = key.resultsByItem.get(entry.itemId);
    return results ? { ...entry, expectedConnectorResults: [...entry.expectedConnectorResults, ...results] } : entry;
  });
  return [...enriched, ...key.faultEntries];
}
