// The two forms of every seeded record agree and fit the contract (T-SEED-06; FR-039, SYN-PRN-09, SIM-DAT-10).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { loadContract } from "../../connectors/record-store/contract";
import { entitySetOf, isFaultFixture, loadPack, loadRecordsSeed } from "../support/records-fixtures";

const seed = loadRecordsSeed();
const contract = loadContract();
const schemaByEntitySet = (contract.document.components.schemas.Record as { "x-schema-by-entity-set": Record<string, string> })["x-schema-by-entity-set"];

/**
 * A seed row carries `@srih.entitySet` as metadata; the mock removes it before serving the row. F-016 adds `@srih.topics`
 * (an interaction's topic ids, which the mock turns into associations): it is metadata too.
 */
function withoutSeedMetadata(form: Record<string, unknown>): Record<string, unknown> {
  // F-021: a commitment's consulted and informed people are marked the same way, and the mock turns them into associations.
  const { "@srih.entitySet": _entitySet, "@srih.topics": _topics, "@srih.consulted": _consulted, "@srih.informed": _informed, ...row } = form;
  return row;
}

describe("T-SEED-06 both forms hold the same content", () => {
  // The pack's own interactions, commitments and access plants keep their pack form as the real-interface form (seed-routing contract)
  // and are served as rows from the mock-seed form, so the two forms are compared for the hub-only records.
  it("makes the real-interface form equal the mock-seed form for every hub-only record", () => {
    const hubOnly = new Set(loadPack().items.filter((item) => item.hubRecord).map((item) => item.itemId));
    const compared = seed.records.filter((candidate) => hubOnly.has(candidate.itemId));
    expect(compared.length).toBeGreaterThan(0);
    for (const record of compared) expect(record.realInterfaceForm, record.itemId).toEqual(record.mockSeedForm);
  });

  it("serves every other record as a row of its table from the mock-seed form", () => {
    const hubOnly = new Set(loadPack().items.filter((item) => item.hubRecord).map((item) => item.itemId));
    for (const record of seed.records.filter((candidate) => !isFaultFixture(candidate) && !hubOnly.has(candidate.itemId))) {
      expect(entitySetOf(record), record.itemId).toBeTruthy();
    }
  });
});

describe("T-SEED-06 every record fits the contract schema of its table", () => {
  // The two fault fixtures follow F-048's rules: a copy of an ordinary row marked as a duplicate, and an unfinished payload.
  it("validates each mock-seed form, the two fault fixtures excepted", () => {
    for (const record of seed.records.filter((candidate) => !isFaultFixture(candidate))) {
      const schemaName = schemaByEntitySet[entitySetOf(record)];
      expect(schemaName, record.itemId).toBeTruthy();
      expect(contract.validate(schemaName, withoutSeedMetadata(record.mockSeedForm)), record.itemId).toEqual([]);
    }
  });

  it("makes the malformed fixture an unfinished payload, so bad-data mode has something to return", () => {
    const fixture = seed.records.find((record) => record.itemId === "FAULT-SYS-006-MALFORMED")!;
    expect(fixture.mockSeedForm.fault).toBe("malformed");
    expect(() => JSON.parse(String(fixture.mockSeedForm.payload))).toThrow();
  });

  it("makes the duplicate fixture a copy of one ordinary record", () => {
    const fixture = seed.records.find((record) => record.itemId === "FAULT-SYS-006-DUPLICATE")!;
    const original = seed.records.find((record) => record.itemId === fixture.mockSeedForm.duplicateOf)!;
    expect(original).toBeDefined();
    expect(entitySetOf(fixture)).toBe(entitySetOf(original));
  });
});

describe("T-SEED-06 the seed fits the seed schema", () => {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const mockSeedSchema = JSON.parse(readFileSync("specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json", "utf8"));
  const recordsSeedSchema = JSON.parse(readFileSync("specs/005-record-store-connector-and/contracts/records-seed.schema.json", "utf8"));
  // The records profile points at the F-003 schema by a relative path; register that schema under the same id.
  ajv.addSchema(mockSeedSchema, "../../003-synthetic-data-pack-and/contracts/mock-seed.schema.json");

  it("passes the F-003 mock seed schema", () => {
    expect(ajv.validate(mockSeedSchema, seed), JSON.stringify(ajv.errors)).toBe(true);
  });

  it("passes the records seed profile", () => {
    const validate = ajv.compile(recordsSeedSchema);
    expect(validate(seed), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
  });
});
