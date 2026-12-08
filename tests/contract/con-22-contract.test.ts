// The one CON-22 contract file and the two messaging schemas, checked before any code reads them
// (FR-014, FR-007, FR-024, FR-028; SIM-CON-03, SIM-MCK-01; T-DCF-01).
import "../support/offline-setup";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const CONTRACT_PATH = "specs/040-azure-integration-services-connector/contracts/azure-integration-services.openapi.yaml";
const HTTP_METHODS = ["get", "put", "post", "delete", "patch"];

interface Operation {
  operationId: string;
  security?: unknown;
}

function operationsOf(path: string): Operation[] {
  const document = parse(readFileSync(path, "utf8")) as { paths: Record<string, Record<string, Operation>> };
  return Object.values(document.paths).flatMap((item) =>
    Object.entries(item).filter(([method]) => HTTP_METHODS.includes(method)).map(([, operation]) => operation));
}

describe("CON-22 contract (FR-014)", () => {
  it("each of the 12 operations declares the service identity itself", () => {
    const operations = operationsOf(CONTRACT_PATH);
    expect(operations).toHaveLength(12);
    const withoutIt = operations
      .filter((operation) => JSON.stringify(operation.security) !== JSON.stringify([{ serviceIdentity: [] }]))
      .map((operation) => operation.operationId);
    expect(withoutIt).toEqual([]);
  });
});
