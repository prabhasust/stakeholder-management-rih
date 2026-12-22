// The connector and the mock read one contract file (T-CTR-01, FR-007, SIM-CON-03, SIM-MCK-01).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  RECORD_STORE_CONTRACT_PATH,
  loadContract,
  validateAgainstContract,
} from "../../connectors/record-store/contract";
import { fromRow, toWriteBody } from "../../connectors/record-store/mapping";
import { loadRecordStoreContract } from "../../mocks/shared/contract-loader";

const uuid = "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b11";

describe("T-CTR-01 one contract file for the connector and the mock", () => {
  it("makes both sides load the same path and the same version", () => {
    const connectorSide = loadContract();
    const mockSide = loadRecordStoreContract();

    expect(connectorSide.path).toBe(RECORD_STORE_CONTRACT_PATH);
    expect(mockSide.path).toBe(connectorSide.path);
    expect(mockSide.version).toBe(connectorSide.version);
    // 1.1.0: F-008's four entity sets are additive (feedback pr-1, item 5).
    // 1.2.0: F-007 adds srih_driveid to srih_document (CR-F007-01, ADR-002), also additive.
    // 1.3.0: F-014 adds change sets, the directory sync's upsert, In/Above/Under, audit values and four organisation
    // columns (CR-F014-01), all additive.
    // 1.4.0: F-016 adds what interactions need (CR-F016-01).
    // 1.5.0: F-027 adds the owner-only table of saved list views (CR-F027-01), also additive.
    // 1.6.0: F-034 adds four entity sets and the sentiment code pattern (CR-03, CR-04); 1.5.0 before the base merge.
    // 1.7.0: F-022 adds the issue and position enums, the draft columns and two entity sets (CR-F022-02, CR-F022-11).
    // 1.8.0: F-031 adds five columns and the owner-only digest choice table (CR-F031-02), all additive.
    // 1.9.0: F-032 adds two entity sets, notifications and notification choices (CR-F032-01), also additive. F-031's 1.8.0 is on the
    // base, so F-032 takes the next minor and 1.8.0 keeps its meaning (pr feedback 3, item 5).
    // 1.10.0: F-045 adds five watch entity sets (CR-F045-02, DEC-F045-20), additive, raised at merge-step after F-032's 1.9.0.
    expect(connectorSide.version).toBe("1.10.0");
  });

  it("reads the file the plan names, not a copy", () => {
    expect(RECORD_STORE_CONTRACT_PATH).toBe("specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml");
    expect(readFileSync(RECORD_STORE_CONTRACT_PATH, "utf8")).toContain("version: 1.10.0");
  });

  it("ADR-002: srih_document declares srih_driveid, the drive half of a document's identity", () => {
    const documentSchema = loadContract().document.components.schemas.Document as { properties: Record<string, Record<string, unknown>> };
    expect(documentSchema.properties.srih_driveid).toEqual({ type: "string", maxLength: 200, "x-data-class": "general", "x-canonical": "driveId" });
  });

  it("ADR-002: the record-store mapping round-trips driveId through srih_driveid", () => {
    const body = toWriteBody("document", { driveId: "drive-network", driveItemId: "sim-DOC-001" });
    expect(body).toMatchObject({ srih_driveid: "drive-network", srih_driveitemid: "sim-DOC-001" });
    expect(fromRow("document", { srih_documentid: uuid, srih_driveid: "drive-network" })).toMatchObject({ id: uuid, driveId: "drive-network" });
  });

  it("lists the contract's paths so a mock route can be compared with them", () => {
    expect(loadContract().paths).toEqual(expect.arrayContaining(["/{entitySet}", "/{entitySet}({id})"]));
  });

  it("refuses a contract file that is missing", () => {
    expect(() => loadContract("specs/005-record-store-connector-and/contracts/missing.yaml")).toThrow("missing");
  });
});

describe("T-CTR-01 the structural validator refuses undeclared properties", () => {
  const contract = loadContract();
  const organisation = {
    accountid: uuid,
    name: "Synthetic Organisation",
    srih_scope: 100000000,
    srih_sensitivity: 100000000,
    statecode: 0,
  };

  it("accepts a reply that holds only declared properties", () => {
    expect(validateAgainstContract(contract, "Organisation", organisation)).toEqual([]);
  });

  it("refuses a reply that holds an undeclared property", () => {
    expect(validateAgainstContract(contract, "Organisation", { ...organisation, governmentid: "x" })).not.toEqual([]);
  });

  it("refuses a value of the wrong type or outside its choice list", () => {
    expect(validateAgainstContract(contract, "Organisation", { ...organisation, srih_sensitivity: 5 })).not.toEqual([]);
    expect(validateAgainstContract(contract, "Organisation", { ...organisation, name: 7 })).not.toEqual([]);
  });

  it("honours format: a malformed identifier is refused", () => {
    expect(validateAgainstContract(contract, "Organisation", { ...organisation, accountid: "not-a-uuid" })).not.toEqual([]);
  });

  it("refuses an error body with an undeclared property", () => {
    const error = { error: { code: "0x80040217", message: "SRIH:RS-01:srih_scope" } };
    expect(validateAgainstContract(contract, "ODataError", error)).toEqual([]);
    expect(validateAgainstContract(contract, "ODataError", { error: { ...error.error, stack: "x" } })).not.toEqual([]);
  });

  it("refuses a name that is not a schema of the contract", () => {
    expect(() => validateAgainstContract(contract, "NoSuchSchema", {})).toThrow("NoSuchSchema");
  });
});
