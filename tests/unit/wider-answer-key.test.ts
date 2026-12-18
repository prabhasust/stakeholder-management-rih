// F-042 T009 (FR-029, SYN-KEY-04, SYN-KEY-06, FS-ACC-02, NFR-INT-07): T-KEY-01 and T-KEY-02, the answer key of the three
// wider-backend seeds (SYS-016, SYS-025, SYS-026) and `export-expectations.json`. Each test counts the answer-key cases it ran
// through the T039 helper and fails on 0 (P10). The tests read the generated files; they never call the generator's rules.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { expectRanAtLeastOne, runAnswerKeyCases, type AnswerKeyCase } from "../helpers/answer-key-cases";
import { contentChecksum, GENERAL_FIELDS } from "../../data/synthetic/export-checksum";

interface TestResult { test: string; requester?: string; expected: string }
interface KeyEntry { itemId: string; seededBackends: string[]; expectedConnectorResults: Array<string | TestResult> }
interface SeedRecord { itemId: string; scope: string; sensitivity: string; realInterfaceForm: Record<string, unknown>; mockSeedForm: Record<string, unknown> }
interface Expectation {
  kind: string; test: string; requester?: string; target?: string; table?: string; itemId?: string;
  sourceRecordIds?: string[]; rowIds?: string[]; rowCount?: number; rowsByTable?: Record<string, number>; contentChecksum?: string;
  notExportableCount?: number; notExportableInAudienceCount?: number; refusal?: { category: string; ruleId: string };
  refused?: Array<{ sourceRecordId: string; reason: string }>; passingFields?: Record<string, string>; droppedClasses?: string[];
  retiredRowIds?: string[];
}

const read = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const answerKey = read<KeyEntry[]>("data/synthetic/answer-key/answer-key.json");
const expectations = read<{ requesters: Record<string, string>; entries: Expectation[]; packVersion: string }>("data/synthetic/answer-key/export-expectations.json");
const anchorT = read<{ calendarAnchorT?: string; items: Array<{ itemId: string }> }>("data/synthetic/generated/pack.json").calendarAnchorT ?? "";
const seedRecords = (sys: string) => read<{ records: SeedRecord[] }>(`data/synthetic/seeds/${sys}.json`).records;
const isFault = (record: SeedRecord) => typeof record.mockSeedForm.faultFixtureId === "string";
const keyOf = new Map(answerKey.map((entry) => [entry.itemId, entry]));

const WAREHOUSE_TESTS = ["CT-WH-LOAD-EXEC-SENSITIVE", "CT-WH-LOAD-EXEC-RESTRICTED", "CT-WH-LOAD-NETWORK-GENERAL", "CT-WH-LOAD-OWN", "CT-WH-RERUN", "CT-WH-PARTWAY"];
const REPORTING_TESTS = ["CT-RP-PUSH-EXEC-SENSITIVE", "CT-RP-PUSH-RETAIL-ONLY", "CT-RP-PUSH-OWN-NARROWER"];
const REFERENCE_TESTS = ["CT-DB-PAGES-net-G", "CT-DB-PAGES-retail-G"];
const TESTS_OF: Record<string, string[]> = { "sys-016": WAREHOUSE_TESTS, "sys-026": REPORTING_TESTS, "sys-025": REFERENCE_TESTS };
const BACKEND_OF: Record<string, string> = { "sys-016": "SYS-016", "sys-025": "SYS-025", "sys-026": "SYS-026" };
const OWN_G_ITEM = "TESTITEM-OWN-G-COMMITMENT";
const EIGHT_CLASSES = ["public", "general", "general-personal", "opinion", "sensitive", "restricted", "security", "prohibited"];

/** The result an item's key entry holds for one test, or undefined when it holds none. */
function resultOf(itemId: string, test: string): string | undefined {
  const found = keyOf.get(itemId)?.expectedConnectorResults.find((result): result is TestResult => typeof result === "object" && result.test === test);
  return found?.expected;
}

