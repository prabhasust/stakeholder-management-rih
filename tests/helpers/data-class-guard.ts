// Finds every field in a contract file that has no allowed `x-data-class` (API-09).
// Used by F-028's contract tests (T002 for the new files, T003 for the F-019 files it changes). The walk follows the
// same reading rule as F-019's own check in tests/contract/assistant-contract-files.test.ts: a field is classed when
// it carries x-data-class, or when it only groups other fields and every field inside it is classed.
import { followRef, type Json } from "./openapi-refs";

/** The four classes SYS-009 may receive (catalogue); `opinion`, `security` and `prohibited` never appear here. */
export const ALLOWED_DATA_CLASSES = ["general", "general-personal", "sensitive", "restricted"];

/** Lists each place in a contract where a property, parameter or header has no allowed x-data-class. */
export function unclassedFields(file: string, document: Json): string[] {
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

  function checkSchemaMap(prefix: string, schemas: Record<string, Json>): void {
    for (const [name, schema] of Object.entries(schemas)) {
      if (schema.properties || schema.allOf) checkProperties(`${prefix}${name}`, schema, 0);
      else checkField(`${prefix}${name}`, schema);
    }
  }

  const components = (document.components ?? {}) as Record<string, Record<string, Json>>;
  checkSchemaMap("", components.schemas ?? {});
  checkSchemaMap("$defs.", (document.$defs ?? {}) as Record<string, Json>);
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
      for (const media of Object.values((body?.content ?? {}) as Record<string, Json>)) {
        const schema = media.schema as Json;
        if (schema.properties) checkProperties(`${method} ${path} body`, schema, 0);
      }
      for (const [status, response] of Object.entries(((operation as Json).responses ?? {}) as Record<string, Json>)) {
        for (const [headerName, header] of Object.entries((response.headers ?? {}) as Record<string, Json>)) {
          if (!header.$ref) checkField(`${method} ${path} ${status} header ${headerName}`, header.schema as Json);
        }
        for (const media of Object.values((response.content ?? {}) as Record<string, Json>)) {
          const schema = media.schema as Json;
          if (schema.properties) checkProperties(`${method} ${path} ${status}`, schema, 0);
        }
      }
    }
  }
  return problems;
}
