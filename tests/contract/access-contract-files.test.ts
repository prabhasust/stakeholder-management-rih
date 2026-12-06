// T005 (T-ROLE-02 contract part; FR-003, FR-012, FR-017, FR-033): the six contract files of F-006 load, the BFF
// contract refuses undeclared properties, and the record store overlay merges into F-005's slice cleanly.
// Shared components (ODataError, ClientRequestId, Throttled) come from F-005's file; the overlay does not restate
// them (convergence feedback 1 follow-up), so the merged document must use F-005's and define nothing twice.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { loadAccessContracts, loadContract, RECORD_STORE_CONTRACT_PATH } from "../../connectors/record-store/contract";

const CONTRACTS = "specs/006-access-model/contracts";
const BFF_CONTRACT = `${CONTRACTS}/access-bff.openapi.yaml`;
const OVERLAY_CONTRACT = `${CONTRACTS}/record-store-access.openapi.yaml`;
const COMPONENT_SECTIONS = ["schemas", "parameters", "responses", "headers", "securitySchemes"] as const;

type Json = Record<string, unknown>;

function readYaml(path: string): Json {
  return parse(readFileSync(path, "utf8")) as Json;
}

function readJson(path: string): Json {
  return JSON.parse(readFileSync(path, "utf8")) as Json;
}

function operationIdsOf(document: Json): string[] {
  const paths = Object.values(document.paths as Record<string, Json>);
  return paths.flatMap((pathItem) => Object.values(pathItem).map((operation) => (operation as Json | undefined)?.operationId)).filter((id): id is string => typeof id === "string");
}

function componentNamesOf(document: Json, section: string): string[] {
  return Object.keys(((document.components as Json)[section] ?? {}) as Json);
}

function namesInBoth(first: string[], second: string[]): string[] {
  return first.filter((name) => second.includes(name));
}

/** Every `$ref` string anywhere in a document. */
function referencesIn(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((item) => referencesIn(item, found));
  else if (typeof value === "object" && value !== null) {
    for (const [key, inner] of Object.entries(value)) {
      if (key === "$ref" && typeof inner === "string") found.push(inner);
      else referencesIn(inner, found);
    }
  }
  return found;
}

function resolves(document: Json, reference: string): boolean {
  if (!reference.startsWith("#/")) return false;
  let node: unknown = document;
  for (const step of reference.slice(2).split("/")) node = (node as Json | undefined)?.[step];
  return node !== undefined;
}

describe("T-ROLE-02 the six contract files of F-006 load", () => {
  it("fr_003 the BFF contract loads with F-005's loadContract", () => {
    expect(loadContract(BFF_CONTRACT).schemaNames).toContain("MyAccess");
  });

  it("fr_017 the record store overlay loads through the merge into F-005's slice", () => {
    expect(loadAccessContracts().schemaNames).toEqual(expect.arrayContaining(["AccessLogEntryCreate", "AccessLogEntryRow", "Record"]));
  });

  it.each(["access-settings.schema.json", "access-answer-key.schema.json"])("fr_012 %s compiles with ajv", (file) => {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    expect(() => ajv.compile(readJson(`${CONTRACTS}/${file}`))).not.toThrow();
  });

  it("fr_033 role-identifiers.json parses and holds a role list", () => {
    expect(Array.isArray(readJson(`${CONTRACTS}/role-identifiers.json`).roles)).toBe(true);
  });
});

describe("the BFF contract refuses undeclared properties (FR-003)", () => {
  const contract = loadContract(BFF_CONTRACT);

  it("fr_003 a reply with an undeclared property is refused, the same reply without it is accepted", () => {
    const reply = { roles: ["engager"], areas: ["home"], actions: { business: ["view"] } };
    expect(contract.validate("MyAccess", reply)).toEqual([]);
    expect(contract.validate("MyAccess", { ...reply, scopes: ["network"] })).not.toEqual([]);
  });

  it("fr_003 a request body with an undeclared property is refused", () => {
    expect(contract.validate("SettingChange", { value: ["general"] })).toEqual([]);
    expect(contract.validate("SettingChange", { value: ["general"], role: "hub_administrator" })).not.toEqual([]);
  });
});

describe("the overlay merges into F-005's record store slice (FR-017)", () => {
  const base = readYaml(RECORD_STORE_CONTRACT_PATH);
  const overlay = readYaml(OVERLAY_CONTRACT);

  it("fr_017 no path or operation id is defined twice", () => {
    expect(namesInBoth(Object.keys(base.paths as Json), Object.keys(overlay.paths as Json))).toEqual([]);
    expect(namesInBoth(operationIdsOf(base), operationIdsOf(overlay))).toEqual([]);
  });

  it.each(COMPONENT_SECTIONS)("fr_017 no %s name is defined twice", (section) => {
    expect(namesInBoth(componentNamesOf(base, section), componentNamesOf(overlay, section))).toEqual([]);
  });

  it("fr_017 every $ref in the merged document resolves", () => {
    const merged = loadAccessContracts().document as unknown as Json;
    const unresolved = referencesIn(merged).filter((reference) => !resolves(merged, reference));
    expect(unresolved).toEqual([]);
  });

  it("fr_017 the merged ODataError, ClientRequestId and Throttled are F-005's", () => {
    const merged = loadAccessContracts().document.components as Record<string, Json>;
    const baseComponents = base.components as Record<string, Json>;
    expect(merged.schemas.ODataError).toEqual(baseComponents.schemas.ODataError);
    expect(merged.parameters.ClientRequestId).toEqual(baseComponents.parameters.ClientRequestId);
    expect(merged.responses.Throttled).toEqual(baseComponents.responses.Throttled);
  });

  it("fr_017 the merged contract checks an access log entry and refuses an undeclared column", () => {
    const contract = loadAccessContracts();
    const entry = {
      srih_accesslogentryid: "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b11", srih_requestid: "req-1",
      srih_actinguser: "unknown", srih_action: "read", srih_outcome: "refused", srih_receipt: "role",
    };
    expect(contract.validate("AccessLogEntryCreate", entry)).toEqual([]);
    expect(contract.validate("AccessLogEntryCreate", { ...entry, createdon: "2026-12-03T00:00:00Z" })).not.toEqual([]);
  });
});

describe("T-ROLE-02 the nine role identifiers are one list everywhere (FR-033)", () => {
  const FR_033_ROLES = [
    "engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive",
    "hub_administrator", "compliance_reviewer", "support_admin",
  ];
  const listed = (readJson(`${CONTRACTS}/role-identifiers.json`).roles as Array<{ id: string }>).map((role) => role.id);

  it("fr_033 role-identifiers.json holds exactly the nine identifiers of FR-033", () => {
    expect([...listed].sort()).toEqual([...FR_033_ROLES].sort());
  });

  it("fr_033 the settings schema's RoleId enum equals role-identifiers.json", () => {
    const settings = readJson(`${CONTRACTS}/access-settings.schema.json`) as { $defs: { roleId: { enum: string[] } } };
    expect([...settings.$defs.roleId.enum].sort()).toEqual([...listed].sort());
  });

  it("fr_033 the answer key schema's role enum equals role-identifiers.json", () => {
    const answerKey = readJson(`${CONTRACTS}/access-answer-key.schema.json`) as {
      $defs: { SeededHubUser: { properties: { roles: { items: { enum: string[] } } } } };
    };
    expect([...answerKey.$defs.SeededHubUser.properties.roles.items.enum].sort()).toEqual([...listed].sort());
  });
});