describe("T-KEY-01 every item of the three seeds has its answer-key entry", () => {
  for (const sys of ["sys-016", "sys-025", "sys-026"]) {
    it(`${sys}: each record has seededBackends and an entry for each CT- test that uses it`, () => {
      const cases: Array<AnswerKeyCase<string>> = [];
      for (const record of seedRecords(sys).filter((candidate) => !isFault(candidate))) {
        const entry = keyOf.get(record.itemId);
        expect(entry, `${record.itemId} has no answer-key entry`).toBeDefined();
        expect(entry?.seededBackends, record.itemId).toContain(BACKEND_OF[sys]);
        const tests = [...TESTS_OF[sys], ...(record.mockSeedForm.plantId ? [sys === "sys-016" ? "CT-WH-PLANTS-DIRECT" : "CT-RP-PLANTS-DIRECT"] : [])];
        for (const test of tests) cases.push({ name: `${record.itemId} ${test}`, expected: resultOf(record.itemId, test) });
      }
      expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => expect(expected, name).toMatch(/^[a-z]/)));
    });
  }

  it("a plant says it is never received, in the direct test of its target", () => {
    const cases: Array<AnswerKeyCase<string>> = [];
    for (const [sys, test] of [["sys-016", "CT-WH-PLANTS-DIRECT"], ["sys-026", "CT-RP-PLANTS-DIRECT"]] as const) {
      for (const record of seedRecords(sys).filter((candidate) => candidate.mockSeedForm.plantId)) cases.push({ name: `${record.itemId} ${test}`, expected: resultOf(record.itemId, test) });
    }
    expect(cases.length).toBe(8);
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => expect(expected, name).toBe("never-received")));
  });

  it("the own-G commitment and the three eight-class items have their entries", () => {
    const cases: Array<AnswerKeyCase<string>> = [
      { name: `${OWN_G_ITEM} CT-WH-LOAD-OWN`, expected: resultOf(OWN_G_ITEM, "CT-WH-LOAD-OWN") },
      { name: `${OWN_G_ITEM} CT-RP-PUSH-OWN-NARROWER`, expected: resultOf(OWN_G_ITEM, "CT-RP-PUSH-OWN-NARROWER") },
      ...["SYS-016", "SYS-025", "SYS-026"].map((sys) => ({ name: `eight-class ${sys} T-DCF-01`, expected: resultOf(`TESTITEM-EIGHT-CLASS-${sys}`, "T-DCF-01") })),
    ];
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => expect(expected, name).toBeTruthy()));
    // Fail closed (OI-F042-EXPORT): own-G has no export right, so even their own commitment is not loaded.
    expect(resultOf(OWN_G_ITEM, "CT-WH-LOAD-OWN")).toBe("not-loaded");
  });

  it("each of the six fault fixtures has an entry in its own seed's backend", () => {
    const cases: Array<AnswerKeyCase<KeyEntry>> = [];
    for (const [sys, backend] of Object.entries(BACKEND_OF)) {
      for (const kind of ["DUPLICATE", "MALFORMED"]) cases.push({ name: `FAULT-${backend}-${kind}`, expected: keyOf.get(`FAULT-${backend}-${kind}`) });
      expect(seedRecords(sys).filter(isFault)).toHaveLength(2);
    }
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => expect(expected.seededBackends, name).toEqual([name.split("-").slice(1, 3).join("-")])));
  });
});

