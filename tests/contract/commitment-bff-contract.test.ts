// F-021 T001 (TS-01; FR-035, NFR-INT-11, constitution P5): the three F-021 contract files are parsed and their references
// into F-006's, F-013's, F-014's, F-016's and F-023's files followed before any code is written against them. Each failure
// names the reference, operation or schema at fault.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dereference, followRef, loadContractFile, operationsOf, resolveIn, type Json } from "../helpers/openapi-refs";

const FOLDER = "specs/021-commitments-and-obligations/contracts";
const COMMITMENT_CONTRACT = `${FOLDER}/commitment-bff.openapi.yaml`;
const SCHEDULE_SCHEMA = `${FOLDER}/reminder-schedule.schema.json`;
const ANSWER_KEY_SCHEMA = `${FOLDER}/commitment-answer-key.schema.json`;

const READ_OPERATIONS = ["listCommitments", "getCommitmentBoard", "getMyCommitmentsSummary", "listRemovedCommitments", "getCommitment"];
const WRITE_OPERATIONS = [
  "createCommitment", "updateCommitment", "deleteCommitment", "changeCommitmentStatus", "changeCommitmentOwner",
  "changeConsultedAndInformed", "addCommitmentPersonLink", "endCommitmentPersonLink", "removeCommitment", "restoreCommitment",
];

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

const operations = (): Array<{ method: string; path: string; operation: Json }> => operationsOf(loadContractFile(COMMITMENT_CONTRACT));

describe("TS-01 the F-021 contract files", () => {
  it("fr_035 the OpenAPI file is 3.1 and every reference, local or cross-file, lands on something", () => {
    const document = loadContractFile(COMMITMENT_CONTRACT);
    expect(document.openapi).toBe("3.1.0");
    const references = referencesIn(document);
    expect(references.length).toBeGreaterThan(0);
    const unresolved = references.flatMap((reference) => {
      try {
        followRef(COMMITMENT_CONTRACT, reference);
        return [];
      } catch (error) {
        return [`${reference}: ${(error as Error).message}`];
      }
    });
    expect(unresolved).toEqual([]);
  });

  it("fr_035 the two JSON schemas parse, compile under JSON Schema 2020 and refuse undeclared properties", () => {
    for (const path of [SCHEDULE_SCHEMA, ANSWER_KEY_SCHEMA]) {
      const schema = JSON.parse(readFileSync(path, "utf8")) as Json;
      expect(schema.$schema, path).toBe("https://json-schema.org/draft/2020-12/schema");
      expect(() => compiler().compile(schema), path).not.toThrow();
      expect(openObjectSchemas(schema, path)).toEqual([]);
    }
  });

  it("fr_035 declares exactly 15 operations, 5 read and 10 write, with the contract's operation ids", () => {
    const kinds = (kind: string): string[] => operations().filter(({ operation }) => operation["x-srih-door-kind"] === kind).map(({ operation }) => String(operation.operationId)).sort();
    expect(operations()).toHaveLength(15);
    expect(kinds("read")).toEqual([...READ_OPERATIONS].sort());
    expect(kinds("write")).toEqual([...WRITE_OPERATIONS].sort());
  });

  it("fr_035 every object schema in components, requests and responses refuses undeclared properties", () => {
    const schemas = (loadContractFile(COMMITMENT_CONTRACT).components as Record<string, Json>).schemas;
    const findings = Object.entries(schemas).flatMap(([name, schema]) => openObjectSchemas(dereference(COMMITMENT_CONTRACT, schema), `schema ${name}`));
    for (const { operation } of operations()) {
      const id = String(operation.operationId);
      findings.push(...openObjectSchemas(dereference(COMMITMENT_CONTRACT, operation.requestBody ?? null), `${id} request body`));
      findings.push(...openObjectSchemas(dereference(COMMITMENT_CONTRACT, operation.responses), `${id} responses`));
    }
    expect(findings).toEqual([]);
  });

  it("fr_035 every operation lists 401, 429 and 503, and 403 because each has an access decision", () => {
    const findings = operations().flatMap(({ operation }) => {
      const declared = Object.keys((operation.responses ?? {}) as Json);
      return ["401", "403", "429", "503"].filter((status) => !declared.includes(status)).map((status) => `${String(operation.operationId)} declares no ${status}`);
    });
    expect(findings).toEqual([]);
  });

  it("fr_035 every schema of the contract compiles once references are followed", () => {
    const schemas = (loadContractFile(COMMITMENT_CONTRACT).components as Record<string, Json>).schemas;
    const failures = Object.keys(schemas).flatMap((name) => {
      try {
        compiler().compile(dereference(COMMITMENT_CONTRACT, schemas[name]) as Json);
        return [];
      } catch (error) {
        return [`${name}: ${(error as Error).message}`];
      }
    });
    expect(failures).toEqual([]);
  });

  it("fr_035 a write takes Idempotency-Key and a read does not", () => {
    for (const { operation } of operations()) {
      const names = ((operation.parameters ?? []) as unknown[]).map((raw) => String((resolveIn(COMMITMENT_CONTRACT, raw).node as Json).name));
      expect(names.includes("Idempotency-Key"), String(operation.operationId)).toBe(operation["x-srih-door-kind"] === "write");
    }
  });
});
