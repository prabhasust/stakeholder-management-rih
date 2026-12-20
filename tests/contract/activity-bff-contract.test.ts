// F-035 T001 (TS-01; FR-026, NFR-003, SC-010, constitution P5): the activity contract files are parsed and their
// references into F-006's, F-013's, F-014's and F-050's files followed before any code is written against them. The
// OpenAPI file is parsed here for the first time. Each failure names the reference, operation or schema at fault.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dereference, followRef, loadContractFile, operationsOf, resolveIn, type Json } from "../helpers/openapi-refs";

const FOLDER = "specs/035-activity-feed-and-light/contracts";
const ACTIVITY_CONTRACT = `${FOLDER}/activity-bff.openapi.yaml`;
const ANSWER_KEY_SCHEMA = `${FOLDER}/activity-answer-key.schema.json`;
const CANONICAL_SCHEMAS = "packages/canonical-model/schemas";

const READ_OPERATIONS = ["listFeed", "listFollowing", "listColleagues", "listRecordActivity", "getRecordSocial"];
const WRITE_OPERATIONS = ["followRecord", "stopFollowing", "sendMention", "markNoted", "removeNotedMark"];

// FR-010 and FR-022: the hub keeps no free text in an activity or a mention, so no schema may carry a property with
// one of these names.
const FREE_TEXT_NAMES = ["summary", "notes", "text", "message", "comment"];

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

/** Every property name used anywhere under `properties` in a value that has had its references followed. */
function propertyNamesIn(value: unknown, names: Set<string> = new Set(), seen: Set<unknown> = new Set()): Set<string> {
  if (value === null || typeof value !== "object" || seen.has(value)) return names;
  seen.add(value);
  if (Array.isArray(value)) value.forEach((item) => propertyNamesIn(item, names, seen));
  else {
    for (const [key, inner] of Object.entries(value)) {
      if (key === "properties" && inner !== null && typeof inner === "object") Object.keys(inner).forEach((name) => names.add(name));
      propertyNamesIn(inner, names, seen);
    }
  }
  return names;
}

/** The property names that the canonical schemas class as `opinion` (FR-010). */
function opinionFieldNames(): string[] {
  const names = new Set<string>();
  for (const file of readdirSync(CANONICAL_SCHEMAS).filter((name) => name.endsWith(".schema.json"))) {
    const schema = JSON.parse(readFileSync(`${CANONICAL_SCHEMAS}/${file}`, "utf8")) as { properties?: Record<string, Json> };
    for (const [name, property] of Object.entries(schema.properties ?? {})) if (property["x-data-class"] === "opinion") names.add(name);
  }
  return [...names];
}

function compiler(): Ajv2020 {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  return ajv;
}

const operations = (): Array<{ method: string; path: string; operation: Json }> => operationsOf(loadContractFile(ACTIVITY_CONTRACT));
const idOf = (operation: Json): string => String(operation.operationId);
const kindOf = (operation: Json): unknown => operation["x-srih-door-kind"];
const declaredStatuses = (operation: Json): string[] => Object.keys((operation.responses ?? {}) as Json);

describe("TS-01 the F-035 contract files", () => {
  it("fr_026 the OpenAPI file is 3.1 and every reference, local or cross-file, lands on something", () => {
    const document = loadContractFile(ACTIVITY_CONTRACT);
    expect(document.openapi).toBe("3.1.0");
    const references = referencesIn(document);
    expect(references.length).toBeGreaterThan(0);
    const unresolved = references.flatMap((reference) => {
      try {
        followRef(ACTIVITY_CONTRACT, reference);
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

  it("fr_026 declares exactly 10 operations, 5 read and 5 write, with the contract's operation ids", () => {
    const idsOfKind = (kind: string): string[] => operations().filter(({ operation }) => kindOf(operation) === kind).map(({ operation }) => idOf(operation)).sort();
    expect(operations()).toHaveLength(10);
    expect(idsOfKind("read")).toEqual([...READ_OPERATIONS].sort());
    expect(idsOfKind("write")).toEqual([...WRITE_OPERATIONS].sort());
  });

  it("fr_026 every object schema in components, requests and responses refuses undeclared properties", () => {
    const schemas = (loadContractFile(ACTIVITY_CONTRACT).components as Record<string, Json>).schemas;
    const findings = Object.entries(schemas).flatMap(([name, schema]) => openObjectSchemas(dereference(ACTIVITY_CONTRACT, schema), `schema ${name}`));
    for (const { operation } of operations()) {
      findings.push(...openObjectSchemas(dereference(ACTIVITY_CONTRACT, operation.requestBody ?? null), `${idOf(operation)} request body`));
      findings.push(...openObjectSchemas(dereference(ACTIVITY_CONTRACT, operation.responses), `${idOf(operation)} responses`));
    }
    expect(findings).toEqual([]);
  });

  it("fr_026 every operation lists 401, 403, 429 and 503; every write lists 409; sendMention lists 413", () => {
    const findings = operations().flatMap(({ operation }) => {
      const declared = declaredStatuses(operation);
      const needed = ["401", "403", "429", "503", ...(kindOf(operation) === "write" ? ["409"] : []), ...(idOf(operation) === "sendMention" ? ["413"] : [])];
      return needed.filter((status) => !declared.includes(status)).map((status) => `${idOf(operation)} declares no ${status}`);
    });
    expect(findings).toEqual([]);
  });

  it("fr_026 a write takes Idempotency-Key and a read does not", () => {
    for (const { operation } of operations()) {
      const names = ((operation.parameters ?? []) as unknown[]).map((raw) => String((resolveIn(ACTIVITY_CONTRACT, raw).node as Json).name));
      expect(names.includes("Idempotency-Key"), idOf(operation)).toBe(kindOf(operation) === "write");
    }
  });

  it("fr_010 no schema has a property named after an opinion field, or named summary, notes, text, message or comment", () => {
    const opinionNames = opinionFieldNames();
    // The check must have something to look for: the canonical schemas hold opinion fields (FR-010).
    expect(opinionNames.length).toBeGreaterThan(0);
    const used = propertyNamesIn(dereference(ACTIVITY_CONTRACT, loadContractFile(ACTIVITY_CONTRACT).components));
    for (const { operation } of operations()) {
      propertyNamesIn(dereference(ACTIVITY_CONTRACT, operation.requestBody ?? null), used);
      propertyNamesIn(dereference(ACTIVITY_CONTRACT, operation.responses), used);
    }
    const forbidden = new Set([...opinionNames, ...FREE_TEXT_NAMES]);
    expect([...used].filter((name) => forbidden.has(name)).sort()).toEqual([]);
  });

  it("fr_026 every schema of the contract compiles once references are followed", () => {
    const schemas = (loadContractFile(ACTIVITY_CONTRACT).components as Record<string, Json>).schemas;
    const failures = Object.keys(schemas).flatMap((name) => {
      try {
        compiler().compile(dereference(ACTIVITY_CONTRACT, schemas[name]) as Json);
        return [];
      } catch (error) {
        return [`${name}: ${(error as Error).message}`];
      }
    });
    expect(failures).toEqual([]);
  });
});
