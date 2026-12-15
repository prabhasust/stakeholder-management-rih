// F-025 T001 (TS-01; FR-023, NFR-003, SC-009, constitution P5): the three F-025 contract files are parsed and their
// references into F-006's, F-013's, F-014's and F-023's files followed before any code is written against them. G3
// approved the contract after reading only, so this is its first machine check. Each failure names the reference,
// operation or schema at fault. Two named fixes are proved here: a reason carries the payload its kind needs, and a
// reused Idempotency-Key with a different body has its own 409 reply.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dereference, followRef, loadContractFile, operationsOf, resolveIn, type Json } from "../helpers/openapi-refs";

const FOLDER = "specs/025-priority-relationship-status-and/contracts";
const CONTRACT = `${FOLDER}/relationship-bff.openapi.yaml`;
const SETTINGS_SCHEMA = `${FOLDER}/relationship-settings.schema.json`;
const ANSWER_KEY_SCHEMA = `${FOLDER}/relationship-answer-key.schema.json`;

const READ_OPERATIONS = [
  "getStakeholderAssessments", "listPriority", "getPriorityMap", "getHeatMap", "listHeatMapCell", "listNeedsAttention",
  "getRelationshipSettings",
];
const WRITE_OPERATIONS = [
  "recordAssessment", "refuseAssessmentChange", "refuseAssessmentDelete", "changePriorityWeights", "changeAttentionStatuses",
  "changeStaleDays",
];
// The priority score is never returned (Q3), so no schema may even name it.
const FORBIDDEN_PROPERTY_NAMES = ["priorityScore", "score", "rating"];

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
  // A branch of oneOf may only say which properties it requires or forbids; the parent already refuses the rest.
  const isRule = node.properties === undefined && (node.required !== undefined || node.not !== undefined);
  if (isObject && !isRule && node.additionalProperties !== false) findings.push(`${where} does not set additionalProperties: false`);
  for (const [key, inner] of Object.entries(node)) {
    if (key === "properties" || key === "$defs") {
      for (const [name, property] of Object.entries(inner as Record<string, unknown>)) findings.push(...openObjectSchemas(property, `${where}.${name}`));
    } else if (["items", "oneOf", "anyOf", "allOf", "content", "schema", "application/json", "application/problem+json"].includes(key) || /^\d{3}$/.test(key)) {
      findings.push(...openObjectSchemas(inner, `${where}.${key}`));
    }
  }
  return findings;
}

/** Every property name used anywhere in a value, with where it was found. */
function propertyNamesIn(value: unknown, where: string, found: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((item, index) => propertyNamesIn(item, `${where}[${index}]`, found));
  else if (value !== null && typeof value === "object") {
    for (const [key, inner] of Object.entries(value)) {
      if (key === "properties" && inner !== null && typeof inner === "object") {
        for (const name of Object.keys(inner)) found.push(`${where}.${name}`);
      }
      propertyNamesIn(inner, `${where}.${key}`, found);
    }
  }
  return found;
}

function compiler(): Ajv2020 {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  return ajv;
}

const operations = (): Array<{ method: string; path: string; operation: Json }> => operationsOf(loadContractFile(CONTRACT));
const schemasOf = (): Record<string, Json> => (loadContractFile(CONTRACT).components as Record<string, Json>).schemas as Record<string, Json>;
const operationNamed = (id: string): Json => {
  const found = operations().find(({ operation }) => operation.operationId === id);
  if (!found) throw new Error(`The contract has no operation ${id}.`);
  return found.operation;
};

