// Contract loading and version verification for FR-007.
import { readFileSync, existsSync } from "node:fs";
import { parseYaml } from "./parse-yaml";
import { resolveRef, validateSchema } from "./schema-validator";
import { loadOpenApiContract, type OpenApiContract } from "../../connectors/shared/openapi-contract";

/** F-043's additive extension of the mock-control contract (ADR-002, version 1.1.0). */
export const MOCK_CONTROL_EXTENSIONS_CONTRACT =
  "specs/043-scenario-engine-and-simulation/contracts/mock-control-extensions.openapi.yaml";

// The same file the record store connector reads (F-005, SIM-MCK-01): one contract, two readers.
const RECORD_STORE_CONTRACT_PATH =
  "specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml";

/** Loads the record store contract for the records mock. */
export function loadRecordStoreContract(path: string = RECORD_STORE_CONTRACT_PATH): OpenApiContract {
  return loadOpenApiContract(path);
}

/** Loads the mock-control contract only when it is a supported version. */
export function loadMockControlContract(contractPath: string): string {
  if (!existsSync(contractPath)) throw new Error("Mock-control contract is missing");
  const contract = readFileSync(contractPath, "utf8");
  if (!contract.includes("openapi: 3.1.0")) throw new Error("Unsupported mock-control contract");
  if (!contract.includes("version: 1.0.0")) throw new Error("Mock-control contract version mismatch");
  return contract;
}

/** Loads the 1.1.0 extension file; F-002's own 1.0.0 file is never edited (ADR-002). */
export function loadMockControlExtensionContract(contractPath = MOCK_CONTROL_EXTENSIONS_CONTRACT): string {
  if (!existsSync(contractPath)) throw new Error("Mock-control extension contract is missing");
  const contract = readFileSync(contractPath, "utf8");
  if (!contract.includes("openapi: 3.1.0")) throw new Error("Unsupported mock-control extension contract");
  if (!contract.includes("version: 1.1.0")) throw new Error("Mock-control extension contract version mismatch");
  return contract;
}

function hasOnlyKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(value).every((key) => allowed.includes(key));
}

/** Validates caller-visible mock-control response shapes against the contract. */
export function validateMockControlResponse(
  schemaName: "MockRunCreated" | "MockRunStatus" | "Error",
  value: unknown,
): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return [`${schemaName} must be an object`];
  }
  const body = value as Record<string, unknown>;
  if (schemaName === "MockRunCreated") {
    const required = ["runId", "state", "faultMode", "ready", "credential"];
    const allowed = [...required];
    if (required.some((key) => !(key in body))) return ["MockRunCreated is missing a required property"];
    if (!hasOnlyKeys(body, allowed)) return ["MockRunCreated has an undeclared property"];
  }
  if (schemaName === "MockRunStatus") {
    const required = ["runId", "state", "faultMode", "ready"];
    const allowed = [...required, "requestLog"];
    if (required.some((key) => !(key in body))) return ["MockRunStatus is missing a required property"];
    if (!hasOnlyKeys(body, allowed)) return ["MockRunStatus has an undeclared property"];
  }
  if (schemaName === "Error") {
    const allowed = ["category", "retryable", "retryAfterSeconds"];
    if (!("category" in body) || !("retryable" in body)) return ["Error is missing a required property"];
    if (!hasOnlyKeys(body, allowed)) return ["Error has an undeclared property"];
  }
  return [];
}

/** Throws when a caller-visible response does not match the contract structure. */
export function assertMockControlResponseStructure(
  schemaName: "MockRunCreated" | "MockRunStatus" | "Error",
  value: unknown,
): void {
  const errors = validateMockControlResponse(schemaName, value);
  if (errors.length > 0) throw new Error(errors.join("; "));
}

type ContractDocument = Record<string, unknown>;
const parsedContracts = new Map<string, ContractDocument>();

function readContract(contractPath: string): ContractDocument {
  const cached = parsedContracts.get(contractPath);
  if (cached) return cached;
  const text = readFileSync(contractPath, "utf8");
  const parsed = (contractPath.endsWith(".json") ? JSON.parse(text) : parseYaml(text)) as ContractDocument;
  parsedContracts.set(contractPath, parsed);
  return parsed;
}

/**
 * Structural check of a value against one named schema of an OpenAPI file, a `#/…` pointer into a JSON schema
 * file (for example `#/$defs/ScenarioStep`), or the root of a JSON schema file when `schemaName` is null.
 * Undeclared properties are errors. An empty list means a match.
 */
export function validateAgainstContract(contractPath: string, schemaName: string | null, value: unknown): string[] {
  const root = readContract(contractPath);
  const components = root.components as { schemas?: Record<string, ContractDocument> } | undefined;
  const schema = schemaName === null ? root
    : schemaName.startsWith("#/") ? resolveRef(root, schemaName)
      : components?.schemas?.[schemaName];
  if (!schema) throw new Error(`Schema ${schemaName} is not in ${contractPath}`);
  return validateSchema(root, schema, value);
}

/** Throws, listing every mismatch, when a value does not match the named contract schema. */
export function assertMatchesContract(contractPath: string, schemaName: string | null, value: unknown): void {
  const errors = validateAgainstContract(contractPath, schemaName, value);
  if (errors.length > 0) throw new Error(`${schemaName ?? "document"} does not match its contract: ${errors.join("; ")}`);
}
