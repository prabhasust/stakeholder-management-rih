// F-039 T002 (T-CTR-00; FR-016, SIM-CON-03, SIM-MCK-01): the three OpenAPI files and the seed schema are checked before any
// code reads them. Regression guard: the contracts already exist (they came with the plan), so this test passes from the
// start; its mutation is "remove one x-data-class", which the second test of each file proves is reported by name.
import "../support/offline-setup";
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { unresolvedReferences } from "../helpers/con-22-contract-fields";
import { valueAtPointer, type Json } from "../helpers/openapi-refs";

const CONTRACTS = "specs/039-dynamics-365-power-apps/contracts";
const OPENAPI_FILES = ["dynamics-365-webapi.openapi.yaml", "power-pages-submissions.openapi.yaml", "f039-bff.openapi.yaml"];

/**
 * Names every property, parameter and header with no x-data-class. These contracts put the tag on the field itself (a
 * parameter or header) or on its schema, or on the schema a `$ref` points to, so any of the three counts. The shared
 * CON-22 helper looks only at a parameter's schema, so F-039 keeps its own check.
 */
function untaggedFields(document: Json): string[] {
  const missing: string[] = [];
  const target = (node: Json): Json => (typeof node.$ref === "string" ? (valueAtPointer(document, node.$ref.slice(1)) as Json) : node);
  const isClassed = (field: Json): boolean => {
    const schema = (field.schema ?? Object.values((field.content ?? {}) as Record<string, Json>)[0]?.schema) as Json | undefined;
    return [field, target(field), schema, schema === undefined ? undefined : target(schema)].some((node) => node?.["x-data-class"] !== undefined);
  };
  const walk = (node: unknown, where: string): void => {
    if (node === null || typeof node !== "object") return;
    if (!Array.isArray(node)) {
      const json = node as Json;
      for (const [name, property] of Object.entries((json.properties ?? {}) as Record<string, unknown>)) {
        if (typeof property === "object" && property !== null && !isClassed(property as Json)) missing.push(`${where}/properties/${name}`);
      }
      if (typeof json.name === "string" && typeof json.in === "string" && !isClassed(json)) missing.push(`${where} (parameter ${json.name})`);
      for (const [name, header] of Object.entries((json.headers ?? {}) as Record<string, Json>)) {
        if (header.$ref === undefined && !isClassed(header)) missing.push(`${where}/headers/${name}`);
      }
    }
    for (const [key, child] of Object.entries(node as Json)) walk(child, `${where}/${key}`);
  };
  walk(document, "");
  return missing;
}

/** The path of the first schema property that carries a class, found in a fresh copy of the file. */
function firstClassedProperty(copy: { components: { schemas: Record<string, { properties?: Record<string, Json> }> } }): { schema: string; property: string } {
  for (const [schema, definition] of Object.entries(copy.components.schemas)) {
    for (const [property, value] of Object.entries(definition.properties ?? {})) {
      if (value["x-data-class"] !== undefined) return { schema, property };
    }
  }
  throw new Error("The file has no classed schema property to remove.");
}

describe("T-CTR-00 the F-039 OpenAPI files", () => {
  for (const file of OPENAPI_FILES) {
    const path = `${CONTRACTS}/${file}`;

    it(`${file} loads, resolves every reference and classes every property, parameter and header`, () => {
      const contract = loadOpenApiContract(path);
      expect(contract.paths.length).toBeGreaterThan(0);
      const document = contract.document as unknown as Json;
      expect(unresolvedReferences(document)).toEqual([]);
      expect(untaggedFields(document)).toEqual([]);
    });

    it(`${file}: a copy with one x-data-class removed is reported by name`, () => {
      const copy = parse(readFileSync(path, "utf8")) as { components: { schemas: Record<string, { properties?: Record<string, Json> }> } };
      const { schema, property } = firstClassedProperty(copy);
      delete copy.components.schemas[schema].properties![property]["x-data-class"];
      expect(untaggedFields(copy as unknown as Json)).toEqual([`/components/schemas/${schema}/properties/${property}`]);
    });
  }
});

describe("T-CTR-00 the F-039 seed schema", () => {
  it("f039-seed.schema.json compiles with Ajv 2020, x-data-class registered as an annotation keyword", () => {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    ajv.addKeyword("x-data-class");
    const schema = JSON.parse(readFileSync(`${CONTRACTS}/f039-seed.schema.json`, "utf8")) as object;
    expect(() => ajv.compile(schema)).not.toThrow();
  });

  it("the answer key entry definition the key tests use exists", () => {
    const schema = JSON.parse(readFileSync(`${CONTRACTS}/f039-seed.schema.json`, "utf8")) as { $defs?: Record<string, unknown> };
    expect(Object.keys(schema.$defs ?? {})).toContain("AnswerKeyEntry");
  });
});
