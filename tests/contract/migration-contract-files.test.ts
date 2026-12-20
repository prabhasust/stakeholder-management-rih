// T001 (TS-01; FR-043, FR-034): the F-033 contract files are parsed, and their references into F-006's, F-013's and
// F-014's files followed, before any code is written against them (constitution P5). Spectral is human-owned and is not
// run here; T104 lists it for a person.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { followRef, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";

const CONTRACTS = "specs/033-migration-import-and-knowledge/contracts";
const BFF_FILE = `${CONTRACTS}/migration-bff.openapi.yaml`;
const OPENAPI_FILES = [BFF_FILE, `${CONTRACTS}/onenote-graph.openapi.yaml`, `${CONTRACTS}/excel-graph.openapi.yaml`];
const SCHEMA_FILES = ["notes-seed", "workbooks-seed", "migration-answer-key"].map((name) => `${CONTRACTS}/${name}.schema.json`);
const DOCUMENTS_NAMING_OPERATIONS = [`${CONTRACTS}/notes-workbooks-ports.md`, `${CONTRACTS}/migration-screens-ui.md`];

// The ports document also names port methods. They are the connector's own, not contract operations.
const PORT_METHODS = new Set(["readTable", "writeListTable"]);

const OPERATION_IDS = [
  "listMappingTemplates", "listMigrationBatches", "startMigrationBatch", "getMigrationBatch", "listMigrationRows",
  "checkMigrationBatch", "actOnMigrationRow", "loadMigrationBatch", "getConflictReport", "getReconciliationReport",
  "signOffMigrationBatch", "listOwnNotebooks", "importOneNotePages", "listKnowledgeSessions", "createKnowledgeSession",
  "getKnowledgeSession", "changeSessionStep", "attachSessionDocument", "listSessionProposals", "requestSessionProposals",
  "decideSessionProposal", "listExportableLists", "exportListToExcel", "refreshListWorkbook",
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
  // A map whose values are described by a schema (`additionalProperties: {type: string}`) is closed as well: only the
  // declared value shape is allowed. Only a missing or `true` setting leaves the object open.
  const isClosed = node.additionalProperties === false || (node.additionalProperties !== null && typeof node.additionalProperties === "object");
  if (isObject && !isClosed) findings.push(`${where} does not set additionalProperties: false`);
  for (const [key, inner] of Object.entries(node)) {
    if (key === "properties") {
      for (const [name, property] of Object.entries(inner as Record<string, unknown>)) findings.push(...openObjectSchemas(property, `${where}.${name}`));
    } else if (["items", "oneOf", "anyOf", "allOf", "additionalProperties"].includes(key)) {
      findings.push(...openObjectSchemas(inner, `${where}.${key}`));
    }
  }
  return findings;
}

describe("TS-01 F-033 contract files", () => {
  it.each(OPENAPI_FILES)("%s loads through loadOpenApiContract", (file) => {
    expect(() => loadOpenApiContract(file)).not.toThrow();
  });

  it.each(OPENAPI_FILES)("%s: every reference, in this file or another, lands on something", (file) => {
    const unresolved = referencesIn(loadContractFile(file)).filter((reference) => {
      try {
        followRef(file, reference);
        return false;
      } catch {
        return true;
      }
    });
    expect(unresolved).toEqual([]);
  });

  it("the BFF file holds exactly the 24 operation ids", () => {
    const ids = operationsOf(loadContractFile(BFF_FILE)).map(({ operation }) => String(operation.operationId));
    expect([...ids].sort()).toEqual([...OPERATION_IDS].sort());
  });

  it("every object schema in the BFF file sets additionalProperties: false", () => {
    const schemas = (loadContractFile(BFF_FILE).components as Json).schemas as Record<string, unknown>;
    expect(Object.entries(schemas).flatMap(([name, schema]) => openObjectSchemas(schema, name))).toEqual([]);
  });

  it.each(SCHEMA_FILES)("%s compiles with Ajv 2020", (file) => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
    ajv.addKeyword("x-data-class"); // the data class of a seed field (SIM-DAT): an annotation, not a check
    expect(() => ajv.compile(JSON.parse(readFileSync(file, "utf8")))).not.toThrow();
  });

  it.each(DOCUMENTS_NAMING_OPERATIONS)("%s names only operations the three OpenAPI files hold", (file) => {
    const known = new Set(OPENAPI_FILES.flatMap((openApiFile) => operationsOf(loadContractFile(openApiFile)).map(({ operation }) => String(operation.operationId))));
    // An operation id is a camelCase word in backticks; plain code words such as `readTable` are checked by what they name below.
    const named = [...readFileSync(file, "utf8").matchAll(/`([a-z]+(?:[A-Z][a-z0-9]+)+)`/g)].map((match) => match[1]);
    const operationLike = named.filter((name) => /^(list|get|create|close|add|rename|clear|write|read|start|check|act|load|sign|import|change|attach|request|decide|export|refresh)[A-Z]/.test(name));
    const unknown = [...new Set(operationLike)].filter((name) => !known.has(name) && !PORT_METHODS.has(name));
    expect(unknown).toEqual([]);
  });
});
