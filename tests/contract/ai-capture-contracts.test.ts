// T001 (FR-027, NFR-INT-09, SIM-CON-08; DEC-F020-17; TS T-CTR-01): the four machine-readable F-020 contracts load and
// check before any code uses them. The two Markdown contracts (assistant-capture-proposal-port.md,
// ai-capture-screens-ui.md) are read by people and are not parsed here.
//   1. each file parses and compiles (strict Ajv for the JSON schemas, OpenAPI 3.1 for the BFF file);
//   2. every $ref lands on something, including across files;
//   3. every object says `additionalProperties: false`;
//   4. every scalar carries an allowed `x-data-class`;
//   5. both operations list 401, 403, 429 and 503, and requestCaptureProposal also 404;
//   6. both doors are written with the door convention keys F-013 checks (x-srih-door-kind), and the door
//      convention test itself (record-door-conventions.test.ts) reads this contract too.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { dereference, followRef, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";

const CONTRACTS = "specs/020-ai-capture-inbound/contracts";
const BFF_CONTRACT = `${CONTRACTS}/ai-capture-bff.openapi.yaml`;
const PORT_SCHEMA = `${CONTRACTS}/assistant-capture-proposal.schema.json`;
const SEED_SCHEMA = `${CONTRACTS}/ai-capture-seed.schema.json`;
const ANSWER_KEY_SCHEMA = `${CONTRACTS}/ai-capture-answer-key.schema.json`;
const JSON_SCHEMAS = [PORT_SCHEMA, SEED_SCHEMA, ANSWER_KEY_SCHEMA];

/** What may go to SYS-009 (the port schema): `opinion`, `security` and `prohibited` never do (FR-030, DC-08). */
const CLASSES_SENT_OUTSIDE = ["general", "general-personal", "sensitive", "restricted"];
/** The BFF contract and the answer key also describe sentiment, which stays `opinion` inside the hub. */
const CLASSES_INSIDE_THE_HUB = [...CLASSES_SENT_OUTSIDE, "opinion"];

function readJson(path: string): Json {
  return JSON.parse(readFileSync(path, "utf8")) as Json;
}

/** Strict mode stays on; x-data-class is taught to Ajv as an annotation keyword rather than switched off. */
function strictAjv(): Ajv2020 {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
  addFormats(ajv);
  ajv.addKeyword({ keyword: "x-data-class", schemaType: "string" });
  return ajv;
}

/** Every `$ref` string anywhere in a document. */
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
  const here = schema.properties !== undefined && schema.additionalProperties !== false ? [where] : [];
  // Conditions (if, then, else, not) restate fields already declared, so they are not walked.
  const walked = Object.entries(schema).filter(([key]) => !["if", "then", "else", "not"].includes(key));
  return [...here, ...walked.flatMap(([key, inner]) => objectsOpenToExtras(inner, `${where}.${key}`))];
}

/**
 * Lists every scalar property with no allowed x-data-class. A property that only groups other fields (an object with
 * properties, or an array of such objects) is classed when everything inside it is classed.
 */
function unclassedFields(file: string, document: Json, allowed: string[]): string[] {
  const problems: string[] = [];

  function resolved(schema: Json): Json {
    return typeof schema.$ref === "string" ? (followRef(file, schema.$ref).node as Json) : schema;
  }

  /** A reference into another file lands on a field that file's own check classes. */
  function leavesThisFile(schema: Json): boolean {
    return typeof schema.$ref === "string" && followRef(file, schema.$ref).file !== file;
  }

  function checkField(where: string, schema: Json, depth = 0): void {
    if (depth > 20 || leavesThisFile(schema)) return;
    const field = resolved(schema);
    const dataClass = schema["x-data-class"] ?? field["x-data-class"];
    if (dataClass !== undefined) {
      if (!allowed.includes(String(dataClass))) problems.push(`${where}: x-data-class ${String(dataClass)} is not allowed here`);
      return;
    }
    if (field.properties) return checkProperties(where, field, depth + 1);
    if (field.type === "object" && field.maxProperties === 0) return; // an empty body holds no field
    if (field.items) return checkField(`${where}[]`, field.items as Json, depth + 1);
    for (const key of ["oneOf", "anyOf"] as const) {
      if (Array.isArray(field[key])) return (field[key] as Json[]).forEach((member, index) => checkField(`${where}.${key}[${index}]`, member, depth + 1));
    }
    problems.push(`${where}: no x-data-class`);
  }

  function checkProperties(where: string, schema: Json, depth: number): void {
    for (const [name, property] of Object.entries((schema.properties ?? {}) as Record<string, Json>)) checkField(`${where}.${name}`, property, depth);
    for (const member of (schema.allOf ?? []) as Json[]) {
      if (!leavesThisFile(member)) checkProperties(where, resolved(member), depth);
    }
  }

  const definitions: Array<[string, Record<string, Json>]> = [
    ["", ((document.components as Json | undefined)?.schemas ?? {}) as Record<string, Json>],
    ["$defs.", (document.$defs ?? {}) as Record<string, Json>],
  ];
  for (const [prefix, schemas] of definitions) {
    for (const [name, schema] of Object.entries(schemas)) {
      if (schema.properties || schema.allOf) checkProperties(`${prefix}${name}`, schema, 0);
      else checkField(`${prefix}${name}`, schema);
    }
  }
  if (document.properties) checkProperties("(top level)", document, 0);

  const components = (document.components ?? {}) as Record<string, Record<string, Json>>;
  for (const [name, parameter] of Object.entries(components.parameters ?? {})) checkField(`parameter ${name}`, parameter.schema as Json);
  for (const [name, header] of Object.entries(components.headers ?? {})) checkField(`header ${name}`, header.schema as Json);
  for (const { method, path, operation } of operationsOf(document)) {
    for (const parameter of (operation.parameters ?? []) as Json[]) {
      if (!parameter.$ref) checkField(`${method} ${path} parameter ${String(parameter.name)}`, parameter.schema as Json);
    }
  }
  return problems;
}

