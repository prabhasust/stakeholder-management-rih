// T001 (TS-22 contract part, TS-38 contract part; FR-030, FR-031, FR-034): F-013's contracts are checked before any
// code is written against them (constitution P5). The records contract parses with its references to F-006's file
// followed, its schemas compile, the framework answer-key schema compiles under JSON Schema 2020, and F-006's shared
// problem type list holds the two types CR-F013-02 part B adds.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { compileJsonSchema } from "../helpers/contract-validator";
import { dereference, followRef, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";

const RECORDS_CONTRACT = "specs/013-record-screens-framework/contracts/records-bff.openapi.yaml";
const ACCESS_CONTRACT = "specs/006-access-model/contracts/access-bff.openapi.yaml";

/** Every `$ref` string anywhere in a value. */
function referencesIn(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((item) => referencesIn(item, found));
  else if (value !== null && typeof value === "object") {
    for (const [key, inner] of Object.entries(value)) {
      if (key === "$ref" && typeof inner === "string") found.push(inner);
      else referencesIn(inner, found);
    }
  }
  return found;
}

function problemTypesOfF006(): string[] {
  const problem = followRef(ACCESS_CONTRACT, "#/components/schemas/Problem").node as Json;
  return ((problem.properties as Json).type as { enum: string[] }).enum;
}

describe("TS-22 the records contract parses with F-006's references followed", () => {
  it("fr_030 is OpenAPI 3.1 and offers exactly the three read doors", () => {
    const document = loadContractFile(RECORDS_CONTRACT);
    expect(document.openapi).toBe("3.1.0");
    const operationIds = operationsOf(document).map(({ operation }) => operation.operationId).sort();
    expect(operationIds).toEqual(["getRecord", "listRecords", "searchRecords"]);
  });

  it("fr_031 every reference, to this file or to F-006's, lands on something", () => {
    const document = loadContractFile(RECORDS_CONTRACT);
    const broken = referencesIn(document).filter((reference) => {
      try {
        followRef(RECORDS_CONTRACT, reference);
        return false;
      } catch {
        return true;
      }
    });
    expect(broken).toEqual([]);
  });

  it("fr_031 the shared definitions are F-006's, referenced and not copied", () => {
    const document = loadContractFile(RECORDS_CONTRACT);
    const components = document.components as Record<string, Json>;
    for (const name of ["Problem", "Action", "Sensitivity"]) {
      expect(followRef(RECORDS_CONTRACT, `#/components/schemas/${name}`).file).toMatch(/006-access-model\/contracts\/access-bff\.openapi\.yaml$/);
      expect(Object.keys(components.schemas[name] as Json)).toEqual(["$ref"]);
    }
    expect(followRef(RECORDS_CONTRACT, "#/components/securitySchemes/HubUserToken").file).toMatch(/access-bff\.openapi\.yaml$/);
  });

  it("fr_030 every schema of the records contract compiles with ajv 2020 once references are followed", () => {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const schemas = (loadContractFile(RECORDS_CONTRACT).components as Record<string, Json>).schemas;
    for (const name of Object.keys(schemas)) {
      const schema = dereference(RECORDS_CONTRACT, schemas[name]) as Json;
      expect(() => ajv.compile(schema), name).not.toThrow();
    }
  });

  it("fr_030 a RecordView with an undeclared property is refused", () => {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const recordView = dereference(RECORDS_CONTRACT, followRef(RECORDS_CONTRACT, "#/components/schemas/RecordView").node) as Json;
    const validate = ajv.compile(recordView);
    const view = {
      id: "00000000-0000-4000-8000-000000000001", table: "organisation", version: "1", displayName: "Example",
      state: "active", sensitivity: "general", fields: { name: "Example" }, maskedFields: [], allowedActions: ["view"],
      // CR-F050-02: every record view carries trust.
      trust: { whoCanSee: "Only people with access to these records can see this.", source: "hub", sourceLink: null, checked: "entered", unverified: false, aiSuggestedFields: [] },
    };
    expect(validate(view)).toBe(true);
    expect(validate({ ...view, scope: "network" })).toBe(false);
  });
});

describe("TS-22 the framework answer-key schema compiles", () => {
  it("fr_040 compiles under JSON Schema 2020 in strict mode", () => {
    expect(() => compileJsonSchema("framework-answer-key.schema.json", "specs/013-record-screens-framework/contracts")).not.toThrow();
  });
});

describe("TS-38 F-006's problem type list holds the types CR-F013-02 part B adds", () => {
  it("fr_031 identity_unavailable is on the shared list", () => {
    expect(problemTypesOfF006()).toContain("urn:srih:problem:identity_unavailable");
  });

  it("fr_034 outcome_unknown is on the shared list", () => {
    expect(problemTypesOfF006()).toContain("urn:srih:problem:outcome_unknown");
  });
});
