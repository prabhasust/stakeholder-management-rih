// T001 (TS-01; FR-001, FR-002, FR-011, FR-014, FR-016, FR-017, FR-022): the role lens contract is parsed, and its
// references into other features' files followed, before any code is written against it (constitution P5).
// It also holds the change-request deltas (CR-F015-01 to -03): each file another feature owns must already carry the
// fields F-015 needs, so a missing one fails here by name instead of surfacing later as a failing door.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { followRef, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";

const LENS_CONTRACT = "specs/015-role-lens/contracts/role-lens-bff.openapi.yaml";
const KEY_SCHEMA = "specs/015-role-lens/contracts/role-lens-answer-key.schema.json";
const INTERACTION_CONTRACT = "specs/016-interaction-history/contracts/interaction-bff.openapi.yaml";
const RECORDS_CONTRACT = "specs/013-record-screens-framework/contracts/records-bff.openapi.yaml";
const HIDDEN_LINKS_CONTRACT = "specs/016-interaction-history/contracts/record-store-hidden-links.openapi.yaml";
const STORE_CONTRACT = "specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml";

const OPERATION_IDS = ["getRoleLensChoices", "listLinkedRecords", "listRoleSuggestions"];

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

const lensOperations = (): Array<{ method: string; path: string; operation: Json }> => operationsOf(loadContractFile(LENS_CONTRACT));

/** The query parameter names an operation takes, with `$ref`s followed. */
function parameterNames(file: string, operation: Json): string[] {
  return ((operation.parameters as Json[] | undefined) ?? []).map((parameter) => {
    const landed = typeof parameter.$ref === "string" ? (followRef(file, parameter.$ref).node as Json) : parameter;
    return String(landed.name);
  });
}

const schemaProperties = (file: string, name: string): Record<string, unknown> =>
  ((loadContractFile(file).components as Json).schemas as Record<string, Json>)[name]?.properties as Record<string, unknown> ?? {};

describe("role-lens-bff.openapi.yaml", () => {
  it("parses and every reference, in this file or another, lands on something", () => {
    const unresolved = referencesIn(loadContractFile(LENS_CONTRACT)).filter((reference) => {
      try {
        followRef(LENS_CONTRACT, reference);
        return false;
      } catch {
        return true;
      }
    });
    expect(unresolved).toEqual([]);
  });

  it("names exactly the three operations", () => {
    const ids = lensOperations().map(({ operation }) => String(operation.operationId));
    expect([...ids].sort()).toEqual([...OPERATION_IDS].sort());
  });

  it("gives every operation its own security requirement, the 401, 403, 429 and 503 replies and a problem body", () => {
    const faults = lensOperations().flatMap(({ operation }) => {
      const id = String(operation.operationId);
      const found: string[] = [];
      if (JSON.stringify(operation.security) !== JSON.stringify([{ HubUserToken: [] }])) found.push(`${id} has no own security requirement`);
      for (const status of ["401", "403", "429", "503"]) {
        const reply = (operation.responses as Json)[status] as { $ref?: string } | undefined;
        if (reply === undefined) {
          found.push(`${id} has no ${status}`);
          continue;
        }
        const landed = followRef(LENS_CONTRACT, reply.$ref ?? "").node as Json;
        const body = ((landed.content as Json | undefined)?.["application/problem+json"] as Json | undefined)?.schema;
        if (body === undefined) found.push(`${id} ${status} has no problem body`);
      }
      return found;
    });
    expect(faults).toEqual([]);
  });

  it("states input limits: every string parameter or property has a format, an enum or a length limit", () => {
    const document = loadContractFile(LENS_CONTRACT);
    const unbounded: string[] = [];
    const check = (where: string, schema: Json): void => {
      if (schema.type === "string" && schema.format === undefined && schema.enum === undefined && schema.maxLength === undefined) {
        unbounded.push(where);
      }
    };
    for (const { operation } of lensOperations()) {
      for (const parameter of (operation.parameters as Json[] | undefined) ?? []) {
        if (parameter.$ref !== undefined) continue;
        check(`${String(operation.operationId)}.${String(parameter.name)}`, parameter.schema as Json);
      }
    }
    for (const [name, schema] of Object.entries(((document.components as Json).parameters as Record<string, Json>) ?? {})) {
      check(`parameters.${name}`, schema.schema as Json);
    }
    expect(unbounded).toEqual([]);
  });

  it("refuses undeclared properties in every object of this contract", () => {
    const schemas = (loadContractFile(LENS_CONTRACT).components as Json).schemas as Record<string, unknown>;
    expect(Object.entries(schemas).flatMap(([name, schema]) => openObjectSchemas(schema, name))).toEqual([]);
  });
});

