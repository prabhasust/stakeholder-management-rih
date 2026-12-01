// Checks what the mock receives against the same contract file the tests use (SIM-MCK-01).
// Every schema there sets `additionalProperties: false`, so an undeclared field is refused.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import type { ValidateFunction } from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import type { SecurityEvent } from "../../packages/security-domain/src/ports";
import { detailValue } from "./rules/event-detail";

export const CONTRACT_PATH = "specs/008-audit-labels-security-monitoring/contracts/security-monitoring-mock.openapi.yaml";

export interface ContractChecks {
  /** Why the event is refused, naming the place and never the value; undefined when it is accepted. */
  refusalOfEvent(event: unknown): string | undefined;
  /** Why a query value or header is refused, by the schema the contract gives that parameter; undefined when it is valid. */
  refusalOfParameter(path: string, method: "get" | "post", name: string, value: string): string | undefined;
}

interface ContractParameter {
  name?: string;
  $ref?: string;
  schema?: { $ref?: string; type?: string };
}

/** Follows a local `#/a/b/c` reference inside the contract document. */
function followReference(document: unknown, reference: string): unknown {
  return reference.slice(2).split("/").reduce((node, step) => (node as Record<string, unknown>)[step], document);
}

/** Reads the contract once, when the mock is mounted. */
export function loadContractChecks(contractPath = CONTRACT_PATH): ContractChecks {
  const document = parse(readFileSync(contractPath, "utf8")) as Record<string, unknown>;
  // strict is off because the contract carries the repository's own `x-data-class` annotation.
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  ajv.addSchema(document, "api");

  const validateEvent = ajv.getSchema("api#/components/schemas/SecurityEvent");
  if (!validateEvent) throw new Error("The contract declares no SecurityEvent");
  const parameterChecks = new Map<string, { validate: ValidateFunction; isNumber: boolean }>();

  function parameterCheck(path: string, method: string, name: string) {
    const cacheKey = `${method} ${path} ${name}`;
    const cached = parameterChecks.get(cacheKey);
    if (cached) return cached;

    const operation = (document.paths as Record<string, Record<string, { parameters?: ContractParameter[] }>>)[path]?.[method];
    const declared = (operation?.parameters ?? []).map((parameter) =>
      parameter.$ref ? followReference(document, parameter.$ref) as ContractParameter : parameter);
    const schema = declared.find((parameter) => parameter.name === name)?.schema;
    if (!schema) throw new Error(`The contract declares no parameter ${name} for ${method} ${path}`);

    // A schema that is a reference is found in the whole contract; any other schema stands alone.
    const validate = schema.$ref ? ajv.getSchema(`api${schema.$ref}`) : ajv.compile(schema);
    if (!validate) throw new Error(`The contract declares nothing at ${schema.$ref}`);
    const check = { validate, isNumber: schema.type === "integer" };
    parameterChecks.set(cacheKey, check);
    return check;
  }

  return {
    refusalOfEvent(event) {
      if (!validateEvent(event)) {
        const where = (validateEvent.errors ?? []).map((error) => error.instancePath || "the event").join(", ");
        return `does not match the contract at ${where}`;
      }
      const { type, detail } = event as SecurityEvent;
      // A refusal event names the door and the refused call together (P-17).
      const hasDoor = detailValue(detail, "door") !== undefined;
      const hasRequestId = detailValue(detail, "requestId") !== undefined;
      if (type === "access.denied" && hasDoor !== hasRequestId) return "detail must carry door and requestId together";
      return undefined;
    },
    refusalOfParameter(path, method, name, value) {
      const { validate, isNumber } = parameterCheck(path, method, name);
      return validate(isNumber ? Number(value) : value) ? undefined : `${name} does not match the contract`;
    },
  };
}
