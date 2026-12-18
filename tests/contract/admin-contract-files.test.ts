// F-034 T007, T-ACTR-02 (P5, FR-032): the three F-034 contract files parse, and every property in them carries
// `x-data-class`. F-013's door-convention check (record-door-conventions.test.ts) reads the admin contract once T034
// serves it; until then `served-contracts.ts` lists it as excluded (T001), so that check is not asked here.
import { describe, expect, it } from "vitest";
import { loadContractFile, type Json } from "../helpers/openapi-refs";

const BASE = "specs/034-administration/contracts/";
const ADMIN_BFF = `${BASE}admin-bff.openapi.yaml`;
const SETTING_DEFINITION = `${BASE}setting-definition.schema.json`;
const ANSWER_KEY = `${BASE}admin-answer-key.schema.json`;

/** Every named property (a key under a `properties` map) that has no `x-data-class`, named by where it is. */
function propertiesWithoutDataClass(node: unknown, where: string): string[] {
  if (Array.isArray(node)) return node.flatMap((item, index) => propertiesWithoutDataClass(item, `${where}[${index}]`));
  if (node === null || typeof node !== "object") return [];
  const findings: string[] = [];
  for (const [key, inner] of Object.entries(node as Json)) {
    if (key === "properties" && inner !== null && typeof inner === "object") {
      for (const [name, property] of Object.entries(inner as Json)) {
        const isReference = property !== null && typeof property === "object" && "$ref" in (property as Json);
        const hasClass = property !== null && typeof property === "object" && "x-data-class" in (property as Json);
        // An object that lists its own properties is classed through them: each child is checked in the recursion below.
        const isContainer = property !== null && typeof property === "object" && "properties" in (property as Json);
        if (!isReference && !isContainer && !hasClass) findings.push(`${where}.${name}`);
        findings.push(...propertiesWithoutDataClass(property, `${where}.${name}`));
      }
    } else if (!["if", "then", "else", "allOf"].includes(key)) {
      // `if` and `then` only constrain a property declared above; they are not declarations (setting-definition.schema.json).
      findings.push(...propertiesWithoutDataClass(inner, `${where}.${key}`));
    }
  }
  return findings;
}

describe("T-ACTR-02 the F-034 contract files", () => {
  it("fr_032 the OpenAPI file is 3.1 and declares the six admin operations", () => {
    const document = loadContractFile(ADMIN_BFF);
    expect(document.openapi).toBe("3.1.0");
    const operationIds = Object.values((document.paths ?? {}) as Record<string, Json>)
      .flatMap((item) => Object.values(item).map((operation) => (operation as Json)?.operationId))
      .filter((id) => typeof id === "string");
    expect(operationIds.length).toBeGreaterThanOrEqual(6);
  });

  // The answer key schema describes synthetic test data that no door returns and no screen shows, so it carries no data
  // classes; it is checked for parsing below. ASSUMPTION recorded in implementation-notes.md (T007).
  it.each([ADMIN_BFF, SETTING_DEFINITION])("fr_032 every property in %s carries x-data-class", (file) => {
    expect(propertiesWithoutDataClass(loadContractFile(file), "$")).toEqual([]);
  });

  it("fr_032 the two schema files parse as JSON Schema documents", () => {
    for (const file of [SETTING_DEFINITION, ANSWER_KEY]) {
      const schema = loadContractFile(file);
      expect(typeof schema.$schema).toBe("string");
      expect(schema.type).toBe("object");
    }
  });
});
