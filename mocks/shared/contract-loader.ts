// Contract loading and version verification for FR-007.
import { readFileSync, existsSync } from "node:fs";
import { loadOpenApiContract, type OpenApiContract } from "../../connectors/shared/openapi-contract";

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
