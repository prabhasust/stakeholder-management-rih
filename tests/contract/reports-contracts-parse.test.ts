// F-027 T001 (T-CTR-01; P5, GTE-ARCH-03, DEC-F027-11): the four machine-readable contract files are parsed and checked
// before any code is written against them. G3 approved the contracts after reading only, so this is their first machine
// check. Each finding names the file and the place at fault.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { followRef, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";

const FOLDER = "specs/027-dashboards-and-role-based/contracts";
const BFF_CONTRACT = `${FOLDER}/reports-bff.openapi.yaml`;
const POWERBI_CONTRACT = `${FOLDER}/reports-powerbi.openapi.yaml`;
const SEED_SCHEMA = `${FOLDER}/reports-seed.schema.json`;
const ANSWER_KEY_SCHEMA = `${FOLDER}/reports-answer-key.schema.json`;

const CONDITION_KEYWORDS = ["if", "then", "else"];
const DATA_CLASSES = ["general", "general-personal", "sensitive", "restricted"];
const SCALAR_TYPES = ["string", "integer", "number", "boolean"];
// DEC-F027-11: the vendor's own objects may carry fields the hub does not read; mapping.ts drops them.
const VENDOR_OPEN_OBJECTS = [/^schema\.components\.Report$/, /^schema\.components\.RefreshHistory/, /ExecuteQueriesResponse.*\.rows\.items$/];

function isObject(value: unknown): value is Json {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function referencesIn(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((item) => referencesIn(item, found));
  else if (isObject(value)) {
    for (const [key, inner] of Object.entries(value)) {
      if (key === "$ref" && typeof inner === "string") found.push(inner);
      else referencesIn(inner, found);
    }
  }
  return found;
}

/** Every `$ref` of a file that lands on nothing, as "reference: reason". */
export function unresolvedReferences(file: string): string[] {
  return referencesIn(loadContractFile(file)).flatMap((reference) => {
    try {
      followRef(file, reference);
      return [];
    } catch (error) {
      return [`${reference}: ${(error as Error).message}`];
    }
  });
}

/** Walks a document and calls `visit` for every object that is a schema (it has a string `type` or `properties`). */
function eachSchema(node: unknown, where: string, visit: (schema: Json, where: string) => void): void {
  if (Array.isArray(node)) {
    node.forEach((item, index) => eachSchema(item, `${where}[${index}]`, visit));
  } else if (isObject(node)) {
    if (typeof node.type === "string" || isObject(node.properties)) visit(node, where);
    for (const [key, inner] of Object.entries(node)) {
      // if/then/else only test a record's shape; they define no property of their own.
      if (CONDITION_KEYWORDS.includes(key)) continue;
      eachSchema(inner, key === "properties" || key === "schemas" ? where : `${where}.${key}`, visit);
    }
  }
}

/** Object schemas that do not set additionalProperties: false, apart from the vendor's own objects. */
export function openObjectFindings(document: Json, file: string): string[] {
  const findings: string[] = [];
  eachSchema(document, "schema", (schema, where) => {
    const isObjectSchema = schema.type === "object" || isObject(schema.properties);
    if (!isObjectSchema || schema.additionalProperties === false) return;
    if (VENDOR_OPEN_OBJECTS.some((allowed) => allowed.test(where))) return;
    findings.push(`${file}: ${where} does not set additionalProperties: false`);
  });
  return findings;
}

/** Scalar properties that carry no x-data-class, or one outside the four classes. */
export function dataClassFindings(document: Json, file: string): string[] {
  const findings: string[] = [];
  eachSchema(document, "schema", (schema, where) => {
    if (!isObject(schema.properties)) return;
    for (const [name, property] of Object.entries(schema.properties)) {
      if (!isObject(property) || typeof property.$ref === "string") continue;
      const isScalar = SCALAR_TYPES.includes(String(property.type)) || property.const !== undefined || property.enum !== undefined;
      if (!isScalar) continue;
      const dataClass = property["x-data-class"];
      if (typeof dataClass !== "string" || !DATA_CLASSES.includes(dataClass)) findings.push(`${file}: ${where}.${name} has no valid x-data-class`);
    }
  });
  return findings;
}

/** Ajv in strict mode with x-data-class registered as an annotation keyword, so strict mode stays on. */
function strictCompiler(): Ajv2020 {
  const ajv = new Ajv2020({ strict: true, allowUnionTypes: true, allErrors: true });
  addFormats(ajv);
  ajv.addKeyword({ keyword: "x-data-class", schemaType: "string" });
  return ajv;
}

const jsonSchema = (path: string): Json => JSON.parse(readFileSync(path, "utf8")) as Json;

describe("T-CTR-01 the F-027 contract files", () => {
  it("fr_032 both OpenAPI files parse and every reference, local or cross-file, lands on something", () => {
    for (const file of [BFF_CONTRACT, POWERBI_CONTRACT]) {
      expect(loadContractFile(file).openapi, file).toBe("3.1.0");
      expect(unresolvedReferences(file), file).toEqual([]);
    }
  });

  it("fr_032 both JSON schemas compile in strict mode, with x-data-class registered as an annotation", () => {
    for (const path of [SEED_SCHEMA, ANSWER_KEY_SCHEMA]) {
      expect(() => strictCompiler().compile(jsonSchema(path)), path).not.toThrow();
    }
  });

  it("fr_042 every object refuses undeclared properties, except the two vendor objects DEC-F027-11 names", () => {
    const findings = [BFF_CONTRACT, POWERBI_CONTRACT].flatMap((file) => openObjectFindings(loadContractFile(file), file));
    for (const path of [SEED_SCHEMA, ANSWER_KEY_SCHEMA]) findings.push(...openObjectFindings(jsonSchema(path), path));
    expect(findings).toEqual([]);
  });

  it("fr_032 every scalar property carries an x-data-class of general, general-personal, sensitive or restricted", () => {
    const findings = [BFF_CONTRACT, POWERBI_CONTRACT].flatMap((file) => dataClassFindings(loadContractFile(file), file));
    for (const path of [SEED_SCHEMA, ANSWER_KEY_SCHEMA]) findings.push(...dataClassFindings(jsonSchema(path), path));
    expect(findings).toEqual([]);
  });

  it("fr_032 every hub operation lists 401, 429 and 503, and 403 because each has an access decision", () => {
    const operations = operationsOf(loadContractFile(BFF_CONTRACT));
    expect(operations).toHaveLength(10);
    const findings = operations.flatMap(({ operation }) => {
      const declared = Object.keys((operation.responses ?? {}) as Json);
      return ["401", "403", "429", "503"].filter((status) => !declared.includes(status)).map((status) => `${String(operation.operationId)} declares no ${status}`);
    });
    expect(findings).toEqual([]);
  });

  // The check itself must be able to fail: a copy of the seed schema with one x-data-class taken out is reported.
  it("fr_032 a deliberately broken copy (one x-data-class removed) is reported by the same check", () => {
    const broken = structuredClone(jsonSchema(SEED_SCHEMA)) as Json;
    const properties = broken.properties as Json;
    delete (properties.marker as Json)["x-data-class"];
    expect(dataClassFindings(broken, "broken-copy")).toEqual(["broken-copy: schema.marker has no valid x-data-class"]);
  });
});
