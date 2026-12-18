// T001 (TS-01; FR-028, FR-002): the register contract is parsed, and its references into F-006's and F-013's files
// followed, before any code is written against it (constitution P5, plan P5). The contract was approved after being
// checked by reading only, so this is the first machine check of it. Each failure names the reference, the operation
// or the schema at fault, so the fix in T002 can go straight to it. Spectral is not installed (F-008 OD-4); these
// checks run as a Vitest test over the parsed YAML, as F-013's contract test does.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dereference, followRef, loadContractFile, operationsOf, resolveIn, type Json } from "../helpers/openapi-refs";

const REGISTER_CONTRACT = "specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml";
const ANSWER_KEY_SCHEMA = "specs/014-stakeholder-register-and-organisation/contracts/register-answer-key.schema.json";
const F006_FILE = /006-access-model\/contracts\/access-bff\.openapi\.yaml$/;

/** The 19 operations plan.md names: 8 read doors and 11 write doors (ADR-F014-01). */
const READ_OPERATIONS = [
  "listStakeholders", "searchStakeholders", "getPersonRecord", "getOrganisationRecord", "getOrganisationTree",
  "listOrganisationPeople", "checkDuplicates", "listReferenceValues",
  // F-051 CR-F051-04: the count read for Home's charts.
  "countsByOrganisationType",
];
const WRITE_OPERATIONS = [
  "createPerson", "updatePerson", "createOrganisation", "updateOrganisation", "archiveStakeholder",
  "confirmStakeholder", "changePrimaryOwner", "addSecondaryOwner", "endSecondaryOwner", "addReferenceValue",
  "changeReferenceValue", "reorderReferenceValues", // F-034 CR-06 adds the reorder door
];
/**
 * The writes that change a record already read, so they carry the version read in If-Match (FR-010). Creates have
 * no version yet; addSecondaryOwner writes a new assignment only, and the contract says it takes no If-Match.
 */
const CHANGE_OPERATIONS = [
  "updatePerson", "updateOrganisation", "archiveStakeholder", "confirmStakeholder", "changePrimaryOwner",
  "endSecondaryOwner", "changeReferenceValue",
];
const ERROR_STATUSES_EVERY_OPERATION_DECLARES = ["400", "401", "403", "429", "503"];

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
  return referencesIn(loadContractFile(REGISTER_CONTRACT)).flatMap((reference) => {
    try {
      followRef(REGISTER_CONTRACT, reference);
      return [];
    } catch (error) {
      return [`${reference}: ${(error as Error).message}`];
    }
  });
}

function registerOperations(): Array<{ method: string; path: string; operation: Json }> {
  return operationsOf(loadContractFile(REGISTER_CONTRACT));
}

/** The names of the parameters an operation takes, with references followed. */
function parameterNamesOf(operation: Json): string[] {
  return ((operation.parameters ?? []) as unknown[]).map((raw) => String((resolveIn(REGISTER_CONTRACT, raw).node as Json).name));
}