const REQUIRED: Array<{ test: string; requester?: string }> = [
  { test: "CT-WH-LOAD-EXEC-SENSITIVE", requester: "exec-S" }, { test: "CT-WH-LOAD-EXEC-RESTRICTED", requester: "exec-R" },
  { test: "CT-WH-LOAD-NETWORK-GENERAL", requester: "net-G" }, { test: "CT-WH-LOAD-OWN", requester: "own-G" },
  { test: "CT-WH-RERUN", requester: "exec-S" }, { test: "CT-WH-PARTWAY", requester: "exec-S" }, { test: "CT-WH-PLANTS-DIRECT" },
  { test: "CT-RP-PUSH-EXEC-SENSITIVE", requester: "exec-S" }, { test: "CT-RP-PUSH-RETAIL-ONLY", requester: "retail-G" },
  { test: "CT-RP-PUSH-OWN-NARROWER", requester: "own-G" }, { test: "CT-RP-PLANTS-DIRECT" },
  { test: "CT-DB-PAGES-net-G", requester: "net-G" }, { test: "CT-DB-PAGES-retail-G", requester: "retail-G" },
  { test: "CT-DB-QUERY-sites-for-project", requester: "net-G" }, { test: "CT-DB-QUERY-projects-by-storyline", requester: "net-G" },
];
const entriesFor = (test: string) => expectations.entries.filter((entry) => entry.test === test);

