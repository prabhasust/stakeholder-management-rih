// Checks what a mock receives against the same contract file the tests use (SIM-MCK-01).
// Every schema there sets `additionalProperties: false`, so an undeclared field or query value is refused.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import type { ValidateFunction } from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";

export interface ContractChecks {
  /** Why a value does not match a schema under `components/schemas`, naming the place and never the value. */
  refusalOfSchema(schemaName: string, value: unknown): string | undefined;
  /** Why a request body does not match the one the operation declares. */
  refusalOfBody(path: string, method: string, value: unknown): string | undefined;
  /** Why a query value or header does not match the schema the contract gives that parameter. */
  refusalOfParameter(path: string, method: string, name: string, value: string): string | undefined;
}

interface Parameter {
  name?: string;
  $ref?: string;
  schema?: { $ref?: string; type?: string };
}

interface Operation {
  parameters?: Parameter[];
  requestBody?: { content?: Record<string, { schema?: { $ref?: string } }> };
}

/** Follows a local `#/a/b/c` reference inside the contract document. */
function followReference(document: unknown, reference: string): unknown {
  return reference.slice(2).split("/").reduce((node, step) => (node as Record<string, unknown>)[step], document);
}

/** Reads the contract once, when the mock is mounted. */
export function loadContractChecks(contractPath: string): ContractChecks {
  const document = parse(readFileSync(contractPath, "utf8")) as Record<string, unknown>;
  // strict is off because the contracts carry the repository's own `x-data-class` annotation.
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  ajv.addSchema(document, "api");

  const operationAt = (path: string, method: string): Operation | undefined =>
    (document.paths as Record<string, Record<string, Operation>>)[path]?.[method];

  const parameterChecks = new Map<string, { validate: ValidateFunction; isNumber: boolean }>();
  const bodyChecks = new Map<string, ValidateFunction>();

  function schemaCheck(schemaName: string): ValidateFunction {
    const validate = ajv.getSchema(`api#/components/schemas/${schemaName}`);
    if (!validate) throw new Error(`The contract declares no schema ${schemaName}`);
    return validate;
  }

  function parameterCheck(path: string, method: string, name: string) {
    const cacheKey = `${method} ${path} ${name}`;
    const cached = parameterChecks.get(cacheKey);
    if (cached) return cached;

    const declared = (operationAt(path, method)?.parameters ?? []).map((parameter) =>
      parameter.$ref ? (followReference(document, parameter.$ref) as Parameter) : parameter);
    const schema = declared.find((parameter) => parameter.name === name)?.schema;
    if (!schema) throw new Error(`The contract declares no parameter ${name} for ${method} ${path}`);

    // A schema that is a reference is found in the whole contract; any other schema stands alone.
    const validate = schema.$ref ? ajv.getSchema(`api${schema.$ref}`) : ajv.compile(schema);
    if (!validate) throw new Error(`The contract declares nothing at ${schema.$ref}`);
    const check = { validate, isNumber: schema.type === "integer" };
    parameterChecks.set(cacheKey, check);
    return check;
  }

  function bodyCheck(path: string, method: string): ValidateFunction {
    const cacheKey = `${method} ${path}`;
    const cached = bodyChecks.get(cacheKey);
    if (cached) return cached;

    const schema = operationAt(path, method)?.requestBody?.content?.["application/json"]?.schema;
    if (!schema) throw new Error(`The contract declares no request body for ${method} ${path}`);
    const validate = schema.$ref ? ajv.getSchema(`api${schema.$ref}`) : ajv.compile(schema);
    if (!validate) throw new Error(`The contract declares nothing at ${schema.$ref}`);
    bodyChecks.set(cacheKey, validate);
    return validate;
  }

  const placesOf = (validate: ValidateFunction): string =>
    (validate.errors ?? []).map((error) => error.instancePath || "the body").join(", ");

  return {
    refusalOfSchema(schemaName, value) {
      const validate = schemaCheck(schemaName);
      return validate(value) ? undefined : `does not match the contract at ${placesOf(validate)}`;
    },
    refusalOfBody(path, method, value) {
      const validate = bodyCheck(path, method);
      return validate(value) ? undefined : `does not match the contract at ${placesOf(validate)}`;
    },
    refusalOfParameter(path, method, name, value) {
      const { validate, isNumber } = parameterCheck(path, method, name);
      return validate(isNumber ? Number(value) : value) ? undefined : `${name} does not match the contract`;
    },
  };
}