/** Whether a response, once its reference is followed, is problem+json with F-006's shared Problem. */
function carriesF006Problem(raw: unknown): boolean {
  const landing = resolveIn(REGISTER_CONTRACT, raw);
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

function compilerFor2020(): Ajv2020 {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  return ajv;
}

describe("TS-01 the register contract parses with F-006's and F-013's references followed", () => {
  it("fr_028 is OpenAPI 3.1 and every reference, inside the file or into another feature's, lands on something", () => {
    expect(loadContractFile(REGISTER_CONTRACT).openapi).toBe("3.1.0");
    expect(unresolvedReferences()).toEqual([]);
  });

  it("fr_028 the cross-file references land in F-006's access contract and F-013's records contract", () => {
    const crossFile = referencesIn(loadContractFile(REGISTER_CONTRACT)).filter((reference) => !reference.startsWith("#"));
    const landedIn = new Set(crossFile.map((reference) => followRef(REGISTER_CONTRACT, reference).file.replace(/^.*\/specs\//, "specs/")));
    expect([...landedIn].sort()).toEqual([
      "specs/006-access-model/contracts/access-bff.openapi.yaml",
      "specs/013-record-screens-framework/contracts/records-bff.openapi.yaml",
      // CR-F050-03: trust and the view parameter are defined once, in F-050's file.
      "specs/050-design-system-and-modern/contracts/trust-facts.openapi.yaml",
    ]);
  });

  it("fr_002 declares exactly the 21 operations (F-051 adds one read, F-034 one write), 9 read and 12 write, and no history path", () => {
    const operations = registerOperations();
    const reads = operations.filter(({ operation }) => operation["x-srih-door-kind"] === "read").map(({ operation }) => operation.operationId);
    const writes = operations.filter(({ operation }) => operation["x-srih-door-kind"] === "write").map(({ operation }) => operation.operationId);
    expect(operations).toHaveLength(21);
    expect([...reads].sort()).toEqual([...READ_OPERATIONS].sort());
    expect([...writes].sort()).toEqual([...WRITE_OPERATIONS].sort());
    expect(operations.map(({ path }) => path).filter((path) => path.includes("/history"))).toEqual([]);
  });

  it("fr_028 every object schema, in components and in every request and response, refuses undeclared properties", () => {
    const document = loadContractFile(REGISTER_CONTRACT);
    const schemas = (document.components as Record<string, Json>).schemas;
    const findings = Object.entries(schemas).flatMap(([name, schema]) => openObjectSchemas(dereference(REGISTER_CONTRACT, schema), `schema ${name}`));
    for (const { operation } of registerOperations()) {
      const id = String(operation.operationId);
      findings.push(...openObjectSchemas(dereference(REGISTER_CONTRACT, operation.requestBody ?? null), `${id} request body`));
      findings.push(...openObjectSchemas(dereference(REGISTER_CONTRACT, operation.responses), `${id} responses`));
    }
    expect(findings).toEqual([]);
  });

  it("fr_028 every operation declares 400, 401, 403, 429 and 503, each with F-006's Problem body", () => {
    const findings = registerOperations().flatMap(({ operation }) => {
      const responses = (operation.responses ?? {}) as Record<string, unknown>;
      return ERROR_STATUSES_EVERY_OPERATION_DECLARES.flatMap((status) => {
        if (responses[status] === undefined) return [`${String(operation.operationId)} declares no ${status}`];
        return carriesF006Problem(responses[status]) ? [] : [`${String(operation.operationId)} ${status} is not F-006's Problem`];
      });
    });
    expect(findings).toEqual([]);
  });

  it("fr_028 every other error status an operation declares also carries F-006's Problem body", () => {
    const findings = registerOperations().flatMap(({ operation }) =>
      Object.entries((operation.responses ?? {}) as Record<string, unknown>)
        .filter(([status]) => /^[45]/.test(status))
        .filter(([, raw]) => !carriesF006Problem(raw))
        .map(([status]) => `${String(operation.operationId)} ${status} is not F-006's Problem`),
    );
    expect(findings).toEqual([]);
  });

  it("fr_010 every write takes Idempotency-Key, and every change of a record already read takes If-Match", () => {
    const operations = registerOperations();
    const findings: string[] = [];
    for (const { operation } of operations) {
      const id = String(operation.operationId);
      const names = parameterNamesOf(operation);
      if (WRITE_OPERATIONS.includes(id) && !names.includes("Idempotency-Key")) findings.push(`${id} takes no Idempotency-Key`);
      if (CHANGE_OPERATIONS.includes(id) && !names.includes("If-Match")) findings.push(`${id} takes no If-Match`);
      if (READ_OPERATIONS.includes(id) && names.includes("Idempotency-Key")) findings.push(`${id} is a read door that takes an Idempotency-Key`);
    }
    expect(findings).toEqual([]);
  });

  it("fr_028 every schema of the contract compiles with ajv 2020 once references are followed", () => {
    const ajv = compilerFor2020();
    const schemas = (loadContractFile(REGISTER_CONTRACT).components as Record<string, Json>).schemas;
    const failures = Object.keys(schemas).flatMap((name) => {
      try {
        ajv.compile(dereference(REGISTER_CONTRACT, schemas[name]) as Json);
        return [];
      } catch (error) {
        return [`${name}: ${(error as Error).message}`];
      }
    });
    expect(failures).toEqual([]);
  });

  it("fr_028 a person card with an undeclared property is refused by the compiled schema", () => {
    const card = dereference(REGISTER_CONTRACT, followRef(REGISTER_CONTRACT, "#/components/schemas/StakeholderCard").node) as Json;
    const validate = compilerFor2020().compile(card);
    const valid = {
      id: "00000000-0000-4000-8000-000000000001", kind: "person", displayName: "Example Person", organisation: null,
      lastContact: null, primaryOwner: null, sensitivity: "general", archived: false, unverified: false,
      // CR-F025-03 part A (register contract 1.2.0): every card carries relationshipStatus and maskedFields.
      relationshipStatus: "steady", maskedFields: [],
      // CR-F050-03: every card carries trust.
      trust: { whoCanSee: "Only people with access to these records can see this.", source: "hub", sourceLink: null, checked: "entered", unverified: false, aiSuggestedFields: [] },
    };
    expect(validate(valid)).toBe(true);
    expect(validate({ ...valid, scope: "network" })).toBe(false);
  });

  it("fr_028 the recursive tree schema is checked at every depth: an undeclared property on a grandchild is refused", () => {
    const tree = dereference(REGISTER_CONTRACT, followRef(REGISTER_CONTRACT, "#/components/schemas/TreeView").node) as Json;
    const validate = compilerFor2020().compile(tree);
    const node = (id: string, children: unknown[] = []): Json => ({ id, name: "Example Unit", children });
    const ids = ["00000000-0000-4000-8000-000000000001", "00000000-0000-4000-8000-000000000002", "00000000-0000-4000-8000-000000000003"];
    const valid = { focus: ids[0], truncated: false, ancestors: [], descendants: node(ids[0], [node(ids[1], [node(ids[2])])]) };
    expect(validate(valid)).toBe(true);
    const grandchildWithDepth = { ...node(ids[2]), depth: 3 };
    expect(validate({ ...valid, descendants: node(ids[0], [node(ids[1], [grandchildWithDepth])]) })).toBe(false);
  });

  it("fr_031 the register answer-key schema compiles under JSON Schema 2020", () => {
    const schema = JSON.parse(readFileSync(ANSWER_KEY_SCHEMA, "utf8")) as Json;
    expect(schema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
    expect(() => compilerFor2020().compile(schema)).not.toThrow();
  });
});
