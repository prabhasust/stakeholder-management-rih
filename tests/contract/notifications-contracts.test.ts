// T001 (FR-023; TS T-CTR-00): the F-032 contract files load and check before any code uses them.
//   1. both OpenAPI files load with F-002's loadOpenApiContract;
//   2. the three JSON schemas compile with strict mode on (x-data-class taught as an annotation);
//   3. every $ref lands on something;
//   4. every object schema says `additionalProperties: false`;
//   5. every BFF operation lists 401, 429 and 503.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { followRef, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";

const CONTRACTS = "specs/032-notifications/contracts";
const BFF_CONTRACT = `${CONTRACTS}/notifications-bff.openapi.yaml`;
const GRAPH_CONTRACT = `${CONTRACTS}/teams-activity-graph.openapi.yaml`;
const F003_BASE = "specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json";
const JSON_SCHEMAS = [
  `${CONTRACTS}/teams-seed.schema.json`,
  `${CONTRACTS}/teams-answer-key.schema.json`,
  `${CONTRACTS}/notification-settings.schema.json`,
];

function refsIn(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(refsIn);
  if (value === null || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, inner]) => (key === "$ref" && typeof inner === "string" ? [inner] : refsIn(inner)));
}

/** Every object schema (anything with `properties`) that does not say `additionalProperties: false`. */
function objectsOpenToExtras(node: unknown, where = "$"): string[] {
  if (Array.isArray(node)) return node.flatMap((item, index) => objectsOpenToExtras(item, `${where}[${index}]`));
  if (node === null || typeof node !== "object") return [];
  const schema = node as Json;
  // A profile that adds to F-003's mock-seed schema with allOf cannot close itself: the closed base would refuse
  // the profile's own fields. Its own $defs are still walked, so every record shape stays closed.
  const isProfile = Array.isArray(schema.allOf) && schema.allOf.length > 0;
  const here = schema.properties !== undefined && schema.additionalProperties !== false && !isProfile ? [where] : [];
  // Conditions restate fields already declared, so they are not walked.
  const walked = Object.entries(schema).filter(([key]) => !["if", "then", "else", "not"].includes(key));
  return [...here, ...walked.flatMap(([key, inner]) => objectsOpenToExtras(inner, `${where}.${key}`))];
}

function strictAjv(): Ajv2020 {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
  addFormats(ajv);
  ajv.addKeyword({ keyword: "x-data-class", schemaType: "string" });
  return ajv;
}

describe("T-CTR-00 the F-032 contracts load", () => {
  for (const path of [BFF_CONTRACT, GRAPH_CONTRACT]) {
    it(`${path} loads with loadOpenApiContract and every $ref lands on something`, () => {
      expect(() => loadOpenApiContract(path)).not.toThrow();
      const references = refsIn(loadContractFile(path));
      expect(references.length).toBeGreaterThan(0);
      for (const reference of references) expect(() => followRef(path, reference)).not.toThrow();
    });

    it(`${path}: every object schema refuses undeclared properties`, () => {
      expect(objectsOpenToExtras(loadContractFile(path).components)).toEqual([]);
    });
  }

  for (const path of JSON_SCHEMAS) {
    it(`${path} compiles with strict mode on and its $refs land`, () => {
      const schema = JSON.parse(readFileSync(path, "utf8")) as Json;
      // The seed profile names F-003's schema by a file path; Ajv finds it by its $id, so the in-memory copy says that.
      const ajv = strictAjv();
      const { $id: _id, ...base } = JSON.parse(readFileSync(F003_BASE, "utf8")) as Json;
      ajv.addSchema(base, "srih:contracts/mock-seed.schema.json");
      const forAjv = JSON.parse(JSON.stringify(schema).replaceAll("../../003-synthetic-data-pack-and/contracts/mock-seed.schema.json", "mock-seed.schema.json")) as Json;
      expect(() => ajv.compile(forAjv)).not.toThrow();
      for (const reference of refsIn(schema)) expect(() => followRef(path, reference)).not.toThrow();
    });

    it(`${path}: every object schema refuses undeclared properties`, () => {
      expect(objectsOpenToExtras(JSON.parse(readFileSync(path, "utf8")))).toEqual([]);
    });
  }

  it("every BFF operation lists 401, 429 and 503, and there is at least one operation", () => {
    const operations = operationsOf(loadContractFile(BFF_CONTRACT));
    expect(operations.length).toBeGreaterThan(0);
    for (const { method, path, operation } of operations) {
      const codes = Object.keys((operation.responses ?? {}) as Json);
      for (const code of ["401", "429", "503"]) expect(codes, `${method} ${path} lists ${code}`).toContain(code);
    }
  });
});
