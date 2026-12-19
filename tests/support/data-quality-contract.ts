// F-031: checks a reply body against one schema of a contract file with a structural validator, so a property the contract does not
// declare fails (every object sets additionalProperties false). Test-only.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { dereference, followRef, type Json } from "../helpers/openapi-refs";

const validators = new Map<string, (value: unknown) => string[]>();

export function contractErrorsOf(contractFile: string, schemaName: string, body: unknown): string[] {
  const id = `${contractFile}#${schemaName}`;
  let validate = validators.get(id);
  if (!validate) {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const compiled = ajv.compile(dereference(contractFile, followRef(contractFile, `#/components/schemas/${schemaName}`).node) as Json);
    validate = (value: unknown) => (compiled(value) ? [] : (compiled.errors ?? []).map((error) => `${error.instancePath} ${error.message}`));
    validators.set(id, validate);
  }
  return validate(body);
}
