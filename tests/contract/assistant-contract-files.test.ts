// T001 (G3 condition 1, GTE-ARCH-03, DEC-F019-11): the four F-019 contract files load and check before any code
// uses them. T-DCF-01 (b): every property carries x-data-class with an allowed value (API-09). T-CTR-02: a source in
// an answer names the identity fields of its kind and no other (FR-003). FR-012, FR-026, SIM-CON-03, SIM-MCK-01.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { followRef } from "../helpers/openapi-refs";

type Json = Record<string, unknown>;

const CONTRACTS = "specs/019-assistant-connector-and-ai/contracts";
const VENDOR_CONTRACT = `${CONTRACTS}/assistant-copilot-studio.openapi.yaml`;
const BFF_CONTRACT = `${CONTRACTS}/assistant-bff.openapi.yaml`;
const SEED_SCHEMA = `${CONTRACTS}/assistant-seed.schema.json`;
const ANSWER_KEY_SCHEMA = `${CONTRACTS}/assistant-answer-key.schema.json`;

/** The four classes SYS-009 may receive (catalogue); `opinion`, `security` and `prohibited` never appear here. */
const ALLOWED_DATA_CLASSES = ["general", "general-personal", "sensitive", "restricted"];

function readYaml(path: string): Json {
  return parse(readFileSync(path, "utf8")) as Json;
}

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

/**
 * Lists every place in a contract where a property, parameter or header has no allowed x-data-class.
 *
 * Reading rule (recorded in implementation-notes.md): a property is classed when it carries x-data-class itself, or,
 * when it only groups other fields (an object with properties, or an array of such objects), when every field inside
 * it is classed. Conditions (`if`, `then`, `else`, `not`) restate fields already declared, so they are not walked.
 */
function unclassedFields(file: string, document: Json): string[] {
  const problems: string[] = [];

  function resolved(schema: Json): Json {
    return typeof schema.$ref === "string" ? (followRef(file, schema.$ref).node as Json) : schema;
  }

  function checkField(where: string, schema: Json, depth = 0): void {
    if (depth > 20) return;
    const field = resolved(schema);
    const dataClass = schema["x-data-class"] ?? field["x-data-class"];
    if (dataClass !== undefined) {
      if (!ALLOWED_DATA_CLASSES.includes(String(dataClass))) problems.push(`${where}: x-data-class ${String(dataClass)} is not allowed`);
      return;
    }
    if (field.properties) return checkProperties(where, field, depth + 1);
    if (field.items) return checkField(`${where}[]`, field.items as Json, depth + 1);
    problems.push(`${where}: no x-data-class`);
  }

  function checkProperties(where: string, schema: Json, depth: number): void {
    for (const [name, property] of Object.entries((schema.properties ?? {}) as Record<string, Json>)) checkField(`${where}.${name}`, property, depth);
    for (const member of (schema.allOf ?? []) as Json[]) checkProperties(where, member, depth);
  }

  const components = (document.components ?? {}) as Record<string, Record<string, Json>>;
  for (const [name, schema] of Object.entries(components.schemas ?? {})) {
    if (schema.properties || schema.allOf) checkProperties(name, schema, 0);
    else checkField(name, schema);
  }
  for (const [name, schema] of Object.entries((document.$defs ?? {}) as Record<string, Json>)) {
    if (schema.properties || schema.allOf) checkProperties(`$defs.${name}`, schema, 0);
    else checkField(`$defs.${name}`, schema);
  }
  if (document.properties) checkProperties("(top level)", document, 0);

  for (const [name, parameter] of Object.entries(components.parameters ?? {})) checkField(`parameter ${name}`, parameter.schema as Json);
  for (const [name, header] of Object.entries(components.headers ?? {})) checkField(`header ${name}`, header.schema as Json);

  for (const [path, item] of Object.entries((document.paths ?? {}) as Record<string, Json>)) {
    for (const parameter of (item.parameters ?? []) as Json[]) {
      if (!parameter.$ref) checkField(`${path} parameter ${String(parameter.name)}`, parameter.schema as Json);
    }
    for (const [method, operation] of Object.entries(item)) {
      if (method === "parameters") continue;
      const body = (operation as Json).requestBody as Json | undefined;
      for (const media of Object.values(((body?.content ?? {}) as Record<string, Json>))) {
        const schema = media.schema as Json;
        if (schema.properties) checkProperties(`${method} ${path} body`, schema, 0);
      }
      for (const [status, response] of Object.entries(((operation as Json).responses ?? {}) as Record<string, Json>)) {
        for (const [headerName, header] of Object.entries((response.headers ?? {}) as Record<string, Json>)) {
          if (!header.$ref) checkField(`${method} ${path} ${status} header ${headerName}`, header.schema as Json);
        }
        for (const media of Object.values(((response.content ?? {}) as Record<string, Json>))) {
          const schema = media.schema as Json;
          if (schema.properties) checkProperties(`${method} ${path} ${status}`, schema, 0);
        }
      }
    }
  }
  return problems;
}

