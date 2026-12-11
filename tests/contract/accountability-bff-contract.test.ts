// F-026 T001 (TS-01; FR-017, SIM-CON-08, NFR-INT-09, constitution P5): the two F-026 contract files are parsed and their
// references into F-006's, F-013's, F-014's, F-021's and F-023's files followed before any code is written against them.
// Each failure names the reference, operation or schema at fault. It also proves the reply validator that T063 and the
// door tests use refuses undeclared properties.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dereference, followRef, loadContractFile, operationsOf, resolveIn, type Json } from "../helpers/openapi-refs";
import { ACCOUNTABILITY_CONTRACT, validateAccountabilityReply } from "../helpers/accountability-reply-validator";

const ANSWER_KEY_SCHEMA = "specs/026-accountability-view/contracts/accountability-answer-key.schema.json";
const OPERATIONS = ["getAccountabilityBoard", "listAccountabilityItems", "listAccountabilityOwners"];
const PROBES = ["accountability-board", "accountability-list", "accountability-owners"];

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
  // A map (a row id to a value) states its value schema in additionalProperties; that is closed, because every value is checked.
  const isClosed = node.additionalProperties === false || (typeof node.additionalProperties === "object" && node.additionalProperties !== null);
  if (isObject && !isClosed) findings.push(`${where} does not set additionalProperties: false`);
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

const operations = (): Array<{ method: string; path: string; operation: Json }> => operationsOf(loadContractFile(ACCOUNTABILITY_CONTRACT));

describe("TS-01 the F-026 contract files", () => {
  it("fr_017 the OpenAPI file is 3.1 and every reference, local or cross-file, lands on something", () => {
    const document = loadContractFile(ACCOUNTABILITY_CONTRACT);
    expect(document.openapi).toBe("3.1.0");
    const references = referencesIn(document);
    expect(references.length).toBeGreaterThan(0);
    const unresolved = references.flatMap((reference) => {
      try {
        followRef(ACCOUNTABILITY_CONTRACT, reference);
        return [];
      } catch (error) {
        return [`${reference}: ${(error as Error).message}`];
      }
    });
    expect(unresolved).toEqual([]);
  });

  it("fr_017 the answer-key schema parses, compiles under JSON Schema 2020 and refuses undeclared properties", () => {
    const schema = JSON.parse(readFileSync(ANSWER_KEY_SCHEMA, "utf8")) as Json;
    expect(schema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
    expect(() => compiler().compile(schema)).not.toThrow();
    expect(openObjectSchemas(schema, ANSWER_KEY_SCHEMA)).toEqual([]);
  });

  it("fr_017 declares exactly 3 operations, all reads, each with an access probe id", () => {
    expect(operations().map(({ operation }) => String(operation.operationId)).sort()).toEqual(OPERATIONS);
    expect(operations().every(({ method, operation }) => method === "GET" && operation["x-srih-door-kind"] === "read")).toBe(true);
    expect(operations().map(({ operation }) => String(operation["x-srih-access-probe"])).sort()).toEqual(PROBES);
  });

  it("fr_017 every object schema in components, requests and responses refuses undeclared properties", () => {
    const schemas = (loadContractFile(ACCOUNTABILITY_CONTRACT).components as Record<string, Json>).schemas;
    const findings = Object.entries(schemas).flatMap(([name, schema]) => openObjectSchemas(dereference(ACCOUNTABILITY_CONTRACT, schema), `schema ${name}`));
    for (const { operation } of operations()) {
      findings.push(...openObjectSchemas(dereference(ACCOUNTABILITY_CONTRACT, operation.responses), `${String(operation.operationId)} responses`));
    }
    expect(findings).toEqual([]);
  });

  it("fr_011 every operation lists 401, 429 and 503, and 403 because each makes an access decision", () => {
    const findings = operations().flatMap(({ operation }) => {
      const declared = Object.keys((operation.responses ?? {}) as Json);
      return ["401", "403", "429", "503"].filter((status) => !declared.includes(status)).map((status) => `${String(operation.operationId)} declares no ${status}`);
    });
    expect(findings).toEqual([]);
  });

  it("fr_017 no parameter names the caller (T-12)", () => {
    const names = operations().flatMap(({ operation }) =>
      ((operation.parameters ?? []) as unknown[]).map((raw) => String((resolveIn(ACCOUNTABILITY_CONTRACT, raw).node as Json).name).toLowerCase()),
    );
    expect(names.length).toBeGreaterThan(0);
    // `owner` filters by a hub user the caller picked; it is not who is asking. Anything that says "who am I" is refused.
    const naming = names.filter((name) => ["user", "userid", "hubuser", "hubuserid", "caller", "me", "email", "upn", "role-of-caller"].includes(name));
    expect(naming).toEqual([]);
  });

  it("fr_017 every schema of the contract compiles once references are followed", () => {
    const schemas = (loadContractFile(ACCOUNTABILITY_CONTRACT).components as Record<string, Json>).schemas;
    const failures = Object.keys(schemas).flatMap((name) => {
      try {
        compiler().compile(dereference(ACCOUNTABILITY_CONTRACT, schemas[name]) as Json);
        return [];
      } catch (error) {
        return [`${name}: ${(error as Error).message}`];
      }
    });
    expect(failures).toEqual([]);
  });
});

describe("TS-01 the reply validator", () => {
  const person = { id: "11111111-1111-4111-8111-111111111111", displayName: "Synthetic Person" };

  it("fr_017 accepts a reply that matches the contract", () => {
    const body = { owners: [person], complete: true };
    expect(validateAccountabilityReply("owners", 200, body)).toEqual([]);
  });

  it("fr_017 refuses a reply with an undeclared property, at the top or inside a row", () => {
    expect(validateAccountabilityReply("owners", 200, { owners: [], complete: true, extra: 1 })).not.toEqual([]);
    expect(validateAccountabilityReply("owners", 200, { owners: [{ ...person, email: "x" }], complete: true })).not.toEqual([]);
  });

  it("fr_017 refuses a status the contract does not declare for the door", () => {
    expect(validateAccountabilityReply("list", 404, {})).not.toEqual([]);
  });
});
