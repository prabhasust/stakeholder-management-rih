// Test helpers for F-007: the contract files of the document store, read once (T-CTR-01, T-SEED-01).
// The seed and layout files are JSON Schema 2020-12; every object in them refuses undeclared properties.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";

export const DOCUMENTS_CONTRACT_FOLDER = "specs/007-document-store-connector/contracts";
export const GRAPH_CONTRACT_PATH = `${DOCUMENTS_CONTRACT_FOLDER}/document-store-graph.openapi.yaml`;
export const SEED_SCHEMA_PATH = `${DOCUMENTS_CONTRACT_FOLDER}/documents-seed.schema.json`;
export const LAYOUT_SCHEMA_PATH = `${DOCUMENTS_CONTRACT_FOLDER}/document-folder-layout.schema.json`;

export interface GraphOperation {
  operationId: string;
  security?: Array<Record<string, unknown>>;
}

/** The Graph contract as parsed YAML, so a test can list its operations. */
export function readGraphContract(): { openapi: string; info: { version: string }; paths: Record<string, Record<string, unknown>> } {
  return parse(readFileSync(GRAPH_CONTRACT_PATH, "utf8"));
}

/** Every operationId the Graph contract declares, in file order. */
export function graphOperationIds(): string[] {
  const contract = readGraphContract();
  return Object.values(contract.paths).flatMap((pathItem) =>
    Object.values(pathItem).flatMap((entry) => {
      const id = (entry as Partial<GraphOperation>).operationId;
      return typeof id === "string" ? [id] : [];
    }));
}

/** Returns a function that lists why a value does not fit a JSON schema file; an empty list means it fits. */
export function schemaProblems(schemaPath: string): (value: unknown) => string[] {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const validate = ajv.compile(JSON.parse(readFileSync(schemaPath, "utf8")));
  return (value) => (validate(value) ? [] : (validate.errors ?? []).map((error) => `${error.instancePath || "/"} ${error.message ?? ""}`));
}