describe("T001 the two OpenAPI files parse and every $ref resolves", () => {
  for (const path of [VENDOR_CONTRACT, BFF_CONTRACT]) {
    it(`${path} is OpenAPI 3.1 and every reference lands on something`, () => {
      const contract = loadOpenApiContract(path);
      expect(contract.document.openapi).toMatch(/^3\.1\./);
      const references = refsIn(contract.document);
      expect(references.length).toBeGreaterThan(0);
      for (const reference of references) expect(() => followRef(path, reference)).not.toThrow();
    });
  }

  it("the vendor contract's Activity.type is an open string (no list of types; plan feedback 2 item 4)", () => {
    const activity = (readYaml(VENDOR_CONTRACT).components as Record<string, Record<string, Json>>).schemas.Activity;
    const type = (activity.properties as Record<string, Json>).type;
    expect(type.type).toBe("string");
    expect(type.enum).toBeUndefined();
    expect(type.const).toBeUndefined();
    expect(loadOpenApiContract(VENDOR_CONTRACT).validate("Activity", { type: "futureType" })).toEqual([]);
  });
});

describe("T001 the two JSON schemas compile with strict mode on", () => {
  for (const path of [SEED_SCHEMA, ANSWER_KEY_SCHEMA]) {
    it(`${path} compiles with x-data-class registered as an annotation keyword`, () => {
      expect(() => strictAjv().compile(readJson(path))).not.toThrow();
    });
  }

  it("without the keyword registered, strict mode refuses the schema (so strict mode is really on)", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
    addFormats(ajv);
    expect(() => ajv.compile(readJson(SEED_SCHEMA))).toThrow(/x-data-class/);
  });
});

describe("T-DCF-01 (b) every property of the four contract files carries an allowed x-data-class", () => {
  const files: Array<[string, Json]> = [
    [VENDOR_CONTRACT, readYaml(VENDOR_CONTRACT)],
    [BFF_CONTRACT, readYaml(BFF_CONTRACT)],
    [SEED_SCHEMA, readJson(SEED_SCHEMA)],
    [ANSWER_KEY_SCHEMA, readJson(ANSWER_KEY_SCHEMA)],
  ];

  for (const [path, document] of files) {
    it(`${path} has no unclassed field`, () => {
      expect(unclassedFields(path, document)).toEqual([]);
    });
  }

  it("a copy with one x-data-class removed fails the check, naming the field", () => {
    const broken = structuredClone(readYaml(BFF_CONTRACT));
    const schemas = (broken.components as Record<string, Record<string, Json>>).schemas;
    delete ((schemas.AnswerSource.properties as Record<string, Json>).title)["x-data-class"];
    expect(unclassedFields(BFF_CONTRACT, broken)).toEqual(["AnswerSource.title: no x-data-class"]);
  });

  it("a copy with a class SYS-009 may not receive fails the check", () => {
    const broken = structuredClone(readJson(SEED_SCHEMA));
    ((broken.$defs as Record<string, Json>).source.properties as Record<string, Json>).itemId["x-data-class"] = "opinion";
    expect(unclassedFields(SEED_SCHEMA, broken)).toEqual(["$defs.source.itemId: x-data-class opinion is not allowed"]);
  });
});

describe("T-CTR-02 AnswerSource names the identity fields of its kind and no other", () => {
  const contract = loadOpenApiContract(BFF_CONTRACT);
  const recordSource = { kind: "record", table: "interaction", recordId: "6f1c2b9e-4d2a-4c1e-9f7a-1b2c3d4e5f60", title: "Meeting", link: "/records/interaction/6f1c2b9e-4d2a-4c1e-9f7a-1b2c3d4e5f60" };
  const documentSource = { kind: "document", driveId: "drive-network", itemId: "sim-DOC-001", title: "Briefing", link: "/documents/drive-network/sim-DOC-001" };

  it("accepts a complete record source and a complete document source", () => {
    expect(contract.validate("AnswerSource", recordSource)).toEqual([]);
    expect(contract.validate("AnswerSource", documentSource)).toEqual([]);
  });

  it("refuses a record source without table or without recordId", () => {
    const { table: _table, ...noTable } = recordSource;
    const { recordId: _recordId, ...noRecordId } = recordSource;
    expect(contract.validate("AnswerSource", noTable)).not.toEqual([]);
    expect(contract.validate("AnswerSource", noRecordId)).not.toEqual([]);
  });

  it("refuses a document source without driveId or without itemId", () => {
    const { driveId: _driveId, ...noDrive } = documentSource;
    const { itemId: _itemId, ...noItem } = documentSource;
    expect(contract.validate("AnswerSource", noDrive)).not.toEqual([]);
    expect(contract.validate("AnswerSource", noItem)).not.toEqual([]);
  });

  it("refuses a source carrying the other kind's fields", () => {
    expect(contract.validate("AnswerSource", { ...recordSource, driveId: "drive-network" })).not.toEqual([]);
    expect(contract.validate("AnswerSource", { ...documentSource, recordId: recordSource.recordId })).not.toEqual([]);
  });

  it("refuses an undeclared property", () => {
    expect(contract.validate("AnswerSource", { ...recordSource, score: 1 })).not.toEqual([]);
  });
});
