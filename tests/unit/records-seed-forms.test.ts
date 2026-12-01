// The two forms of every seeded record agree and fit the contract (T-SEED-06; FR-039, SYN-PRN-09, SIM-DAT-10).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { loadContract } from "../../connectors/record-store/contract";
import { entitySetOf, isFaultFixture, loadRecordsSeed } from "../support/records-fixtures";

const seed = loadRecordsSeed();
const contract = loadContract();
const schemaByEntitySet = (contract.document.components.schemas.Record as { "x-schema-by-entity-set": Record<string, string> })["x-schema-by-entity-set"];

/** A seed row carries `@srih.entitySet` as metadata; the mock removes it before serving the row. */
function withoutSeedMetadata(form: Record<string, unknown>): Record<string, unknown> {
  const { "@srih.entitySet": _entitySet, ...row } = form;
  return row;
}

describe("T-SEED-06 both forms hold the same content", () => {
  it("makes the real-interface form equal the mock-seed form for every record", () => {
    for (const record of seed.records.filter((candidate) => !isFaultFixture(candidate))) {
      expect(record.realInterfaceForm, record.itemId).toEqual(record.mockSeedForm);
    }
  });
});

describe("T-SEED-06 every record fits the contract schema of its table", () => {
  it("validates each mock-seed form, the malformed fixture excepted", () => {
    for (const record of seed.records.filter((candidate) => candidate.itemId !== "FAULT-SYS006-MALFORMED")) {
      const schemaName = schemaByEntitySet[entitySetOf(record)];
      expect(schemaName, record.itemId).toBeTruthy();
      expect(contract.validate(schemaName, withoutSeedMetadata(record.mockSeedForm)), record.itemId).toEqual([]);
    }
  });

  it("makes the malformed fixture fail its table schema, so bad-data mode has something to return", () => {
    const fixture = seed.records.find((record) => record.itemId === "FAULT-SYS006-MALFORMED")!;
    expect(contract.validate(schemaByEntitySet[entitySetOf(fixture)], withoutSeedMetadata(fixture.mockSeedForm))).not.toEqual([]);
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
