// F-027 T005 (c), T-DCF-01: data classes at the edge of CON-10 (FR-012, FR-034, NFR-003, NFR-INT-08, SIM-CON-07).
// SYS-008 may receive `general` and `sensitive` data only (catalogue). Nothing the hub sends is of another class, a
// column of another class is refused on the way in, and a send is refused unless the processing location is Australia.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { filterDataClasses } from "../../connectors/shared/data-class-filter";
import { createReportsMapping, loadReportsMapping, VENDOR_CONTRACT_PATH } from "../../connectors/reports/mapping";
import { readReportsSettings } from "../../connectors/reports/settings";

const ID = "0e5a1000-0000-5000-8000-000000000001";
const mapping = loadReportsMapping();
const settings = readReportsSettings({});

/** The fields one executeQueries call sends, named as the class map names them. */
const OUTGOING_SAMPLE: Record<string, unknown> = {
  groupId: ID, datasetId: ID, "x-ms-client-request-id": "req-f027-1", "x-srih-mock-run": "MOCK-TOKEN-run",
  "queries[].query": "EVALUATE 'Organisations'", "serializerSettings.includeNulls": true,
};

const contractCopy = (): Record<string, unknown> => parse(readFileSync(VENDOR_CONTRACT_PATH, "utf8")) as Record<string, unknown>;

function organisationRow(changes: Record<string, unknown> = {}): Record<string, unknown> {
  const row = { organisationId: ID, scope: "network", sensitivity: "general", recordState: "active", dataClass: "general", ...changes };
  return Object.fromEntries(Object.entries(row).map(([column, value]) => [`Organisations[${column}]`, value]));
}

describe("T-DCF-01 what the hub sends", () => {
  it("fr_034 every field of a send is of class general, so the filter drops nothing", () => {
    const result = filterDataClasses({
      value: OUTGOING_SAMPLE, approvedDataClasses: mapping.outgoingDataClasses,
      targetApprovedDataClasses: [...settings.approvedDataClasses], processingLocation: "Australia",
    });
    expect(result).toMatchObject({ refused: false, omittedFieldNames: [] });
    expect(Object.keys(result.value).sort()).toEqual(Object.keys(OUTGOING_SAMPLE).sort());
  });

  it("nfr_003 the map holds a class for each field the sample sends, and no field is classed outside general", () => {
    for (const field of Object.keys(OUTGOING_SAMPLE)) expect(mapping.outgoingDataClasses[field], field).toBe("general");
  });

  it.each([undefined, "UnitedStates", "australia"])("nfr_003 a send with the processing location %s is refused whole", (location) => {
    const result = filterDataClasses({
      value: OUTGOING_SAMPLE, approvedDataClasses: mapping.outgoingDataClasses,
      targetApprovedDataClasses: [...settings.approvedDataClasses], processingLocation: location as "Australia" | undefined,
    });
    expect(result.refused).toBe(true);
    expect(result.value).toEqual({});
  });

  it("nfr_int_08 a copy of the contract with one class removed is refused when it is loaded", () => {
    const copy = contractCopy();
    const headers = (copy.components as Record<string, Record<string, Record<string, Record<string, unknown>>>>).parameters;
    delete headers.ClientRequestId.schema["x-data-class"];
    expect(() => createReportsMapping(copy)).toThrow(/x-ms-client-request-id/);
  });
});

describe("T-DCF-01 what the hub receives", () => {
  it("fr_012 a row of general columns, with a dataClass of general or sensitive, is accepted", () => {
    expect(mapping.mapRow("Organisations", organisationRow())).toMatchObject({ status: "ok" });
    expect(mapping.mapRow("Organisations", organisationRow({ dataClass: "sensitive", sensitivity: "sensitive" }))).toMatchObject({ status: "ok" });
  });

  it.each(["public", "general-personal", "restricted", "opinion", "security", ""])("fr_012 a row whose dataClass is %j is bad_data (G3 carry-in 2)", (dataClass) => {
    expect(mapping.mapRow("Organisations", organisationRow({ dataClass }))).toEqual({ status: "bad_data", fieldName: "Organisations[dataClass]" });
  });

  it.each(["public", "general-personal"])("fr_012 a column the contract classes %s is bad_data when a reply carries it", (dataClass) => {
    const copy = contractCopy();
    const columns = (copy.components as Record<string, Record<string, Record<string, Record<string, Record<string, unknown>>>>>)["x-dataset"].Organisations.properties;
    columns["Organisations[organisationId]"]["x-data-class"] = dataClass;
    const strictMapping = createReportsMapping(copy);
    expect(strictMapping.mapRow("Organisations", organisationRow())).toEqual({ status: "bad_data", fieldName: "Organisations[organisationId]" });
  });
});