describe("role-lens-answer-key.schema.json", () => {
  it("parses as a JSON Schema document", () => {
    const schema = JSON.parse(readFileSync(KEY_SCHEMA, "utf8")) as Json;
    expect(schema.type).toBe("object");
  });
});

describe("change-request deltas other features' files must carry (CR-F015-01 to -03)", () => {
  it("F-016 interaction-bff 1.1.0: lens, suggestion, rejectedSuggestions and the two refusals (CR-F015-01 A, B, C, C2)", () => {
    const document = loadContractFile(INTERACTION_CONTRACT);
    const missing: string[] = [];
    if ((document.info as Json).version !== "1.1.0") missing.push("info.version is not 1.1.0");
    if (!("lens" in schemaProperties(INTERACTION_CONTRACT, "TimelineQuery"))) missing.push("TimelineQuery.lens");
    if (!("suggestion" in schemaProperties(INTERACTION_CONTRACT, "LinkInput"))) missing.push("LinkInput.suggestion");
    if (!("rejectedSuggestions" in schemaProperties(INTERACTION_CONTRACT, "InteractionChange"))) missing.push("InteractionChange.rejectedSuggestions");
    const removed = operationsOf(document).find(({ operation }) => operation.operationId === "listRemovedInteractions");
    const names = removed ? parameterNames(INTERACTION_CONTRACT, removed.operation) : [];
    for (const name of ["internalRole", "externalRole"]) if (!names.includes(name)) missing.push(`listRemovedInteractions ${name}`);
    const text = JSON.stringify(document);
    for (const reason of ["suggestion_not_decided", "suggestion_not_shown"]) if (!text.includes(reason)) missing.push(reason);
    expect(missing).toEqual([]);
  });

  it("F-013 records-bff: internalRole, externalRole, lens and lensComplete (CR-F015-02 A)", () => {
    const document = loadContractFile(RECORDS_CONTRACT);
    const missing: string[] = [];
    const list = operationsOf(document).find(({ operation }) => operation.operationId === "listRecords");
    const names = list ? parameterNames(RECORDS_CONTRACT, list.operation) : [];
    for (const name of ["internalRole", "externalRole"]) if (!names.includes(name)) missing.push(`listRecords ${name}`);
    if (!("lens" in schemaProperties(RECORDS_CONTRACT, "SearchRequest"))) missing.push("SearchRequest.lens");
    for (const page of ["RecordPage", "SearchPage"]) {
      const found = (document.components as Json).schemas as Record<string, Json>;
      if (found[page] !== undefined && !("lensComplete" in schemaProperties(RECORDS_CONTRACT, page))) missing.push(`${page}.lensComplete`);
    }
    expect(missing).toEqual([]);
  });

  it("F-016 record-store-hidden-links: both answer fields (CR-F015-03 B)", () => {
    const text = readFileSync(HIDDEN_LINKS_CONTRACT, "utf8");
    expect(text.includes("HasHiddenLinksWithoutRole")).toBe(true);
    const document = loadContractFile(HIDDEN_LINKS_CONTRACT);
    const operation = operationsOf(document).find(({ operation: item }) => item.operationId === "hasHiddenLinks");
    const reply = (((operation?.operation.responses as Json)["200"] as Json).content as Json)["application/json"] as Json;
    const schema = reply.schema as Json;
    expect(schema.required).toEqual(["HasHiddenLinks", "HasHiddenLinksWithoutRole"]);
  });

  it("F-005 record-store-webapi: AiSuggestion.suggestedPerson with its scope rule (CR-F015-03 A)", () => {
    const schemas = (loadContractFile(STORE_CONTRACT).components as Json).schemas as Record<string, Json>;
    const suggestion = schemas.AiSuggestion;
    const properties = Object.keys((suggestion.properties as Json) ?? {});
    expect(properties).toContain("_srih_suggestedperson_value");
    expect(properties).toContain("srih_suggestedperson@odata.bind");
    expect(String(suggestion["x-scope-rule"])).toContain("suggestion-stricter:");
  });
});
