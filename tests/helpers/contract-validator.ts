// Loads F-004 contract files and builds structural validators for tests (FR-005, FR-020, FR-024).
// A validator refuses undeclared properties because every contract schema sets additionalProperties: false.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { parse } from "yaml";

export const CONTRACT_FOLDER = "specs/004-sign-in-with-entra/contracts";
/** F-010 holds the 1.1.0 profile and signed-in-user contracts (ADR-F010-01, ADR-F010-02). */
export const F010_CONTRACT_FOLDER = "specs/010-web-app-shell/contracts";

export interface OpenApiDocument {
  openapi: string;
  paths: Record<string, Record<string, OpenApiOperation>>;
  components: Record<string, Record<string, unknown>>;
}

export interface OpenApiOperation {
  operationId: string;
  security?: unknown[];
  responses: Record<string, { $ref?: string; headers?: Record<string, unknown>; content?: Record<string, unknown> }>;
}

export type Validator = ((value: unknown) => boolean) & { errors?: unknown };

/** Reads and parses one OpenAPI file from the contracts folder. */
export function loadOpenApi(fileName: string, folder: string = CONTRACT_FOLDER): OpenApiDocument {
  return parse(readFileSync(`${folder}/${fileName}`, "utf8")) as OpenApiDocument;
}

/** Reads one JSON file from the contracts folder. */
export function loadJsonSchema(fileName: string, folder: string = CONTRACT_FOLDER): Record<string, unknown> {
  return JSON.parse(readFileSync(`${folder}/${fileName}`, "utf8")) as Record<string, unknown>;
}

/**
 * Strict mode: the schema files must not use a keyword or format the validator does not know.
 * The two sub-rules `strictTypes` and `strictRequired` are off because the approved schemas state
 * their if/then rules in a way those two rules reject (a `required` or `properties` inside `then`).
 */
export function compileJsonSchema(fileName: string, folder: string = CONTRACT_FOLDER): Validator {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
  addFormats(ajv);
  return ajv.compile(loadJsonSchema(fileName, folder)) as Validator;
}

/** Validates a value against one named schema in an OpenAPI file's components. */
export function compileOpenApiSchema(document: OpenApiDocument, schemaName: string): Validator {
  // OpenAPI keywords such as x-data-class are not JSON Schema, so strict mode is off for these.
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  return ajv.compile({
    $ref: `#/components/schemas/${schemaName}`,
    components: document.components,
  }) as Validator;
}

/** Follows a `$ref` such as `#/components/responses/NotSignedIn` inside the same document. */
export function resolveRef<T>(document: OpenApiDocument, value: T | { $ref: string }): T {
  if (value && typeof value === "object" && "$ref" in value) {
    const path = (value.$ref as string).replace(/^#\//, "").split("/");
    let node: unknown = document;
    for (const part of path) node = (node as Record<string, unknown>)[part];
    return node as T;
  }
  return value as T;
}

/** Lists every operation of a document with its path and method. */
export function listOperations(document: OpenApiDocument): Array<{ path: string; method: string; operation: OpenApiOperation }> {
  const methods = ["get", "post", "put", "patch", "delete"];
  return Object.entries(document.paths).flatMap(([path, item]) =>
    Object.entries(item)
      .filter(([method]) => methods.includes(method))
      .map(([method, operation]) => ({ path, method, operation })),
  );
}