describe("TS-01 the F-025 contract files", () => {
  it("fr_023 the OpenAPI file is 3.1 and every reference, local or cross-file, lands on something", () => {
    const document = loadContractFile(CONTRACT);
    expect(document.openapi).toBe("3.1.0");
    const unresolved = referencesIn(document).flatMap((reference) => {
      try {
        followRef(CONTRACT, reference);
        return [];
      } catch (error) {
        return [`${reference}: ${(error as Error).message}`];
      }
    });
    expect(unresolved).toEqual([]);
  });

  it("fr_023 the two JSON schemas parse, compile under JSON Schema 2020 and refuse undeclared properties", () => {
    for (const path of [SETTINGS_SCHEMA, ANSWER_KEY_SCHEMA]) {
      const schema = JSON.parse(readFileSync(path, "utf8")) as Json;
      expect(schema.$schema, path).toBe("https://json-schema.org/draft/2020-12/schema");
      expect(() => compiler().compile(schema), path).not.toThrow();
      expect(openObjectSchemas(schema, path)).toEqual([]);
    }
  });

  it("fr_023 declares exactly 13 operations, 7 read and 6 write", () => {
    const kinds = (kind: string): string[] => operations().filter(({ operation }) => operation["x-srih-door-kind"] === kind).map(({ operation }) => String(operation.operationId)).sort();
    expect(operations()).toHaveLength(13);
    expect(kinds("read")).toEqual([...READ_OPERATIONS].sort());
    expect(kinds("write")).toEqual([...WRITE_OPERATIONS].sort());
  });

  it("nfr_003 every object schema in components, requests and responses refuses undeclared properties", () => {
    const findings = Object.entries(schemasOf()).flatMap(([name, schema]) => openObjectSchemas(dereference(CONTRACT, schema), `schema ${name}`));
    for (const { operation } of operations()) {
      const id = String(operation.operationId);
      findings.push(...openObjectSchemas(dereference(CONTRACT, operation.requestBody ?? null), `${id} request body`));
      findings.push(...openObjectSchemas(dereference(CONTRACT, operation.responses), `${id} responses`));
    }
    expect(findings).toEqual([]);
  });

  it("sc_009 every operation lists 401, 403, 429 and 503, because each has an access decision", () => {
    const findings = operations().flatMap(({ operation }) => {
      const declared = Object.keys((operation.responses ?? {}) as Json);
      return ["401", "403", "429", "503"].filter((status) => !declared.includes(status)).map((status) => `${String(operation.operationId)} declares no ${status}`);
    });
    expect(findings).toEqual([]);
  });

  it("nfr_003 every schema of the contract compiles once references are followed", () => {
    const failures = Object.keys(schemasOf()).flatMap((name) => {
      try {
        compiler().compile(dereference(CONTRACT, schemasOf()[name]) as Json);
        return [];
      } catch (error) {
        return [`${name}: ${(error as Error).message}`];
      }
    });
    expect(failures).toEqual([]);
  });

  it("fr_023 recordAssessment takes Idempotency-Key and no read does", () => {
    for (const { operation } of operations()) {
      const names = ((operation.parameters ?? []) as unknown[]).map((raw) => String((resolveIn(CONTRACT, raw).node as Json).name));
      const id = String(operation.operationId);
      if (operation["x-srih-door-kind"] === "read") expect(names, id).not.toContain("Idempotency-Key");
      if (id === "recordAssessment") expect(names, id).toContain("Idempotency-Key");
    }
  });

  it("fr_009 no schema or parameter names priorityScore, score or rating (the score is never returned, Q3)", () => {
    const names = propertyNamesIn(loadContractFile(CONTRACT).components, "components")
      .concat(propertyNamesIn(loadContractFile(CONTRACT).paths, "paths"))
      .concat(propertyNamesIn(JSON.parse(readFileSync(SETTINGS_SCHEMA, "utf8")), "settings"));
    // `priorityScore` may be named in MaskedFields as a value of an enum (a field withheld), never as a property.
    const found = names.filter((name) => FORBIDDEN_PROPERTY_NAMES.includes(name.slice(name.lastIndexOf(".") + 1)));
    expect(found).toEqual([]);
  });
});

describe("TS-01 fix (a): an AttentionReason carries the payload its kind needs", () => {
  const validate = (): ((value: unknown) => boolean) => compiler().compile(dereference(CONTRACT, schemasOf().AttentionReason) as Json);

  it("fr_015 a status reason with a relationshipStatus and a no-contact reason with days pass", () => {
    const check = validate();
    expect(check({ kind: "status", relationshipStatus: "at-risk" })).toBe(true);
    expect(check({ kind: "no-contact", days: 61 })).toBe(true);
  });

  it("fr_015 a reason with no payload fails", () => {
    const check = validate();
    expect(check({ kind: "status" })).toBe(false);
    expect(check({ kind: "no-contact" })).toBe(false);
  });

  it("fr_015 a status reason with only days fails", () => {
    expect(validate()({ kind: "status", days: 61 })).toBe(false);
  });

  it("fr_015 a no-contact reason with no days (only a status) fails", () => {
    expect(validate()({ kind: "no-contact", relationshipStatus: "cooling" })).toBe(false);
  });

  it("fr_015 a status reason may not also carry days, and a no-contact reason may not also carry a status", () => {
    const check = validate();
    expect(check({ kind: "status", relationshipStatus: "at-risk", days: 61 })).toBe(false);
    expect(check({ kind: "no-contact", days: 61, relationshipStatus: "at-risk" })).toBe(false);
  });
});

describe("TS-01 fix (b): recordAssessment has a 409 for the same Idempotency-Key with a different body", () => {
  it("fr_006 recordAssessment lists 409 and it is a problem reply with the request id", () => {
    const responses = operationNamed("recordAssessment").responses as Json;
    expect(Object.keys(responses)).toContain("409");
    const reply = dereference(CONTRACT, responses["409"]) as Json;
    const content = reply.content as Record<string, Json>;
    expect(Object.keys(content)).toEqual(["application/problem+json"]);
    expect(Object.keys(reply.headers as Json)).toContain("X-Request-Id");
  });

  it("fr_006 no other operation lists 409", () => {
    const others = operations().filter(({ operation }) => operation.operationId !== "recordAssessment" && "409" in ((operation.responses ?? {}) as Json));
    expect(others.map(({ operation }) => operation.operationId)).toEqual([]);
  });
});
