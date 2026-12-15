// Reads the CON-22 contract for the checks that need every field of it (T-DCF-01): which properties, parameters and
// headers have no x-data-class, and which `$ref`s point nowhere. Also compiles the two messaging JSON schemas.
import { readFileSync } from "node:fs";
import Ajv2020, { type ValidateFunction } from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { valueAtPointer, type Json } from "./openapi-refs";

export const FEATURE_CONTRACTS = "specs/040-azure-integration-services-connector/contracts";
export const CON22_CONTRACT_PATH = `${FEATURE_CONTRACTS}/azure-integration-services.openapi.yaml`;

/** Every `$ref` in the document that points to nothing. */
export function unresolvedReferences(document: Json): string[] {
  const missing: string[] = [];
  walk(document, "", (node) => {
    if (typeof node.$ref === "string" && valueAtPointer(document, node.$ref.slice(1)) === undefined) missing.push(node.$ref);
  });
  return missing;
}

/** Names every property, parameter and header that carries no x-data-class, itself or through its `$ref`. */
export function fieldsWithoutDataClass(document: Json): string[] {
  const missing: string[] = [];
  const target = (node: Json): Json => (typeof node.$ref === "string" ? (valueAtPointer(document, node.$ref.slice(1)) as Json) : node);
  const isClassed = (schema: Json | undefined): boolean => schema !== undefined && (schema["x-data-class"] !== undefined || target(schema)["x-data-class"] !== undefined);
  // A parameter or header holds its schema directly, or under `content` when its value is JSON.
  const schemaOf = (field: Json): Json | undefined =>
    (field.schema ?? Object.values((field.content ?? {}) as Record<string, Json>)[0]?.schema) as Json | undefined;

  walk(document, "", (node, where) => {
    for (const [name, property] of Object.entries((node.properties ?? {}) as Record<string, unknown>)) {
      // `true` only marks a property as allowed; its class is on the schema it comes from.
      if (typeof property === "object" && !isClassed(property as Json)) missing.push(`${where}/properties/${name}`);
    }
    const isParameter = typeof node.name === "string" && typeof node.in === "string";
    if (isParameter && !isClassed(schemaOf(node))) missing.push(`${where} (parameter ${String(node.name)})`);
    for (const [name, header] of Object.entries((node.headers ?? {}) as Record<string, Json>)) {
      if (!header.$ref && !isClassed(schemaOf(header))) missing.push(`${where}/headers/${name}`);
    }
  });
  return missing;
}

function walk(node: unknown, where: string, visit: (node: Json, where: string) => void): void {
  if (node === null || typeof node !== "object") return;
  if (!Array.isArray(node)) visit(node as Json, where);
  for (const [key, child] of Object.entries(node as Json)) walk(child, `${where}/${key}`, visit);
}

/** Compiles one of the feature's JSON schemas. `checkStructure` is not used: it ignores `unevaluatedProperties`. */
export function compileMessagingSchema(fileName: "messaging-seed.schema.json" | "messaging-answer-key.schema.json"): ValidateFunction {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  ajv.addKeyword("x-data-class");
  return ajv.compile(JSON.parse(readFileSync(`${FEATURE_CONTRACTS}/${fileName}`, "utf8")) as object);
}
