// Structural validation of a response against an OpenAPI 3.1 contract file, for F-008 contract tests.
// It refuses undeclared properties because each contract schema sets additionalProperties: false.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";

interface LoadedContract {
  ajv: Ajv2020;
  document: unknown;
}

const loaded = new Map<string, LoadedContract>();

function loadContract(contractPath: string): LoadedContract {
  const cached = loaded.get(contractPath);
  if (cached) return cached;
  // strict is off because the contracts carry the repository's own `x-data-class` annotation.
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const document = parse(readFileSync(contractPath, "utf8"));
  ajv.addSchema(document, "api");
  const contract = { ajv, document };
  loaded.set(contractPath, contract);
  return contract;
}

function escapePointer(segment: string): string {
  return segment.replaceAll("~", "~0").replaceAll("/", "~1");
}

function unescapePointer(segment: string): string {
  return segment.replaceAll("~1", "/").replaceAll("~0", "~");
}

/**
 * Walks a pointer through the contract and, when a step lands on a `$ref` (a response such as
 * `#/components/responses/BadRequest`), carries on from the place it points to. The validator itself
 * only follows a `$ref` at the very end of a pointer.
 */
function pointerWithReferencesFollowed(document: unknown, pointer: string): string {
  let parts = pointer.split("/").slice(1).map(unescapePointer);
  for (let index = 0; index < parts.length; index += 1) {
    const node = parts.slice(0, index + 1).reduce<unknown>((current, step) => (current as Record<string, unknown> | undefined)?.[step], document);
    const reference = (node as { $ref?: unknown } | undefined)?.$ref;
    if (typeof reference === "string" && reference.startsWith("#/") && index < parts.length - 1) {
      parts = [...reference.slice(2).split("/").map(unescapePointer), ...parts.slice(index + 1)];
      index = reference.slice(2).split("/").length - 1;
    }
  }
  return `#/${parts.map(escapePointer).join("/")}`;
}

function validateAt(contractPath: string, pointer: string, body: unknown): string[] {
  const { ajv, document } = loadContract(contractPath);
  const resolved = pointerWithReferencesFollowed(document, pointer);
  const validate = ajv.getSchema(`api${resolved}`);
  if (!validate) return [`the contract declares nothing at ${pointer}`];
  return validate(body) ? [] : (validate.errors ?? []).map((error) => `${error.instancePath} ${error.message}`);
}

/** Returns the differences between a body and the declared response (empty means it matches). */
export function validateResponse(
  contractPath: string,
  path: string,
  method: string,
  status: number,
  body: unknown,
  mediaType = "application/json",
): string[] {
  const pointer = `#/paths/${escapePointer(path)}/${method.toLowerCase()}/responses/${status}/content/${escapePointer(mediaType)}/schema`;
  return validateAt(contractPath, pointer, body);
}

/** Returns the differences between a body and a named schema under components/schemas. */
export function validateSchema(contractPath: string, schemaName: string, body: unknown): string[] {
  return validateAt(contractPath, `#/components/schemas/${schemaName}`, body);
}
