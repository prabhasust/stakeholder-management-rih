// T002 (T-CTRD-02; FR-024, DEC-F029-08): the F-029 contract file parses, every `$ref` in it resolves, it declares the
// paths it should, every error response carries a body, and no object schema accepts undeclared properties.
// Spectral is not run here (a person runs it; see implementation-notes.md, T034).
import { describe, expect, it } from "vitest";
import { dereference, loadContractFile, operationsOf, type Json } from "../../helpers/openapi-refs";

const CONTRACT = "specs/029-assistant-interface-for-other/contracts/assistant-interface.openapi.yaml";

// The two health routes are the BFF's own (F-013). The contract lists them through `listOperations` and does not
// define them, so they are not paths of this file.
const EXPECTED_PATHS = ["/api/v1/assistant-interface/operations", "/api/v1/assistant-interface/questions"];

function objectSchemasIn(node: unknown, found: Json[] = []): Json[] {
  if (Array.isArray(node)) node.forEach((item) => objectSchemasIn(item, found));
  else if (node !== null && typeof node === "object") {
    const schema = node as Json;
    if (schema.type === "object" && typeof schema.properties === "object") found.push(schema);
    Object.values(schema).forEach((inner) => objectSchemasIn(inner, found));
  }
  return found;
}

describe("assistant interface contract file (T-CTRD-02)", () => {
  const document = loadContractFile(CONTRACT);

  it("declares exactly the interface paths", () => {
    expect(Object.keys(document.paths as Json).sort()).toEqual(EXPECTED_PATHS);
  });

  it("resolves every $ref, in every operation and component", () => {
    // dereference throws, naming the reference, when one points to nothing.
    expect(() => dereference(CONTRACT, document)).not.toThrow();
  });

  it("gives every error response a body", () => {
    const resolved = dereference(CONTRACT, document) as Json;
    const operations = operationsOf(resolved);
    expect(operations.length).toBeGreaterThan(0);
    for (const { method, path, operation } of operations) {
      for (const [status, response] of Object.entries(operation.responses as Json)) {
        if (Number(status) < 400) continue;
        const content = (response as Json).content as Json | undefined;
        expect(content, `${method} ${path} ${status} has no body`).toBeDefined();
        expect(Object.keys(content ?? {}).length, `${method} ${path} ${status} has no media type`).toBeGreaterThan(0);
      }
    }
  });

  it("refuses undeclared properties on every object schema", () => {
    const schemas = objectSchemasIn(dereference(CONTRACT, document));
    expect(schemas.length).toBeGreaterThan(0);
    for (const schema of schemas) {
      expect(schema.additionalProperties, `object schema with properties ${Object.keys(schema.properties as Json).join(", ")}`).toBe(false);
    }
  });
});

// The files of other features that F-029 changes (T004, T005) must still parse, and say what the change requests say.
describe("changed files of other features (T-CTRD-02)", () => {
  it("environment profile schema 1.5.0 parses, resolves every $ref, and allows 1.5.0", () => {
    const path = "specs/010-web-app-shell/contracts/environment-profile.schema.json";
    const schema = loadContractFile(path);
    expect(() => dereference(path, schema)).not.toThrow();
    expect((schema.properties as Json).schemaVersion).toMatchObject({ enum: expect.arrayContaining(["1.4.0", "1.5.0"]) });
    expect(((schema.properties as Json).identity as Json).properties).toHaveProperty("hubClientIds");
    expect(schema.properties).toHaveProperty("assistantInterface");
  });

  it("identity mock contract 1.3.0 parses, resolves every $ref, and declares clientId and omitClient", () => {
    const path = "specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml";
    const document = loadContractFile(path);
    expect((document.info as Json).version).toBe("1.3.0");
    expect(() => dereference(path, document)).not.toThrow();
    const request = ((document.components as Json).schemas as Json).TestTokenRequest as Json;
    expect(Object.keys(request.properties as Json)).toEqual(expect.arrayContaining(["clientApp", "clientId", "omitClient"]));
  });
});