describe("T001 the four machine-readable contracts parse", () => {
  it("the BFF contract is OpenAPI 3.1 and every $ref lands on something", () => {
    const document = loadContractFile(BFF_CONTRACT);
    expect(document.openapi).toMatch(/^3\.1\./);
    const references = refsIn(document);
    expect(references.length).toBeGreaterThan(0);
    for (const reference of references) expect(() => followRef(BFF_CONTRACT, reference)).not.toThrow();
  });

  for (const path of JSON_SCHEMAS) {
    it(`${path} compiles with strict mode on and x-data-class registered as an annotation`, () => {
      const ajv = strictAjv();
      // The seed and answer-key schemas refer to the port schema by file name, so it is added first.
      if (path !== PORT_SCHEMA) ajv.addSchema(readJson(PORT_SCHEMA), "assistant-capture-proposal.schema.json");
      expect(() => ajv.compile(readJson(path))).not.toThrow();
    });

    it(`${path}: every $ref inside the file lands on something`, () => {
      for (const reference of refsIn(readJson(path))) expect(() => followRef(path, reference)).not.toThrow();
    });
  }

  it("strict mode is really on: a schema with an unknown keyword is refused", () => {
    expect(() => strictAjv().compile({ type: "string", "x-not-registered": "yes" })).toThrow(/x-not-registered/);
  });
});

describe("T001 no object accepts a property the contract does not declare (NFR-INT-09)", () => {
  for (const path of [BFF_CONTRACT, ...JSON_SCHEMAS]) {
    it(`${path}: every object sets additionalProperties: false`, () => {
      expect(objectsOpenToExtras(loadContractFile(path))).toEqual([]);
    });
  }
});

describe("T001 every scalar has a data class from the allowed list (SIM-CON-08)", () => {
  it("the port schema uses only the four outside classes, except the inbound-only sentiment (DEC-F020-16)", () => {
    const problems = unclassedFields(PORT_SCHEMA, loadContractFile(PORT_SCHEMA), CLASSES_SENT_OUTSIDE);
    // The reply's `sentiment` is `opinion` on purpose and is never sent; DEC-F020-16 stays open for the catalogue owner.
    expect(problems).toEqual(["$defs.CaptureProposalReplyValue.sentiment: x-data-class opinion is not allowed here"]);
  });

  it("no field of the outgoing request is `opinion` (the connector would refuse the call, T023)", () => {
    const request = (loadContractFile(PORT_SCHEMA).$defs as Record<string, Json>).CaptureProposalRequestValue;
    expect(JSON.stringify(request)).not.toContain('"x-data-class":"opinion"');
  });

  for (const path of [BFF_CONTRACT, SEED_SCHEMA, ANSWER_KEY_SCHEMA]) {
    it(`${path} uses only the classes the hub holds`, () => {
      expect(unclassedFields(path, loadContractFile(path), CLASSES_INSIDE_THE_HUB)).toEqual([]);
    });
  }
});

describe("T001 both doors refuse in the ways the convention lists (FR-027)", () => {
  const doors = operationsOf(loadContractFile(BFF_CONTRACT));

  it("the contract holds exactly the two doors of the plan", () => {
    expect(doors.map(({ operation }) => operation.operationId).sort()).toEqual(["finishCaptureFollowUps", "requestCaptureProposal"]);
  });

  for (const { method, path, operation } of operationsOf(loadContractFile(BFF_CONTRACT))) {
    const wanted = operation.operationId === "requestCaptureProposal" ? ["401", "403", "404", "429", "503"] : ["401", "403", "429", "503"];
    it(`${method} ${path} (${String(operation.operationId)}) lists ${wanted.join(", ")} and names its door kind`, () => {
      const statuses = Object.keys((operation.responses ?? {}) as Json);
      for (const status of wanted) expect(statuses).toContain(status);
      expect(["read", "write"]).toContain(operation["x-srih-door-kind"]);
      // The error responses must resolve to a body, not a bare reference to nothing.
      for (const status of wanted) expect(() => dereference(BFF_CONTRACT, (operation.responses as Json)[status])).not.toThrow();
    });
  }
});