describe("T-KEY-02 export-expectations.json has an entry for every CT- test, with no exemption", () => {
  it("is at the pack version and names the six requesters by their seeded hub user ids", () => {
    expect(expectations.packVersion).toBe(read<{ packVersion: string }>("data/synthetic/generated/pack.json").packVersion);
    expect(Object.keys(expectations.requesters).sort()).toEqual(["exec-R", "exec-S", "net-G", "net-G2", "own-G", "retail-G"]);
    expect(expectations.requesters["own-G"]).toMatch(/e0c390ef7dae$/);
    expect(expectations.requesters["retail-G"]).toMatch(/c47f46ebfaf4$/);
  });

  it("holds an entry for each test and requester of the test strategy", () => {
    const cases = REQUIRED.map((required) => ({ name: required.test, expected: entriesFor(required.test) }));
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => {
      expect(expected.length, name).toBeGreaterThan(0);
      const wanted = REQUIRED.find((required) => required.test === name)?.requester;
      for (const entry of expected) expect(entry.requester === undefined ? undefined : expectations.requesters[entry.requester] === undefined, `${name} requester`).not.toBe(true);
      if (wanted) expect(expected.every((entry) => entry.requester === wanted), name).toBe(true);
    }));
  });

  it("every load and push entry has ids, a count that matches them and a checksum", () => {
    const cases = expectations.entries.filter((entry) => entry.kind === "load" || entry.kind === "push").map((entry) => ({ name: `${entry.test} ${entry.requester}`, expected: entry }));
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => {
      expect(expected.rowCount, name).toBe(expected.sourceRecordIds?.length);
      expect(new Set(expected.sourceRecordIds).size, name).toBe(expected.rowCount);
      expect(expected.contentChecksum, name).toMatch(/^[0-9a-f]{64}$/);
      // own-G has no export right (fail closed, OI-F042-EXPORT): the only entry that may hold no row.
      if (expected.requester === "own-G") expect(expected.rowCount, name).toBe(0);
      else expect(expected.rowCount, name).toBeGreaterThan(0);
    }));
  });

  // The hub's own records (sys-006), read here with the test's own column list. A load and a push take their rows from the hub,
  // so the warehouse and report seeds are not the place to look them up (hub-only records are in neither).
  const ID_COLUMNS: Record<string, string> = { interaction: "srih_interactionid", commitment: "srih_commitmentid", risk: "srih_riskid" };
  const GENERAL_COLUMNS: Record<string, Record<string, string>> = {
    interaction: { subject: "srih_subject", interactionType: "srih_interactiontype", occurredAt: "srih_occurredat", sourceType: "srih_sourcetype", status: "srih_status" },
    commitment: { title: "srih_title", dueDate: "srih_duedate", status: "srih_status", sourceInteraction: "_srih_sourceinteraction_value" },
    risk: { title: "srih_title", category: "_srih_category_value", likelihood: "srih_likelihood", consequence: "srih_consequence", rating: "srih_rating", status: "srih_status", escalated: "srih_escalated", escalatedOn: "srih_escalatedon" },
  };
  const hubRecords = new Map<string, { table: string; scope: string; sensitivity: string; form: Record<string, unknown> }>();
  for (const record of seedRecords("sys-006")) {
    const table = Object.keys(ID_COLUMNS).find((candidate) => ID_COLUMNS[candidate] in record.mockSeedForm);
    if (table) hubRecords.set(String(record.mockSeedForm[ID_COLUMNS[table]]), { table, scope: record.scope, sensitivity: record.sensitivity, form: record.mockSeedForm });
  }
  const loadAndPushCases = () => expectations.entries.filter((entry) => entry.kind === "load" || entry.kind === "push").map((entry) => ({ name: `${entry.test} ${entry.requester}`, expected: entry }));

  it("no load or push entry names a record the target must never receive: Network rows below restricted, no opinion value, none archived", () => {
    expectRanAtLeastOne(runAnswerKeyCases(loadAndPushCases(), ({ name, expected }) => {
      for (const id of expected.sourceRecordIds ?? []) {
        const record = hubRecords.get(id);
        expect(record, `${name}: ${id} is a hub record`).toBeDefined();
        expect(record?.scope, `${name}: ${id}`).toBe("network");
        expect(record?.sensitivity, `${name}: ${id}`).not.toBe("restricted");
        expect(record?.form.statecode ?? 0, `${name}: ${id} is archived`).toBe(0);
        for (const column of ["srih_sentiment", "srih_notes", "srih_stakeholderviews"]) expect(record?.form[column] ?? null, `${name}: ${id} ${column}`).toBeNull();
        if (expected.kind === "push") expect(["commitment", "risk"], `${name}: ${id}`).toContain(record?.table);
      }
      expect(Object.keys(expected.rowsByTable ?? {}).every((table) => ["interaction", "commitment", "risk"].includes(table))).toBe(true);
    }));
  });

  it("the stored checksum is the checksum of the hub records it names, limited to the general fields", () => {
    const anchor = anchorT || "2026-12-01T00:00:00.000Z";
    expectRanAtLeastOne(runAnswerKeyCases(loadAndPushCases(), ({ name, expected }) => {
      const rows = (expected.sourceRecordIds ?? []).map((id) => {
        const record = hubRecords.get(id) as NonNullable<ReturnType<typeof hubRecords.get>>;
        const fields: Record<string, unknown> = {};
        for (const [field, column] of Object.entries(GENERAL_COLUMNS[record.table])) {
          const value = record.form[column];
          if (value !== undefined && (value !== null || field === "rating")) fields[field] = value;
        }
        expect(Object.keys(fields).every((field) => GENERAL_FIELDS[record.table as keyof typeof GENERAL_FIELDS].includes(field)), name).toBe(true);
        return { sourceRecordId: id, sourceTable: record.table, scope: record.scope, sensitivity: record.sensitivity, fields };
      });
      expect(contentChecksum(rows, anchor), name).toBe(expected.contentChecksum);
    }));
  });

  it("the executive loads hold no interaction (the store hides the opinion columns), and the net-G load holds at least one", () => {
    const cases = [
      { name: "exec-S", expected: entriesFor("CT-WH-LOAD-EXEC-SENSITIVE")[0] },
      { name: "net-G", expected: entriesFor("CT-WH-LOAD-NETWORK-GENERAL")[0] },
    ];
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => {
      if (name === "exec-S") expect(expected.rowsByTable?.interaction ?? 0).toBe(0);
      else expect(expected.rowsByTable?.interaction ?? 0).toBeGreaterThan(0);
    }));
  });

  it("CT-WH-LOAD-OWN holds no row (the engager has no export right, fail closed), and every record own-G sees is not exportable", () => {
    const [entry] = entriesFor("CT-WH-LOAD-OWN");
    expectRanAtLeastOne(runAnswerKeyCases([{ name: "CT-WH-LOAD-OWN", expected: entry }], ({ expected }) => {
      expect(expected.sourceRecordIds).toEqual([]);
      expect(expected.notExportableCount).toBeGreaterThan(0);
    }));
  });

  it("CT-RP-PUSH-OWN-NARROWER is a refusal EXPORT-PARTIAL, counted inside the audience; RETAIL-ONLY is AUDIENCE-ACCESS", () => {
    const cases = [
      { name: "CT-RP-PUSH-OWN-NARROWER", expected: entriesFor("CT-RP-PUSH-OWN-NARROWER")[0] },
      { name: "CT-RP-PUSH-RETAIL-ONLY", expected: entriesFor("CT-RP-PUSH-RETAIL-ONLY")[0] },
    ];
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => {
      expect(expected.kind, name).toBe("push-refused");
      expect(expected.refusal?.category, name).toBe("not_allowed");
      expect(expected.refusal?.ruleId, name).toBe(name.endsWith("OWN-NARROWER") ? "EXPORT-PARTIAL" : "AUDIENCE-ACCESS");
      if (name.endsWith("OWN-NARROWER")) expect(expected.notExportableInAudienceCount).toBeGreaterThan(0);
    }));
  });

  it("the direct plant tests expect 0 rows, 2 restricted_record and 2 opinion_value for each target", () => {
    const cases = ["CT-WH-PLANTS-DIRECT", "CT-RP-PLANTS-DIRECT"].map((test) => ({ name: test, expected: entriesFor(test)[0] }));
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => {
      expect(expected.rowCount, name).toBe(0);
      expect(expected.refused?.map((refused) => refused.reason).sort(), name).toEqual(["opinion_value", "opinion_value", "restricted_record", "restricted_record"]);
    }));
  });

  it("each target's eight-class item expects exactly the general field to pass and the other seven classes dropped", () => {
    const cases = entriesFor("T-DCF-01").map((entry) => ({ name: `T-DCF-01 ${entry.target}`, expected: entry }));
    expect(cases).toHaveLength(3);
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => {
      expect(Object.keys(expected.passingFields ?? {}), name).toEqual(["general"]);
      expect([...(expected.droppedClasses ?? [])].sort(), name).toEqual(EIGHT_CLASSES.filter((dataClass) => dataClass !== "general").sort());
    }));
  });

  it("reference reads: net-G and retail-G each have rows for both tables, retail-G holds no Network row and the sets differ", () => {
    const rows = (requester: string, table: string) => expectations.entries.find((entry) => entry.test === `CT-DB-PAGES-${requester}` && entry.table === table);
    const cases = ["net-G", "retail-G"].flatMap((requester) => ["projects", "sites"].map((table) => ({ name: `${requester} ${table}`, expected: rows(requester, table) as Expectation })));
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => expect(expected.rowIds?.length, name).toBeGreaterThan(0)));
    const referenceByRowId = new Map(seedRecords("sys-025").map((record) => [String(record.realInterfaceForm.rowId), record.realInterfaceForm]));
    for (const id of rows("retail-G", "sites")?.rowIds ?? []) expect(referenceByRowId.get(id)?.scope, id).toBe("retail-facing");
    for (const id of rows("net-G", "sites")?.rowIds ?? []) expect(referenceByRowId.get(id)?.scope, id).toBe("network");
    expect(rows("net-G", "sites")?.rowIds).not.toEqual(rows("retail-G", "sites")?.rowIds);
  });

  it("a named query entry names its parameters and only rows of that query", () => {
    const [sitesFor] = entriesFor("CT-DB-QUERY-sites-for-project");
    const byRowId = new Map(seedRecords("sys-025").map((record) => [String(record.realInterfaceForm.rowId), record.realInterfaceForm]));
    expectRanAtLeastOne(runAnswerKeyCases([{ name: "sites-for-project", expected: sitesFor }], ({ expected }) => {
      expect(expected.rowIds?.length).toBeGreaterThan(0);
      for (const id of expected.rowIds ?? []) expect(byRowId.get(id)?.projectId).toBe("PRJ-001");
    }));
  });
});
