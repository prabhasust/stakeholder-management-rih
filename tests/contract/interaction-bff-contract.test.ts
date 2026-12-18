// T001 (TS-01; FR-029, SC-012): the interaction contract is parsed, and its references into F-006's, F-013's and
// F-014's files followed, before any code is written against it (constitution P5, plan P5). Each failure names the
// reference, the operation or the schema at fault, so the fix in T002 can go straight to it. It also holds the three
// G3 items that change this contract: the accepted forms of a source reference (item 1), https-only openUrl (item 2)
// and the 400 on refuseHardDelete (item 4). Spectral is not installed (F-008 OD-4); like F-014's contract test this is
// a Vitest test over the parsed YAML.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dereference, followRef, loadContractFile, operationsOf, resolveIn, type Json } from "../helpers/openapi-refs";

const INTERACTION_CONTRACT = "specs/016-interaction-history/contracts/interaction-bff.openapi.yaml";
const ANSWER_KEY_SCHEMA = "specs/016-interaction-history/contracts/interaction-answer-key.schema.json";
const F006_FILE = /006-access-model\/contracts\/access-bff\.openapi\.yaml$/;

/** The 12 operations plan.md names, and the one read CR-F016-07 added. */
const READ_OPERATIONS = ["getTimeline", "getTimelineFilterChoices", "getInteraction", "listRemovedInteractions", "listSourceDocuments", "getInteractionSource", "listInteractionTypes"];
const WRITE_OPERATIONS = ["createInteraction", "updateInteraction", "refuseHardDelete", "confirmInteraction", "removeInteraction", "restoreInteraction"];
/** Writes that change an interaction already read, so they carry the version read in If-Match. */
const CHANGE_OPERATIONS = ["updateInteraction", "confirmInteraction", "removeInteraction", "restoreInteraction"];
const HARD_DELETE = "refuseHardDelete";
/** Writes that save something (refuseHardDelete saves nothing, so it takes no Idempotency-Key). */
const SAVING_OPERATIONS = WRITE_OPERATIONS.filter((id) => id !== HARD_DELETE);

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

/** The references of the contract that land on nothing, each with the reason. */
function unresolvedReferences(): string[] {
  return referencesIn(loadContractFile(INTERACTION_CONTRACT)).flatMap((reference) => {
    try {
      followRef(INTERACTION_CONTRACT, reference);
      return [];
    } catch (error) {
      return [`${reference}: ${(error as Error).message}`];
    }
  });
}

function interactionOperations(): Array<{ method: string; path: string; operation: Json }> {
  return operationsOf(loadContractFile(INTERACTION_CONTRACT));
}

function idOf(operation: Json): string {
  return String(operation.operationId);
}

/** The names of the parameters an operation takes, with references followed. */
function parameterNamesOf(operation: Json): string[] {
  return ((operation.parameters ?? []) as unknown[]).map((raw) => String((resolveIn(INTERACTION_CONTRACT, raw).node as Json).name));
}

