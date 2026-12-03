// T-CTR-01 (file part) and T-SEED-01 (schema part): the document store's contract files parse, name every operation the
// port needs, and refuse what they should (FR-012, FR-026, FR-037, SIM-CON-03, SIM-MCK-01).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FolderLayoutError, readFolderLayout } from "../../connectors/document-store/folder-layout";
import { graphOperationIds, LAYOUT_SCHEMA_PATH, readGraphContract, SEED_SCHEMA_PATH, schemaProblems } from "../helpers/documents-schemas";

const DEFAULT_LAYOUT_PATH = "services/bff/src/config/document-folder-layout.json";

// The operations contracts/document-store-port.md names in its "Target calls" column.
const OPERATIONS_THE_PORT_NAMES = [
  "listDrives", "listChildren", "getItem", "getItemContent", "uploadSmallFile", "getItemByPath", "moveItem",
  "copyItem", "getCopyStatus", "deleteItem", "listPermissions", "grantFolderPermission", "createLibrary", "createFolder", "getDelta",
  "updateListItemFields",
];

function defaultLayout(): Record<string, unknown> {
  return JSON.parse(readFileSync(DEFAULT_LAYOUT_PATH, "utf8")) as Record<string, unknown>;
}

describe("T-CTR-01 the Graph contract file", () => {
  it("parses as OpenAPI 3.1", () => {
    expect(readGraphContract().openapi).toMatch(/^3\.1\./);
  });

  it("holds every operationId the port contract names, each once", () => {
    const declared = graphOperationIds();
    for (const operationId of OPERATIONS_THE_PORT_NAMES) expect(declared.filter((id) => id === operationId)).toHaveLength(1);
  });
});

describe("T-CTR-01 the folder layout setting and its schema", () => {
  it("accepts the default layout, through the layout reader and the schema alike", () => {
    expect(schemaProblems(LAYOUT_SCHEMA_PATH)(defaultLayout())).toEqual([]);
    expect(readFolderLayout(defaultLayout()).version).toBe("1.0.0");
  });

  it("refuses a layout with an undeclared property", () => {
    const layout = { ...defaultLayout(), extraSetting: true };
    expect(schemaProblems(LAYOUT_SCHEMA_PATH)(layout)).not.toEqual([]);
    expect(() => readFolderLayout(layout)).toThrow(FolderLayoutError);
  });

  it("refuses a layout whose scope is missing a folder for one of the levels", () => {
    const layout = defaultLayout() as { scopes: Array<{ folders: unknown[] }> };
    layout.scopes[0].folders = layout.scopes[0].folders.slice(0, 2);
    expect(() => readFolderLayout(layout)).toThrow(/level/);
  });

  it("refuses a layout that names the same scope twice", () => {
    const layout = defaultLayout() as { scopes: unknown[] };
    layout.scopes = [layout.scopes[0], layout.scopes[0]];
    expect(() => readFolderLayout(layout)).toThrow(/scope/);
  });
});

describe("T-SEED-01 the documents seed schema refuses an item it should", () => {
  const problems = schemaProblems(SEED_SCHEMA_PATH);
  const item = {
    itemId: "DOC-TEST-001", kind: "document", parentRecordId: "INT-001", parentTable: "interaction", scope: "network",
    sensitivity: "general", dataClass: "general", responsiblePersonId: "SEED-USER-001", permittedViewers: ["SEED-USER-001"],
    driveId: "drive-network", folderPath: "/general", graphItemId: "sim-DOC-TEST-001", fileName: "DOC-TEST-001--test.txt",
    documentType: "briefing-note", sensitivityLabelId: "placeholder-label-general", dateOffset: -3, rebasingRuleId: "rebasing-t",
    simulatedMarking: true,
    mockSeedForm: { title: "Test", body: "Test body", simulatedFooter: "SIMULATED DATA – NOT A REAL COMMUNICATION" },
    realInterfaceForm: { title: "Test", body: "Test body", simulatedFooter: "SIMULATED DATA – NOT A REAL COMMUNICATION" },
  };
  const seedWith = (record: unknown) => ({
    marker: "SIMULATED DATA", packId: "srih-local-pack", packVersion: "2.4.0", seedName: "sys-004",
    targetSysId: "SYS-004", targetConId: "CON-05", records: [record],
  });

  it("accepts a well-formed item", () => {
    expect(problems(seedWith(item))).toEqual([]);
  });

  it("refuses an item with no parentRecordId", () => {
    const { parentRecordId: _left, ...withoutParent } = item;
    expect(problems(seedWith(withoutParent))).not.toEqual([]);
  });

  it("refuses an item with an undeclared property", () => {
    expect(problems(seedWith({ ...item, ownerEmail: "x" }))).not.toEqual([]);
  });
});
