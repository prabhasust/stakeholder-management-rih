// Reads an OpenAPI 3.1 contract file and checks a value against one of its schemas
// (FR-007, SIM-CON-03). A connector and its mock both call this, so they read the same
// file and judge replies the same way. The schemas refuse undeclared properties
// (`unevaluatedProperties: false`) and honour `format`.
import { existsSync, readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import type { ValidateFunction } from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";

export interface OpenApiContract {
  /** The file the contract was read from. */
  path: string;
  /** `info.version` of the file. */
  version: string;
  /** The address templates of the contract, for example `/{entitySet}`. */
  paths: string[];
  /** The names under `components.schemas`. */
  schemaNames: string[];
  /** The whole parsed document, for callers that read an `x-` extension. */
  document: OpenApiDocument;
  /** Returns the problems found in `value`; an empty list means it fits the schema. */
  validate(schemaName: string, value: unknown): string[];
}

export interface OpenApiDocument {
  openapi: string;
  info: { version: string };
  paths: Record<string, unknown>;
  components: { schemas: Record<string, Record<string, unknown>> } & Record<string, unknown>;
}

const CONTRACT_SCHEMA_ID = "contract";

/** Loads a contract file; a missing file or an unsupported OpenAPI version is an error. */
export function loadOpenApiContract(path: string): OpenApiContract {
  if (!existsSync(path)) throw new Error(`Contract file is missing: ${path}`);
  const document = parse(readFileSync(path, "utf8")) as OpenApiDocument;
  if (!document.openapi?.startsWith("3.1")) throw new Error(`Unsupported contract version in ${path}`);

  // strict is off because the contract carries vendor-neutral `x-` keywords Ajv does not know.
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  ajv.addSchema({ $id: CONTRACT_SCHEMA_ID, components: document.components });

  const compiled = new Map<string, ValidateFunction>();
  const schemaNames = Object.keys(document.components.schemas);

  return {
    path,
    version: document.info.version,
    paths: Object.keys(document.paths),
    schemaNames,
    document,
    validate(schemaName: string, value: unknown): string[] {
      if (!schemaNames.includes(schemaName)) throw new Error(`Unknown contract schema ${schemaName}`);
      let validator = compiled.get(schemaName);
      if (!validator) {
        validator = ajv.compile({ $ref: `${CONTRACT_SCHEMA_ID}#/components/schemas/${schemaName}` });
        compiled.set(schemaName, validator);
      }
      if (validator(value)) return [];
      return (validator.errors ?? []).map((problem) => `${problem.instancePath || "/"} ${problem.message ?? "is invalid"}`);
    },
  };
}
