// F-041 T002, T-CTR-00 (FR-016, NFR-003, SIM-CON-03): the three OpenAPI files and the seed profile load and compile.
// Regression guard: they were true when written, so the second test shows the check is not blind.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";

const CONTRACTS = "specs/041-saas-product-connector/contracts";
const OPENAPI_FILES = ["saas-product.openapi.yaml", "saas-webhook.openapi.yaml", "saas-bff.openapi.yaml"];

/** Loads a contract and checks a value against every schema, which makes every `$ref` resolve. */
function loadEverySchema(path: string): number {
  const contract = loadOpenApiContract(path);
  for (const schemaName of contract.schemaNames) contract.validate(schemaName, {});
  return contract.schemaNames.length;
}

describe("T-CTR-00 the F-041 contract files", () => {
  it.each(OPENAPI_FILES)("loads %s and compiles its schemas", (fileName) => {
    expect(loadEverySchema(`${CONTRACTS}/${fileName}`)).toBeGreaterThan(0);
  });

  it("is not blind: a broken $ref in a copy fails", () => {
    const folder = mkdtempSync(join(tmpdir(), "saas-contract-"));
    const copy = join(folder, "broken.openapi.yaml");
    const text = readFileSync(`${CONTRACTS}/saas-product.openapi.yaml`, "utf8");
    writeFileSync(copy, text.replace('items: { $ref: "#/components/schemas/Record" }', 'items: { $ref: "#/components/schemas/Missing" }'));

    expect(() => loadEverySchema(copy)).toThrow();
    rmSync(folder, { recursive: true });
  });

  it("compiles the SaaS seed profile", () => {
    const profile = JSON.parse(readFileSync(`${CONTRACTS}/sys-017-seed.schema.json`, "utf8")) as Record<string, unknown>;

    expect(() => new Ajv2020({ strict: false }).compile(profile)).not.toThrow();
  });
});
