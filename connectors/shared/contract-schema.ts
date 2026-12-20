// Checks a value against one schema of an OpenAPI contract file (F-042: the hub's own input to a target, and a target's reply).
// Each wider-backend connector reads its own contract once and uses this for the two checks that must agree with it: what the
// hub sends, and what a reply may hold. A problem names the field and never its value (FR-011, DC-08).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";

export interface SchemaChecker {
  /** The name of the first field that breaks the schema (`"(body)"` when it is the whole value), or undefined when it fits. */
  problemOf(schemaName: string, value: unknown): string | undefined;
}

/** Loads the contract and compiles its schemas on first use. Undeclared properties are refused wherever the contract says so. */
export function createSchemaChecker(contractPath: string): SchemaChecker {
  const ajv = new Ajv2020({ strict: false, allErrors: false });
  addFormats(ajv);
  ajv.addSchema(parse(readFileSync(contractPath, "utf8")) as Record<string, unknown>, "api");
  return {
    problemOf(schemaName, value) {
      const validate = ajv.getSchema(`api#/components/schemas/${schemaName}`);
      if (!validate) throw new Error(`The contract ${contractPath} has no schema ${schemaName}.`);
      if (validate(value)) return undefined;
      const error = validate.errors?.[0];
      // An undeclared property is named in the error's params; any other error names the field it is at.
      const extra = (error?.params as { additionalProperty?: string } | undefined)?.additionalProperty;
      const path = (error?.instancePath ?? "").split("/").filter(Boolean);
      return extra ?? path.at(-1) ?? "(body)";
    },
  };
}
