// F-027 T005 (b), T-MAP-01: mapping.ts is the one place a vendor key "<Table>[<column>]" becomes a hub column
// (data-model §3; FR-012, NFR-INT-02, SIM-CON-04). The expected columns are written out here from data-model §3, so the
// test does not take them from the code it checks.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { createReportsMapping, loadReportsMapping, REPORT_TABLES, VENDOR_CONTRACT_PATH, type ReportTable } from "../../connectors/reports/mapping";

const ID = (n: number): string => `0e5a1000-0000-5000-8000-${String(n).padStart(12, "0")}`;
const COMMON = ["scope", "sensitivity", "recordState", "dataClass"];

/** data-model §3, table by table: the columns besides the four every row has. */
const COLUMNS: Record<ReportTable, string[]> = {
  Organisations: ["organisationId"],
  Stakeholders: ["stakeholderId", "organisationId"],
  Interactions: ["interactionId", "subject", "interactionType", "occurredOn", "status", "removal"],
  InteractionLinks: ["interactionId", "stakeholderId", "roleId"],
  InteractionTopics: ["interactionId", "topicId"],
  Commitments: ["commitmentId", "title", "status", "dueDate", "sourceInteractionId"],
  Risks: ["riskId", "title", "status", "likelihood", "consequence", "rating", "raisedOn", "escalationLevel", "escalatingRole", "escalatedOn"],
  ArtefactLinks: ["artefactId", "artefactKind", "stakeholderId", "interactionId"],
};

const VALUES: Record<ReportTable, Record<string, string | number | null>> = {
  Organisations: { organisationId: ID(1) },
  Stakeholders: { stakeholderId: ID(2), organisationId: ID(1) },
  Interactions: { interactionId: ID(3), subject: "Synthetic briefing", interactionType: "meeting", occurredOn: "2026-11-02T09:00:00Z", status: "confirmed", removal: null },
  InteractionLinks: { interactionId: ID(3), stakeholderId: ID(2), roleId: null },
  InteractionTopics: { interactionId: ID(3), topicId: ID(4) },
  Commitments: { commitmentId: ID(5), title: "Synthetic commitment", status: "open", dueDate: "2026-12-20", sourceInteractionId: null },
  Risks: { riskId: ID(6), title: "Synthetic risk", status: "open", likelihood: 3, consequence: 4, rating: 12, raisedOn: "2026-10-01", escalationLevel: "elt", escalatingRole: "se-lead", escalatedOn: "2026-11-20T00:00:00Z" },
  ArtefactLinks: { artefactId: ID(5), artefactKind: "commitment", stakeholderId: ID(2), interactionId: null },
};

const COMMON_VALUES = { scope: "network", sensitivity: "general", recordState: "active", dataClass: "general" };

/** One valid row as the reporting service returns it: keys "<Table>[<column>]". */
function vendorRow(table: ReportTable, changes: Record<string, unknown> = {}): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const [column, value] of Object.entries({ ...VALUES[table], ...COMMON_VALUES, ...changes })) row[`${table}[${column}]`] = value;
  return row;
}

const mapping = loadReportsMapping();

describe("T-MAP-01 every x-dataset key maps to its data-model §3 column", () => {
  it("fr_012 the eight tables are those of data-model §3", () => {
    expect([...REPORT_TABLES]).toEqual(Object.keys(COLUMNS));
  });

  it.each(Object.keys(COLUMNS) as ReportTable[])("fr_012 %s maps exactly its columns, and the four every row has", (table) => {
    expect([...mapping.columnsOf(table)].sort()).toEqual([...COLUMNS[table], ...COMMON].sort());
  });

  it.each(Object.keys(COLUMNS) as ReportTable[])("fr_012 a valid %s row comes out keyed by the hub's column names", (table) => {
    const outcome = mapping.mapRow(table, vendorRow(table));
    expect(outcome).toEqual({ status: "ok", value: { ...VALUES[table], ...COMMON_VALUES } });
  });

  it("fr_012 a key the table's schema does not list is bad_data, naming the key and not its value", () => {
    const outcome = mapping.mapRow("Commitments", { ...vendorRow("Commitments"), "Commitments[description]": "Secret text" });
    expect(outcome).toEqual({ status: "bad_data", fieldName: "Commitments[description]" });
  });

  it("fr_012 a key of another table is bad_data too", () => {
    expect(mapping.mapRow("Organisations", { ...vendorRow("Organisations"), "Stakeholders[stakeholderId]": ID(2) })).toMatchObject({ status: "bad_data" });
  });

  it("fr_012 a missing column and a value of the wrong type are bad_data", () => {
    const missing = vendorRow("Risks");
    delete missing["Risks[likelihood]"];
    expect(mapping.mapRow("Risks", missing)).toMatchObject({ status: "bad_data" });
    expect(mapping.mapRow("Risks", vendorRow("Risks", { likelihood: "high" }))).toMatchObject({ status: "bad_data" });
  });

  it("fr_012 a row that is not an object is bad_data", () => {
    expect(mapping.mapRow("Organisations", "not a row")).toMatchObject({ status: "bad_data" });
  });
});

