// F-022 T001 (T-CTR-01; FR-024, FR-025, FR-026, NFR-004): the F-022 contract files are parsed and checked before any
// code is written against them. They were read once by hand (DEC-F022-06) and never checked by a tool. Spectral is not
// installed (F-008 OD-4), so this is a Vitest test over the parsed YAML; GTE-ARCH-03 is therefore not marked passed.
// Each finding names the file, the place and the rule, so a person can go straight to it.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import Ajv2020 from "ajv/dist/2020";
import { dereference, followRef, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";

const DIR = "specs/022-issues-positions-and-message/contracts";
const BFF = `${DIR}/issues-positions-bff.openapi.yaml`;
const STORE = `${DIR}/record-store-f022.openapi.yaml`;
const ANSWER_KEY_SCHEMA = `${DIR}/message-library-answer-key.schema.json`;
const DATA_MODEL = "specs/022-issues-positions-and-message/data-model.md";

// The files F-022 reuses or overlays. A path or schema defined here and again in an F-022 file is a duplicate.
const OTHER_BFF_FILES = [
  "specs/006-access-model/contracts/access-bff.openapi.yaml",
  "specs/013-record-screens-framework/contracts/records-bff.openapi.yaml",
  "specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml",
];
const OTHER_STORE_FILES = [
  "specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml",
  "specs/006-access-model/contracts/record-store-access.openapi.yaml",
];

// The 25 operations of the plan, in the order of the contract.
const OPERATION_IDS = [
  "listIssues", "createIssue", "searchIssues", "prefillIssueFromInteraction", "getIssue", "updateIssue", "linkToIssue",
  "listPositions", "createPosition", "searchPositions", "getPosition", "updatePosition", "linkPersonToPosition",
  "namePositionApprover", "listEligibleApprovers", "changePositionOwner", "retirePosition", "discardOpenDraftUnseen",
  "createPositionVersion", "updatePositionVersion", "submitPositionVersion", "approvePositionVersion",
  "returnPositionVersion", "returnPositionVersionToDraft", "discardPositionVersion",
];

const SCALAR_TYPES = ["string", "integer", "number", "boolean"];

/** Every `$ref` string in a parsed document, with the place it was written. */
function referencesIn(node: unknown, place = "#"): Array<{ place: string; reference: string }> {
  if (Array.isArray(node)) return node.flatMap((item, index) => referencesIn(item, `${place}/${index}`));
  if (node === null || typeof node !== "object") return [];
  const found: Array<{ place: string; reference: string }> = [];
  for (const [key, value] of Object.entries(node)) {
    if (key === "$ref" && typeof value === "string") found.push({ place, reference: value });
    else found.push(...referencesIn(value, `${place}/${key}`));
  }
  return found;
}

/**
 * The references of one file that point to nothing (a missing file or pointer). The record-store overlay says it is
 * merged into F-005's file, so a local reference it does not define itself (ClientRequestId, ODataError, Throttled)
 * is looked for in F-005's file; it must be there.
 */
function unresolvedReferences(file: string, mergedInto?: string): string[] {
  return referencesIn(loadContractFile(file)).flatMap(({ place, reference }) => {
    try {
      followRef(file, reference);
      return [];
    } catch {
      if (mergedInto && reference.startsWith("#")) {
        try {
          followRef(mergedInto, reference);
          return [];
        } catch {
          // fall through: not in the overlay and not in the file it is merged into
        }
      }
      return [`${file} ${place}: ${reference}`];
    }
  });
}

/** A reply of an overlay operation: written inline, or a reference into the overlay or the file it is merged into. */
function replyOf(file: string, mergedInto: string, value: unknown): unknown {
  const reference = (value as { $ref?: string } | undefined)?.$ref;
  if (reference === undefined) return value;
  try {
    return followRef(file, reference).node;
  } catch {
    return followRef(mergedInto, reference).node;
  }
}

/** Visits every object in a document with the place it sits at. */
function walk(node: unknown, visit: (object: Json, place: string) => void, place = "#"): void {
  if (Array.isArray(node)) {
    node.forEach((item, index) => walk(item, visit, `${place}/${index}`));
    return;
  }
  if (node === null || typeof node !== "object") return;
  visit(node as Json, place);
  for (const [key, value] of Object.entries(node)) walk(value, visit, `${place}/${key}`);
}

/** The type names a schema declares ("type": "string" or ["string", "null"]). */
function typesOf(schema: Json): string[] {
  const type = schema.type;
  if (typeof type === "string") return [type];
  return Array.isArray(type) ? (type as string[]) : [];
}

/** True for an object that is a schema node, not the `properties` map or a property that happens to be named `type`. */
function isSchemaNode(object: Json): boolean {
  return typesOf(object).length > 0 || "const" in object;
}

function objectSchemasWithoutClosedProperties(file: string): string[] {
  const findings: string[] = [];
  walk(loadContractFile(file), (object, place) => {
    if (typesOf(object).includes("object") && object.additionalProperties !== false) {
      findings.push(`${file} ${place}: object schema without additionalProperties: false`);
    }
  });
  return findings;
}

function scalarFieldsWithoutDataClass(file: string): string[] {
  const findings: string[] = [];
  walk(loadContractFile(file), (object, place) => {
    if (!isSchemaNode(object) || "$ref" in object) return;
    const isScalar = typesOf(object).some((type) => SCALAR_TYPES.includes(type)) || ("const" in object && typesOf(object).length === 0);
    if (isScalar && typeof object["x-data-class"] !== "string") findings.push(`${file} ${place}: scalar without x-data-class`);
  });
  return findings;
}

describe("F-022 T-CTR-01 the contract files parse and every reference resolves", () => {
  it("fr_026 both OpenAPI files parse and every $ref, across files, lands on something", () => {
    expect([...unresolvedReferences(BFF), ...unresolvedReferences(STORE, OTHER_STORE_FILES[0])]).toEqual([]);
  });

  it("fr_026 the answer-key schema compiles with ajv 2020", () => {
    const schema = JSON.parse(readFileSync(ANSWER_KEY_SCHEMA, "utf8")) as object;
    expect(() => new Ajv2020({ strict: false }).compile(schema)).not.toThrow();
  });
});

describe("F-022 T-CTR-01 the BFF contract has exactly the 25 operations, each complete", () => {
  const operations = operationsOf(loadContractFile(BFF));

  it("fr_026 the operation ids are exactly the plan's 25", () => {
    expect(operations.map(({ operation }) => operation.operationId).sort()).toEqual([...OPERATION_IDS].sort());
  });

  it("fr_026 every operation declares 400, 401, 403, 429 and 503, each with F-006's Problem body", () => {
    const findings: string[] = [];
    for (const { method, path, operation } of operations) {
      const responses = dereference(BFF, operation.responses) as Record<string, Json>;
      for (const status of ["400", "401", "403", "429", "503"]) {
        const reply = responses[status];
        if (!reply) {
          findings.push(`${method} ${path} (${operation.operationId}): no ${status}`);
          continue;
        }
        const problem = ((reply.content as Json | undefined)?.["application/problem+json"] as Json | undefined)?.schema as Json | undefined;
        const hasProblemShape = problem !== undefined && (problem.properties as Json | undefined)?.type !== undefined;
        if (!hasProblemShape) findings.push(`${method} ${path} (${operation.operationId}): ${status} is not F-006's Problem body`);
      }
    }
    expect(findings).toEqual([]);
  });

  it("fr_024 every write takes an Idempotency-Key, and every change of an existing record takes If-Match", () => {
    const findings: string[] = [];
    for (const { method, path, operation } of operations) {
      const names = (dereference(BFF, operation.parameters ?? []) as Json[]).map((parameter) => String(parameter.name));
      const name = `${method} ${path} (${operation.operationId})`;
      const isWrite = operation["x-srih-door-kind"] === "write";
      if (isWrite && !names.includes("Idempotency-Key")) findings.push(`${name}: write without Idempotency-Key`);
      if (!isWrite && names.includes("Idempotency-Key")) findings.push(`${name}: read with Idempotency-Key`);
      // A change is a write on an existing row: PATCH, or a POST on a position or version that already exists.
      const changesExistingRow = method === "PATCH" || /^(submit|approve|return|retire|discard|name|change)/.test(String(operation.operationId));
      if (changesExistingRow && !names.includes("If-Match")) findings.push(`${name}: change without If-Match`);
    }
    expect(findings).toEqual([]);
  });

  it("fr_026 every object schema refuses undeclared properties", () => {
    expect(objectSchemasWithoutClosedProperties(BFF)).toEqual([]);
  });

  it("fr_026 every scalar field has x-data-class", () => {
    expect(scalarFieldsWithoutDataClass(BFF)).toEqual([]);
  });
});

describe("F-022 T-CTR-01 the record-store overlay holds the three actions, each complete", () => {
  const operations = operationsOf(loadContractFile(STORE));

  it("fr_026 there are exactly three bound actions", () => {
    expect(operations.map(({ operation }) => operation.operationId).sort()).toEqual(
      ["changePositionState", "discardOpenDraft", "positionOpenVersionState"],
    );
  });

  it("fr_026 each action declares 400, 403, 404, 409, 412, 429 and 503 with a schema, except where a status is not reachable", () => {
    // positionOpenVersionState changes nothing, so it has no 409 or 412 (data-model 6): it is held to the other five.
    const findings: string[] = [];
    for (const { path, operation } of operations) {
      const responses = (operation.responses ?? {}) as Record<string, Json>;
      const required = operation.operationId === "positionOpenVersionState"
        ? ["400", "403", "404", "429", "503"]
        : ["400", "403", "404", "409", "412", "429", "503"];
      for (const status of required) {
        if (!responses[status]) {
          findings.push(`${path} (${operation.operationId}): no ${status}`);
          continue;
        }
        const reply = replyOf(STORE, OTHER_STORE_FILES[0], responses[status]);
        if (!JSON.stringify(reply).includes("\"schema\"")) findings.push(`${path} (${operation.operationId}): ${status} has no schema`);
      }
    }
    expect(findings).toEqual([]);
  });

  it("fr_026 the 409 reasons are exactly the 15 of data-model section 6", () => {
    const store = loadContractFile(STORE);
    const dataModel = readFileSync(DATA_MODEL, "utf8");
    const reasons = store["x-srih-refusal-reasons"] as string[];
    expect(reasons).toHaveLength(15);
    // Each reason must be written in the data model section 6, so the two documents cannot drift apart.
    const section6 = dataModel.slice(dataModel.indexOf("## 6"));
    expect(reasons.filter((reason) => !section6.includes(reason))).toEqual([]);
    const refusedError = ((store.components as Json).schemas as Json).RefusedError as Json;
    const error = (refusedError.properties as Json).error as Json;
    const pattern = String(((error.properties as Json).message as Json).pattern);
    expect(reasons.filter((reason) => !pattern.includes(reason))).toEqual([]);
  });

  it("fr_026 every object schema refuses undeclared properties, and every scalar has x-data-class", () => {
    expect([...objectSchemasWithoutClosedProperties(STORE), ...scalarFieldsWithoutDataClass(STORE)]).toEqual([]);
  });
});

describe("F-022 T-CTR-01 nothing is defined twice across F-005, F-006, F-013, F-014 and F-022", () => {
  /** Paths and non-reference schema names a file defines itself. */
  function definitionsOf(file: string): { paths: string[]; schemas: string[] } {
    const document = loadContractFile(file);
    const schemas = Object.entries(((document.components as Json | undefined)?.schemas ?? {}) as Record<string, Json>)
      .filter(([, schema]) => !("$ref" in schema))
      .map(([name]) => name);
    return { paths: Object.keys((document.paths ?? {}) as Json), schemas };
  }

  function duplicates(file: string, others: string[]): string[] {
    const mine = definitionsOf(file);
    return others.flatMap((other) => {
      const theirs = definitionsOf(other);
      return [
        ...mine.paths.filter((path) => theirs.paths.includes(path)).map((path) => `${file} and ${other} both define path ${path}`),
        ...mine.schemas.filter((name) => theirs.schemas.includes(name)).map((name) => `${file} and ${other} both define schema ${name}`),
      ];
    });
  }

  it("fr_026 the BFF contract reuses the earlier BFF files by reference", () => {
    expect(duplicates(BFF, OTHER_BFF_FILES)).toEqual([]);
  });

  it("fr_026 the store overlay does not repeat F-005's file or F-006's overlay", () => {
    expect(duplicates(STORE, OTHER_STORE_FILES)).toEqual([]);
  });
});
