// F-031 T001 (TS-01; FR-010, FR-016, FR-021, NFR-004, constitution P5): the data quality contract files are parsed and
// their references into F-006's, F-013's, F-014's and F-023's files followed before any code is written against them.
// The OpenAPI file is parsed here for the first time. Each failure names the reference, operation or schema at fault.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dereference, followRef, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";

const FOLDER = "specs/031-data-quality-stewardship-and/contracts";
const CONTRACT = `${FOLDER}/data-quality-bff.openapi.yaml`;
const ANSWER_KEY_SCHEMA = `${FOLDER}/data-quality-answer-key.schema.json`;

const OPERATION_IDS = [
  "getDataQualitySummary", "listDataQualityItems", "getRecordDataQuality", "recertifyRecord", "assignSteward",
  "listStewardCandidates", "getWeeklyDigest", "getDigestChoice", "changeDigestChoice",
];
const LIST_OPERATIONS = ["listDataQualityItems", "listStewardCandidates"];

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

/** Every object schema inside a value that does not refuse undeclared properties, named by where it is. */
function openObjectSchemas(schema: unknown, where: string): string[] {
  if (Array.isArray(schema)) return schema.flatMap((item, index) => openObjectSchemas(item, `${where}[${index}]`));
  if (schema === null || typeof schema !== "object") return [];
  const node = schema as Json;
  const findings: string[] = [];
  const isObject = ([] as unknown[]).concat(node.type ?? []).includes("object") || node.properties !== undefined;
  if (isObject && node.additionalProperties !== false) findings.push(`${where} does not set additionalProperties: false`);
  for (const [key, inner] of Object.entries(node)) {
    if (key === "properties" || key === "$defs") {
      for (const [name, property] of Object.entries(inner as Record<string, unknown>)) findings.push(...openObjectSchemas(property, `${where}.${name}`));
    } else if (["items", "oneOf", "anyOf", "allOf", "content", "schema", "application/json", "application/problem+json"].includes(key) || /^\d{3}$/.test(key)) {
      findings.push(...openObjectSchemas(inner, `${where}.${key}`));
    }
  }
  return findings;
}

function compiler(): Ajv2020 {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  return ajv;
}

const operations = (): Array<{ method: string; path: string; operation: Json }> => operationsOf(loadContractFile(CONTRACT));
const idOf = (operation: Json): string => String(operation.operationId);
const declaredStatuses = (operation: Json): string[] => Object.keys((operation.responses ?? {}) as Json);

describe("TS-01 the F-031 contract files", () => {
  it("nfr_004 the OpenAPI file is 3.1 and every reference, local or cross-file, lands on something", () => {
    const document = loadContractFile(CONTRACT);
    expect(document.openapi).toBe("3.1.0");
    const references = referencesIn(document);
    expect(references.length).toBeGreaterThan(0);
    const unresolved = references.flatMap((reference) => {
      try {
        followRef(CONTRACT, reference);
        return [];
      } catch (error) {
        return [`${reference}: ${(error as Error).message}`];
      }
    });
    expect(unresolved).toEqual([]);
  });

  it("fr_026 the answer key schema parses, compiles under JSON Schema 2020 and refuses undeclared properties", () => {
    const schema = JSON.parse(readFileSync(ANSWER_KEY_SCHEMA, "utf8")) as Json;
    expect(schema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
    expect(() => compiler().compile(schema)).not.toThrow();
    expect(openObjectSchemas(schema, ANSWER_KEY_SCHEMA)).toEqual([]);
  });

  it("fr_010 declares exactly the 9 operations of the contract", () => {
    expect(operations().map(({ operation }) => idOf(operation)).sort()).toEqual([...OPERATION_IDS].sort());
  });

  it("fr_010 every object schema in components, requests and responses refuses undeclared properties", () => {
    const schemas = (loadContractFile(CONTRACT).components as Record<string, Json>).schemas;
    const findings = Object.entries(schemas).flatMap(([name, schema]) => openObjectSchemas(dereference(CONTRACT, schema), `schema ${name}`));
    for (const { operation } of operations()) {
      findings.push(...openObjectSchemas(dereference(CONTRACT, operation.requestBody ?? null), `${idOf(operation)} request body`));
      findings.push(...openObjectSchemas(dereference(CONTRACT, operation.responses), `${idOf(operation)} responses`));
    }
    expect(findings).toEqual([]);
  });

  it("fr_010 every operation lists 400, 401, 403, 429 and 503", () => {
    const findings = operations().flatMap(({ operation }) =>
      ["400", "401", "403", "429", "503"].filter((status) => !declaredStatuses(operation).includes(status)).map((status) => `${idOf(operation)} declares no ${status}`));
    expect(findings).toEqual([]);
  });

  it("fr_010 every list door takes the F-013 PageSize parameter, with its maximum and default", () => {
    const pageSize = dereference(CONTRACT, (loadContractFile(CONTRACT).components as Record<string, Json>).parameters.PageSize) as Json;
    const schema = pageSize.schema as Json;
    expect(schema.maximum, "PageSize maximum").toBe(100);
    // The default is the list page size setting (F-013 FR-009), named in the parameter's description, not a schema value.
    expect(String(pageSize.description)).toMatch(/list page size setting/);
    const listDoors = operations().filter(({ operation }) => LIST_OPERATIONS.includes(idOf(operation)));
    expect(listDoors).toHaveLength(LIST_OPERATIONS.length);
    for (const { operation } of listDoors.filter(({ operation }) => idOf(operation) === "listDataQualityItems")) {
      const refs = referencesIn(operation.parameters);
      expect(refs, idOf(operation)).toContain("#/components/parameters/PageSize");
    }
  });

  it("fr_021 every schema of the contract compiles once references are followed", () => {
    const schemas = (loadContractFile(CONTRACT).components as Record<string, Json>).schemas;
    const failures = Object.keys(schemas).flatMap((name) => {
      try {
        compiler().compile(dereference(CONTRACT, schemas[name]) as Json);
        return [];
      } catch (error) {
        return [`${name}: ${(error as Error).message}`];
      }
    });
    expect(failures).toEqual([]);
  });
});