describe("T-MAP-01 vendor fields the hub does not read are dropped", () => {
  it("nfr_int_02 a report keeps only its id, name and dataset id", () => {
    const outcome = mapping.mapReport({ id: ID(10), name: "Synthetic report", datasetId: ID(11), webUrl: "https://example.test/r", embedUrl: "https://example.test/e", reportType: "PowerBIReport" });
    expect(outcome).toEqual({ status: "ok", value: { reportId: ID(10), name: "Synthetic report", datasetId: ID(11) } });
  });

  it("nfr_int_02 a report with no dataset id is bad_data", () => {
    expect(mapping.mapReport({ id: ID(10), name: "Synthetic report" })).toMatchObject({ status: "bad_data" });
  });

  it("nfr_int_02 a refresh entry keeps only its status and end time", () => {
    const outcome = mapping.mapRefreshStatus({ value: [{ status: "Completed", endTime: "2026-12-01T05:00:00Z", requestId: ID(12), refreshType: "ViaApi" }], "@odata.context": "x" });
    expect(outcome).toEqual({ status: "ok", value: { lastRefreshAt: "2026-12-01T05:00:00Z", lastRefreshFailed: false } });
  });

  it.each([
    ["Failed", true],
    ["Completed", false],
  ])("fr_008 a %s refresh gives lastRefreshFailed %s", (status, failed) => {
    expect(mapping.mapRefreshStatus({ value: [{ status, endTime: "2026-12-01T05:00:00Z" }] })).toMatchObject({ status: "ok", value: { lastRefreshFailed: failed } });
  });

  it.each(["Unknown", "Disabled"])("fr_008 a %s refresh, and no entry at all, give no time and no failure", (status) => {
    expect(mapping.mapRefreshStatus({ value: [{ status }] })).toEqual({ status: "ok", value: { lastRefreshAt: null, lastRefreshFailed: false } });
    expect(mapping.mapRefreshStatus({ value: [] })).toEqual({ status: "ok", value: { lastRefreshAt: null, lastRefreshFailed: false } });
  });

  it("nfr_int_02 a refresh status the contract does not list is bad_data", () => {
    expect(mapping.mapRefreshStatus({ value: [{ status: "Exploded" }] })).toMatchObject({ status: "bad_data" });
  });
});

describe("the class map is built from the contract, not from the code", () => {
  const document = (): Record<string, unknown> => parse(readFileSync(VENDOR_CONTRACT_PATH, "utf8")) as Record<string, unknown>;

  it("nfr_int_08 a copy of the contract with one class removed is refused when it is loaded, naming the field", () => {
    const copy = document();
    const parameters = (copy.components as Record<string, Record<string, Record<string, Record<string, unknown>>>>).parameters;
    delete parameters.GroupId.schema["x-data-class"];
    expect(() => createReportsMapping(copy)).toThrow(/groupId/);
  });

  it("nfr_int_08 a copy with a column class removed is refused too", () => {
    const copy = document();
    const organisations = (copy.components as Record<string, Record<string, Record<string, Record<string, Record<string, unknown>>>>>)["x-dataset"].Organisations.properties;
    delete organisations["Organisations[organisationId]"]["x-data-class"];
    expect(() => createReportsMapping(copy)).toThrow(/Organisations/);
  });

  it("nfr_int_08 the real contract loads, and every outgoing field is general", () => {
    expect(Object.keys(mapping.outgoingDataClasses).length).toBeGreaterThan(0);
    expect(Object.values(mapping.outgoingDataClasses).every((dataClass) => dataClass === "general")).toBe(true);
  });
});
