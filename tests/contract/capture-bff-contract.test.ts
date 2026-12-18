// T001 (TS-01; FR-033): the capture contract is parsed, and its references into F-006's, F-013's, F-014's and
// F-016's files followed, before any code is written against it (constitution P5). It also holds the G3 binding
// point: every operation declares its own security requirement (API-05), not only the file's top level.
import { describe, expect, it } from "vitest";
import { followRef, loadContractFile, operationsOf, resolveIn, type Json } from "../helpers/openapi-refs";

const CAPTURE_CONTRACT = "specs/018-capture/contracts/capture-bff.openapi.yaml";
const F006_FILE = /006-access-model\/contracts\/access-bff\.openapi\.yaml$/;

const OPERATION_IDS = [
  "getCaptureSettings", "saveToCaptureInbox", "addNotesToCaptureInbox", "listCaptureItems", "getCaptureCount",
  "openCaptureItem", "getCaptureItemSource", "confirmCaptureItem", "dismissCaptureItem", "getCalendarMatching",
  "setCalendarMatching", "runCalendarMatching", "retryWaitingAttachments", "getMyAttachmentStatus",
  "getMyCaptureRate", "listInteractionDocuments",
];

/** Every `$ref` string anywhere in a value. */
function referencesIn(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((item) => referencesIn(item, found));
  else if (value !== null && typeof value === "object") {
    for (const [key, inner] of Object.entries(value)) {
      if (key === "$ref" && typeof inner === "string") found.push(inner);
      else referencesIn(inner, found);
    }
  }
  return found;
}

/** Every object schema inside a value that does not refuse undeclared properties, named by where it is. */
function openObjectSchemas(schema: unknown, where: string): string[] {
  if (Array.isArray(schema)) return schema.flatMap((item, index) => openObjectSchemas(item, `${where}[${index}]`));
  if (schema === null || typeof schema !== "object") return [];
  const node = schema as Json;
  const findings: string[] = [];
  const isObject = ([] as unknown[]).concat(node.type ?? []).includes("object") || node.properties !== undefined;
  if (isObject && node.additionalProperties !== false) findings.push(`${where} does not set additionalProperties: false`);
  for (const [key, inner] of Object.entries(node)) {
    if (key === "properties") {
      for (const [name, property] of Object.entries(inner as Record<string, unknown>)) findings.push(...openObjectSchemas(property, `${where}.${name}`));
    } else if (["items", "oneOf", "anyOf", "allOf"].includes(key)) {
      findings.push(...openObjectSchemas(inner, `${where}.${key}`));
    }
  }
  return findings;
}

/** Whether a response, once its reference is followed, is problem+json with F-006's shared Problem. */
function carriesF006Problem(raw: unknown): boolean {
  const landing = resolveIn(CAPTURE_CONTRACT, raw);
  const schema = ((landing.node as Json).content as Record<string, Json> | undefined)?.["application/problem+json"]?.schema as { $ref?: string } | undefined;
  if (typeof schema?.$ref !== "string") return false;
  const problem = followRef(landing.file, schema.$ref);
  return F006_FILE.test(problem.file) && problem.pointer === "/components/schemas/Problem";
}

const operations = (): Array<{ method: string; path: string; operation: Json }> => operationsOf(loadContractFile(CAPTURE_CONTRACT));

describe("capture-bff.openapi.yaml", () => {
  it("parses and every reference, in this file or another, lands on something", () => {
    const unresolved = referencesIn(loadContractFile(CAPTURE_CONTRACT)).filter((reference) => {
      try {
        followRef(CAPTURE_CONTRACT, reference);
        return false;
      } catch {
        return true;
      }
    });
    expect(unresolved).toEqual([]);
  });

  it("names exactly the 16 operations", () => {
    const ids = operations().map(({ operation }) => String(operation.operationId));
    expect([...ids].sort()).toEqual([...OPERATION_IDS].sort());
  });

  it("gives every operation its own security requirement (API-05, G3 binding)", () => {
    const missing = operations()
      .filter(({ operation }) => JSON.stringify(operation.security) !== JSON.stringify([{ HubUserToken: [] }]))
      .map(({ operation }) => operation.operationId);
    expect(missing).toEqual([]);
  });

  it("lists 401, 403 and 429 on every operation, each with F-006's Problem", () => {
    const faults = operations().flatMap(({ operation }) =>
      ["401", "403", "429"]
        .filter((status) => !carriesF006Problem((operation.responses as Json)[status] ?? {}))
        .map((status) => `${String(operation.operationId)} ${status}`),
    );
    expect(faults).toEqual([]);
  });

  it("refuses undeclared properties in every object of this contract", () => {
    const document = loadContractFile(CAPTURE_CONTRACT);
    const schemas = (document.components as Json).schemas as Record<string, unknown>;
    expect(Object.entries(schemas).flatMap(([name, schema]) => openObjectSchemas(schema, name))).toEqual([]);
  });
});
