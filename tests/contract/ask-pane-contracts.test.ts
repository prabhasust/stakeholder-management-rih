// T002 (DEC-F028-08, GTE-ARCH-03, T-CTRD-02): the two new contract files load and check before any code uses them.
// FR-002, FR-003, FR-018, FR-019, NFR-INT-06. The BFF file must parse with every $ref resolving; the configuration
// schema must compile with strict mode on; every property carries an allowed x-data-class; the suggested-questions
// operation declares its refusals and refuses undeclared properties.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { followRef, type Json } from "../helpers/openapi-refs";
import { unclassedFields } from "../helpers/data-class-guard";

const CONTRACTS = "specs/028-ask-in-plain-english/contracts";
const BFF_CONTRACT = `${CONTRACTS}/ask-pane-bff.openapi.yaml`;
const CONFIG_SCHEMA = `${CONTRACTS}/assistant-configuration.schema.json`;

const readYaml = (path: string): Json => parse(readFileSync(path, "utf8")) as Json;
const readJson = (path: string): Json => JSON.parse(readFileSync(path, "utf8")) as Json;

/** Strict mode stays on; x-data-class is taught to Ajv as an annotation keyword rather than switching strict off. */
function strictAjv(): Ajv2020 {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
  addFormats(ajv);
  ajv.addKeyword({ keyword: "x-data-class", schemaType: "string" });
  return ajv;
}

function refsIn(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(refsIn);
  if (value === null || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, inner]) => (key === "$ref" && typeof inner === "string" ? [inner] : refsIn(inner)));
}

const operation = (document: Json): Json => ((document.paths as Json)["/api/v1/assistant/suggested-questions"] as Json).get as Json;

describe("T-CTRD-02 the Ask pane's OpenAPI file", () => {
  it("is OpenAPI 3.1 and every $ref lands on something", () => {
    const document = readYaml(BFF_CONTRACT);
    expect(document.openapi).toMatch(/^3\.1\./);
    const references = refsIn(document);
    expect(references.length).toBeGreaterThan(0);
    for (const reference of references) expect(() => followRef(BFF_CONTRACT, reference)).not.toThrow();
  });

  it("declares 200, 400, 401, 403, 429 and 503 for the suggested-questions operation", () => {
    const responses = Object.keys(operation(readYaml(BFF_CONTRACT)).responses as Json);
    expect(responses.sort()).toEqual(["200", "400", "401", "403", "429", "503"]);
  });

  it("gives the 429 reply a Retry-After header", () => {
    const reference = ((operation(readYaml(BFF_CONTRACT)).responses as Json)["429"] as Json).$ref as string;
    const throttled = followRef(BFF_CONTRACT, reference).node as Json;
    expect(Object.keys(throttled.headers as Json)).toContain("Retry-After");
  });

  it("refuses undeclared properties in every object schema", () => {
    const schemas = (readYaml(BFF_CONTRACT).components as Json).schemas as Record<string, Json>;
    for (const [name, schema] of Object.entries(schemas)) {
      if (schema.type === "object") expect(schema.additionalProperties, `${name} must refuse undeclared properties`).toBe(false);
    }
  });

  it("carries an allowed x-data-class on every field", () => {
    expect(unclassedFields(BFF_CONTRACT, readYaml(BFF_CONTRACT))).toEqual([]);
  });

  it("fails, naming the field, when a property loses x-data-class", () => {
    const broken = structuredClone(readYaml(BFF_CONTRACT));
    const problem = ((broken.components as Json).schemas as Record<string, Json>).Problem;
    delete (problem.properties as Record<string, Json>).detail["x-data-class"];
    expect(unclassedFields(BFF_CONTRACT, broken)).toEqual(["Problem.detail: no x-data-class"]);
  });
});

describe("T-CTRD-02 the assistant configuration schema", () => {
  it("compiles with strict mode on and x-data-class registered", () => {
    expect(() => strictAjv().compile(readJson(CONFIG_SCHEMA))).not.toThrow();
  });

  it("is refused by strict mode when x-data-class is not registered (so strict mode is really on)", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
    addFormats(ajv);
    expect(() => ajv.compile(readJson(CONFIG_SCHEMA))).toThrow(/x-data-class/);
  });

  it("carries an allowed x-data-class on every property", () => {
    expect(unclassedFields(CONFIG_SCHEMA, readJson(CONFIG_SCHEMA))).toEqual([]);
  });

  it("fails, naming the property, when one loses x-data-class", () => {
    const broken = structuredClone(readJson(CONFIG_SCHEMA));
    const first = Object.keys(broken.properties as Json)[0];
    delete (broken.properties as Record<string, Json>)[first]["x-data-class"];
    expect(unclassedFields(CONFIG_SCHEMA, broken).some((line) => line.includes(first))).toBe(true);
  });
});