/** Whether a response, once its reference is followed, is problem+json with F-006's shared Problem. */
function carriesF006Problem(raw: unknown): boolean {
  const landing = resolveIn(INTERACTION_CONTRACT, raw);
  const schema = ((landing.node as Json).content as Record<string, Json> | undefined)?.["application/problem+json"]?.schema as { $ref?: string } | undefined;
  if (typeof schema?.$ref !== "string") return false;
  const problem = followRef(landing.file, schema.$ref);
  return F006_FILE.test(problem.file) && problem.pointer === "/components/schemas/Problem";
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

function schemaNamed(name: string): Json {
  return followRef(INTERACTION_CONTRACT, `#/components/schemas/${name}`).node as Json;
}

function compilerFor2020(): Ajv2020 {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  return ajv;
}

describe("TS-01 the interaction contract parses with F-006's, F-013's and F-014's references followed", () => {
  it("fr_029 is OpenAPI 3.1 and every reference, inside the file or into another feature's, lands on something", () => {
    expect(loadContractFile(INTERACTION_CONTRACT).openapi).toBe("3.1.0");
    expect(unresolvedReferences()).toEqual([]);
  });

  // F-015's CR-F015-01 (interaction contract 1.1.0) adds references to F-015's lens parameters and RoleLensChoice.
  it("fr_029 the cross-file references land in F-006's, F-013's, F-014's and (from 1.1.0, CR-F015-01) F-015's contracts", () => {
    const crossFile = referencesIn(loadContractFile(INTERACTION_CONTRACT)).filter((reference) => !reference.startsWith("#"));
    const landedIn = new Set(crossFile.map((reference) => followRef(INTERACTION_CONTRACT, reference).file.replace(/^.*\/specs\//, "specs/")));
    expect([...landedIn].sort()).toEqual([
      "specs/006-access-model/contracts/access-bff.openapi.yaml",
      "specs/013-record-screens-framework/contracts/records-bff.openapi.yaml",
      "specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml",
      "specs/015-role-lens/contracts/role-lens-bff.openapi.yaml",
    ]);
  });

  it("fr_029 declares exactly the 12 operations of plan.md and CR-F016-07's one, 7 read and 6 write", () => {
    const operations = interactionOperations();
    const reads = operations.filter(({ operation }) => operation["x-srih-door-kind"] === "read").map(({ operation }) => idOf(operation));
    const writes = operations.filter(({ operation }) => operation["x-srih-door-kind"] === "write").map(({ operation }) => idOf(operation));
    expect(operations).toHaveLength(13);
    expect([...reads].sort()).toEqual([...READ_OPERATIONS].sort());
    expect([...writes].sort()).toEqual([...WRITE_OPERATIONS].sort());
  });

  it("fr_029 every object schema, in components and in every request and response, refuses undeclared properties", () => {
    const schemas = (loadContractFile(INTERACTION_CONTRACT).components as Record<string, Json>).schemas;
    const findings = Object.entries(schemas).flatMap(([name, schema]) => openObjectSchemas(dereference(INTERACTION_CONTRACT, schema), `schema ${name}`));
    for (const { operation } of interactionOperations()) {
      findings.push(...openObjectSchemas(dereference(INTERACTION_CONTRACT, operation.requestBody ?? null), `${idOf(operation)} request body`));
      findings.push(...openObjectSchemas(dereference(INTERACTION_CONTRACT, operation.responses), `${idOf(operation)} responses`));
    }
    expect(findings).toEqual([]);
  });

  // ASSUMPTION: refuseHardDelete decides nothing and reads no store, so it declares neither 404 (it is 403 for any
  // signed-in user, whatever the id) nor 503. Every other operation declares the full list.
  it("fr_029 every operation declares 400, 401, 403, 429 and 503, and 404 where the path has an id, each with F-006's Problem body", () => {
    const findings = interactionOperations().flatMap(({ path, operation }) => {
      const id = idOf(operation);
      const responses = (operation.responses ?? {}) as Record<string, unknown>;
      const required = ["400", "401", "403", "429"];
      if (id !== HARD_DELETE) required.push("503");
      if (path.includes("{id}") && id !== HARD_DELETE) required.push("404");
      return required.flatMap((status) => {
        if (responses[status] === undefined) return [`${id} declares no ${status}`];
        return carriesF006Problem(responses[status]) ? [] : [`${id} ${status} is not F-006's Problem`];
      });
    });
    expect(findings).toEqual([]);
  });

  it("fr_029 every other error status an operation declares also carries F-006's Problem body", () => {
    const findings = interactionOperations().flatMap(({ operation }) =>
      Object.entries((operation.responses ?? {}) as Record<string, unknown>)
        .filter(([status]) => /^[45]/.test(status))
        .filter(([, raw]) => !carriesF006Problem(raw))
        .map(([status]) => `${idOf(operation)} ${status} is not F-006's Problem`),
    );
    expect(findings).toEqual([]);
  });

  it("fr_029 every write that saves takes Idempotency-Key, every change of a read interaction takes If-Match, and reads take neither", () => {
    const findings: string[] = [];
    for (const { operation } of interactionOperations()) {
      const id = idOf(operation);
      const names = parameterNamesOf(operation);
      if (SAVING_OPERATIONS.includes(id) && !names.includes("Idempotency-Key")) findings.push(`${id} takes no Idempotency-Key`);
      if (CHANGE_OPERATIONS.includes(id) && !names.includes("If-Match")) findings.push(`${id} takes no If-Match`);
      if (READ_OPERATIONS.includes(id) && (names.includes("Idempotency-Key") || names.includes("If-Match"))) findings.push(`${id} is a read door that takes a write header`);
    }
    expect(findings).toEqual([]);
  });

  // ASSUMPTION: "no DELETE path declares any status but 400 and 403" means no success, 404, 412 or 503 (it saves and
  // finds nothing); 401 and 429 are the shared sign-in and throttle answers every door gives.
  it("fr_014 the DELETE path declares no success and no status but 400, 401, 403 and 429", () => {
    const deletes = interactionOperations().filter(({ method }) => method === "DELETE");
    expect(deletes.map(({ operation }) => idOf(operation))).toEqual([HARD_DELETE]);
    for (const { operation } of deletes) {
      expect(Object.keys(operation.responses as Json).sort()).toEqual(["400", "401", "403", "429"]);
    }
  });

  it("fr_029 G3 item 4: refuseHardDelete declares 400", () => {
    const hardDelete = interactionOperations().find(({ operation }) => idOf(operation) === HARD_DELETE);
    expect((hardDelete?.operation.responses as Json | undefined)?.["400"]).toBeDefined();
  });

  it("fr_023 G3 item 1: SourceInput.reference declares a pattern for a message or event id or an Outlook web link", () => {
    const reference = (schemaNamed("SourceInput").properties as Record<string, Json>).reference;
    expect(typeof reference.pattern).toBe("string");
    const accepts = new RegExp(String(reference.pattern));
    expect(accepts.test("AAMkAGI2THVSAAA=")).toBe(true);
    expect(accepts.test("https://outlook.office.com/mail/id/AAMkAGI2THVSAAA%3D")).toBe(true);
    expect(accepts.test("../../users/other/messages/1")).toBe(false);
    expect(accepts.test("AAMk/../other")).toBe(false);
    expect(accepts.test("http://example.org/mail")).toBe(false);
  });

  // F-024 CR-F024-06 widens G3 item 2 by one form only: a document source's hub page `/documents/...`.
  it("fr_023 G3 item 2: SourceView.openUrl declares an https address or the hub document page, nothing else", () => {
    const openUrl = (schemaNamed("SourceView").properties as Record<string, Json>).openUrl;
    expect(openUrl.pattern).toBe("^(https://|/documents/)");
  });

  it("fr_029 every schema of the contract compiles with ajv 2020 once references are followed", () => {
    const ajv = compilerFor2020();
    const schemas = (loadContractFile(INTERACTION_CONTRACT).components as Record<string, Json>).schemas;
    const failures = Object.keys(schemas).flatMap((name) => {
      try {
        ajv.compile(dereference(INTERACTION_CONTRACT, schemas[name]) as Json);
        return [];
      } catch (error) {
        return [`${name}: ${(error as Error).message}`];
      }
    });
    expect(failures).toEqual([]);
  });

  it("fr_029 a timeline query with an undeclared property is refused by the compiled schema", () => {
    const validate = compilerFor2020().compile(dereference(INTERACTION_CONTRACT, schemaNamed("TimelineQuery")) as Json);
    const valid = { recordType: "person", recordId: "00000000-0000-4000-8000-000000000001" };
    expect(validate(valid)).toBe(true);
    expect(validate({ ...valid, scope: "network" })).toBe(false);
  });

  it("fr_032 the interaction answer-key schema compiles under JSON Schema 2020", () => {
    const schema = JSON.parse(readFileSync(ANSWER_KEY_SCHEMA, "utf8")) as Json;
    expect(schema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
    expect(() => compilerFor2020().compile(schema)).not.toThrow();
  });
});
