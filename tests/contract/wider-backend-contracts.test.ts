// T-CTR-00 (regression guard): the six F-042 contract files are read before any code uses them.
// Covers FR-015, FR-023, SIM-CON-03, SIM-MCK-01.
// Mutation for the red run (run once, then reverted): break one `$ref` in a temporary copy of a contract.
import "../support/offline-setup";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { followRef, loadContractFile, type Json } from "../helpers/openapi-refs";

const FOLDER = "specs/042-data-warehouse-database-and/contracts";
const OPENAPI_FILES = ["data-warehouse", "reference-database", "reporting-tool", "reference-data-bff"].map((name) => `${FOLDER}/${name}.openapi.yaml`);
const SCHEMA_FILES = [`${FOLDER}/report-audiences.schema.json`, `${FOLDER}/wider-backend-seeds.schema.json`];

/** Every `$ref` in a document that points to nothing, as "file: reference". */
function brokenReferences(file: string): string[] {
  const broken: string[] = [];
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (node === null || typeof node !== "object") return;
    for (const [key, value] of Object.entries(node)) {
      if (key === "$ref" && typeof value === "string") {
        try {
          followRef(file, value);
        } catch {
          broken.push(`${file}: ${value}`);
        }
      } else walk(value);
    }
  };
  walk(loadContractFile(file));
  return broken;
}

function ajvFor2020(): Ajv2020 {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  return ajv;
}

describe("T-CTR-00 the four OpenAPI files", () => {
  it.each(OPENAPI_FILES)("%s loads through loadOpenApiContract with every $ref resolving", (file) => {
    const contract = loadOpenApiContract(file);
    expect(contract.paths.length).toBeGreaterThan(0);
    expect(contract.schemaNames.length).toBeGreaterThan(0);
    expect(brokenReferences(file)).toEqual([]);
  });

  it("a $ref that points to nothing is reported by name (the mutation, on a temporary copy)", () => {
    const copy = join(mkdtempSync(join(tmpdir(), "f042-contract-")), "broken.openapi.yaml");
    writeFileSync(copy, readFileSync(OPENAPI_FILES[0], "utf8").replace("#/components/schemas/LoadStatus", "#/components/schemas/NoSuchSchema"));
    expect(brokenReferences(copy).some((entry) => entry.includes("NoSuchSchema"))).toBe(true);
  });

  it("one valid row of each table validates and an undeclared property is refused", () => {
    const warehouse = loadOpenApiContract(OPENAPI_FILES[0]);
    const row = {
      sourceRecordId: "11111111-1111-4111-8111-111111111111",
      sourceTable: "commitment",
      scope: "network",
      sensitivity: "general",
      loadTime: "2026-12-01T00:00:00Z",
      fields: { title: "Synthetic commitment" },
    };
    expect(warehouse.validate("CommitmentRow", row)).toEqual([]);
    expect(warehouse.validate("CommitmentRow", { ...row, extra: 1 })).not.toEqual([]);

    const reference = loadOpenApiContract(OPENAPI_FILES[1]);
    const referenceRow = { rowId: "PRJ-001", table: "projects", name: "Synthetic project", storyline: "C", scope: "network", sensitivity: "general", retired: false, locality: "Synthetic locality" };
    expect(reference.validate("ReferenceRow", referenceRow)).toEqual([]);
    expect(reference.validate("ReferenceRow", { ...referenceRow, extra: 1 })).not.toEqual([]);

    const reporting = loadOpenApiContract(OPENAPI_FILES[2]);
    const reportRow = { rowId: "11111111-1111-4111-8111-111111111111", sourceTable: "risk", scope: "network", sensitivity: "general", fields: { title: "Synthetic risk", rating: null } };
    expect(reporting.validate("RiskReportRow", reportRow)).toEqual([]);
    expect(reporting.validate("RiskReportRow", { ...reportRow, extra: 1 })).not.toEqual([]);
  });
});

describe("T-CTR-00 the two JSON schemas", () => {
  it.each(SCHEMA_FILES)("%s compiles with Ajv 2020", (file) => {
    const schema = JSON.parse(readFileSync(file, "utf8")) as Json;
    expect(() => ajvFor2020().compile(schema)).not.toThrow();
  });

  it("report-audiences: the example validates and an undeclared property is refused", () => {
    const schema = JSON.parse(readFileSync(SCHEMA_FILES[0], "utf8")) as { examples: unknown[] };
    const validate = ajvFor2020().compile(schema);
    const example = schema.examples[0] as { reports: Array<Record<string, unknown>> };
    expect(validate(example)).toBe(true);
    expect(validate({ ...example, extra: true })).toBe(false);
  });
});
