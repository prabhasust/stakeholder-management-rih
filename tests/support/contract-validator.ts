// Structural validation of a response against an OpenAPI 3.1 contract file, for F-008 contract tests.
// It refuses undeclared properties because each contract schema sets additionalProperties: false.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";

const compiled = new Map<string, Ajv2020>();

function loadContract(contractPath: string): Ajv2020 {
  const cached = compiled.get(contractPath);
  if (cached) return cached;
  // strict is off because the contracts carry the repository's own `x-data-class` annotation.
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  ajv.addSchema(parse(readFileSync(contractPath, "utf8")), "api");
  compiled.set(contractPath, ajv);
  return ajv;
}

function escapePointer(segment: string): string {
  return segment.replaceAll("~", "~0").replaceAll("/", "~1");
}

function validateAt(contractPath: string, pointer: string, body: unknown): string[] {
  const ajv = loadContract(contractPath);
  const validate = ajv.getSchema(pointer);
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
  const pointer = `api#/paths/${escapePointer(path)}/${method.toLowerCase()}/responses/${status}/content/${escapePointer(mediaType)}/schema`;
  return validateAt(contractPath, pointer, body);
}

/** Returns the differences between a body and a named schema under components/schemas. */
export function validateSchema(contractPath: string, schemaName: string, body: unknown): string[] {
  return validateAt(contractPath, `api#/components/schemas/${schemaName}`, body);
}
