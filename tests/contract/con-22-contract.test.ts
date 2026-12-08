// The one CON-22 contract file and the two messaging schemas, checked before any code reads them
// (FR-014, FR-007, FR-024, FR-028; SIM-CON-03, SIM-MCK-01; T-DCF-01).
import "../support/offline-setup";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { CON22_CONTRACT_PATH as CONTRACT_PATH, compileMessagingSchema, fieldsWithoutDataClass, unresolvedReferences } from "../helpers/con-22-contract-fields";
import type { Json } from "../helpers/openapi-refs";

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

  it("t_dcf_01 loads, resolves every reference and classes every property, parameter and header", () => {
    const document = loadOpenApiContract(CONTRACT_PATH).document as unknown as Json;
    expect(unresolvedReferences(document)).toEqual([]);
    expect(fieldsWithoutDataClass(document)).toEqual([]);
  });

  it("t_dcf_01 a copy with one tag removed is reported by name", () => {
    const copy = parse(readFileSync(CONTRACT_PATH, "utf8")) as { components: { schemas: { HubEventMessageBody: { properties: { recordId: Json } } } } };
    delete copy.components.schemas.HubEventMessageBody.properties.recordId["x-data-class"];
    expect(fieldsWithoutDataClass(copy as unknown as Json)).toEqual(["/components/schemas/HubEventMessageBody/properties/recordId"]);
  });

  it("t_dcf_01 both messaging schemas compile", () => {
    expect(() => compileMessagingSchema("messaging-seed.schema.json")).not.toThrow();
    expect(() => compileMessagingSchema("messaging-answer-key.schema.json")).not.toThrow();
  });
});
