// Contract-shape validator for tests (F-012 T004).
// Checks a reply against a schema from a contract file and refuses any property the schema does not
// declare, the same rule as F-002 validateMockControlResponse. Covers only the JSON Schema keywords
// the F-012 contracts use (including anyOf). Test code: no product package imports it.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

// js-yaml arrives with eslint and is not declared in package.json (no dependency is added for F-012).
const yaml = createRequire(__filename)("js-yaml") as { load(text: string): unknown };

export type Schema = Record<string, unknown>;
export type ContractDocument = Record<string, unknown>;

/** Reads one contract file: OpenAPI as YAML, JSON Schema as JSON. */
export function loadContractFile(path: string): ContractDocument {
  const text = readFileSync(path, "utf8");
  const parsed = path.endsWith(".json") ? JSON.parse(text) : yaml.load(text);
  if (typeof parsed !== "object" || parsed === null) throw new Error(`${path} is not an object`);
  return parsed as ContractDocument;
}

/** Returns a named schema from an OpenAPI `components.schemas` or a JSON Schema `$defs`. */
export function schemaFromContract(document: ContractDocument, name: string): Schema {
  const components = document.components as { schemas?: Record<string, Schema> } | undefined;
  const defs = document.$defs as Record<string, Schema> | undefined;
  const schema = components?.schemas?.[name] ?? defs?.[name];
  if (!schema) throw new Error(`Schema ${name} is not in the contract`);
  return schema;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Returns the list of problems; an empty list means the value conforms. */
export function validateAgainstSchema(schema: Schema, value: unknown, document: ContractDocument, path = "$"): string[] {
  const resolved = resolveReference(schema, document);
  const errors: string[] = [];

  // anyOf is used by the flows seed, whose records are flow runs or one of the two fault fixtures.
  if (Array.isArray(resolved.anyOf)) {
    const alternatives = (resolved.anyOf as Schema[]).map((option) => validateAgainstSchema(option, value, document, path));
    if (!alternatives.some((found) => found.length === 0)) errors.push(`${path} matches none of the allowed shapes: ${alternatives.map((found) => found[0]).join("; ")}`);
  }
  if ("const" in resolved && value !== resolved.const) errors.push(`${path} is not the constant value`);
  if (Array.isArray(resolved.enum) && !resolved.enum.includes(value)) errors.push(`${path} is not one of the allowed values`);

  const type = resolved.type;
  if (type === "object") errors.push(...validateObject(resolved, value, document, path));
  else if (type === "array") errors.push(...validateArray(resolved, value, document, path));
  else if (type === "string") errors.push(...validateString(resolved, value, path));
  else if (type === "integer" || type === "number") errors.push(...validateNumber(resolved, value, path));
  else if (type === "boolean" && typeof value !== "boolean") errors.push(`${path} is not a boolean`);
  return errors;
}

function resolveReference(schema: Schema, document: ContractDocument): Schema {
  const reference = schema.$ref;
  if (typeof reference !== "string") return schema;
  if (!reference.startsWith("#/")) throw new Error(`Only local references are supported: ${reference}`);
  let target: unknown = document;
  for (const part of reference.slice(2).split("/")) target = (target as Record<string, unknown>)[part];
  if (typeof target !== "object" || target === null) throw new Error(`Reference ${reference} does not resolve`);
  return resolveReference(target as Schema, document);
}

function validateObject(schema: Schema, value: unknown, document: ContractDocument, path: string): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return [`${path} is not an object`];
  const body = value as Record<string, unknown>;
  const properties = (schema.properties ?? {}) as Record<string, Schema>;
  const errors: string[] = [];

  for (const required of (schema.required ?? []) as string[]) {
    if (!(required in body)) errors.push(`${path} is missing required property ${required}`);
  }
  for (const [key, child] of Object.entries(body)) {
    const declared = properties[key];
    if (declared) {
      errors.push(...validateAgainstSchema(declared, child, document, `${path}.${key}`));
    } else if (typeof schema.additionalProperties === "object" && schema.additionalProperties !== null) {
      errors.push(...validateAgainstSchema(schema.additionalProperties as Schema, child, document, `${path}.${key}`));
    } else if (schema.additionalProperties === false) {
      errors.push(`${path} has an undeclared property ${key}`);
    }
  }
  return errors;
}

function validateArray(schema: Schema, value: unknown, document: ContractDocument, path: string): string[] {
  if (!Array.isArray(value)) return [`${path} is not an array`];
  const errors: string[] = [];
  if (typeof schema.minItems === "number" && value.length < schema.minItems) errors.push(`${path} has too few items`);
  if (typeof schema.maxItems === "number" && value.length > schema.maxItems) errors.push(`${path} has too many items`);
  if (schema.items) {
    value.forEach((item, index) => errors.push(...validateAgainstSchema(schema.items as Schema, item, document, `${path}[${index}]`)));
  }
  return errors;
}

function validateString(schema: Schema, value: unknown, path: string): string[] {
  if (typeof value !== "string") return [`${path} is not a string`];
  const errors: string[] = [];
  if (typeof schema.minLength === "number" && value.length < schema.minLength) errors.push(`${path} is too short`);
  if (typeof schema.maxLength === "number" && value.length > schema.maxLength) errors.push(`${path} is too long`);
  if (typeof schema.pattern === "string" && !new RegExp(schema.pattern).test(value)) errors.push(`${path} does not match its pattern`);
  if (schema.format === "uuid" && !UUID_PATTERN.test(value)) errors.push(`${path} is not a UUID`);
  if (schema.format === "date-time" && Number.isNaN(Date.parse(value))) errors.push(`${path} is not a date-time`);
  return errors;
}

function validateNumber(schema: Schema, value: unknown, path: string): string[] {
  if (typeof value !== "number") return [`${path} is not a number`];
  const errors: string[] = [];
  if (schema.type === "integer" && !Number.isInteger(value)) errors.push(`${path} is not an integer`);
  if (typeof schema.minimum === "number" && value < schema.minimum) errors.push(`${path} is below its minimum`);
  if (typeof schema.maximum === "number" && value > schema.maximum) errors.push(`${path} is above its maximum`);
  return errors;
}
