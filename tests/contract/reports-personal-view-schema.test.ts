// CR-F027-01: the Personal View table in the canonical model, the record-store contract and the records mock
// (FR-021, FR-023; data-model section 8.1). Early warning against the mock, never evidence (NFR-INT-11).
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadContract } from "../../connectors/record-store/contract";
import { entitySetOf } from "../../connectors/record-store/mapping";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import { loadTableSchema, mergedProperties } from "../../packages/canonical-model/schemas";
import { TABLE_NAMES, type TableName } from "../../packages/canonical-model/types";
import { ok } from "../support/records-model-fixtures";
import { LEAD, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";

const TABLE = "personal-view" as TableName;
const ME = resolveSeededUserId(LEAD)!;
const row = (owner: string) => ({
  listId: "stakeholders", name: "Synthetic view", filters: "[]", chartColumn: null,
  scope: "hub-wide", sensitivity: "general", responsiblePerson: owner,
});

describe("CR-F027-01 the personal-view table", () => {
  it("fr_021 is a canonical table whose row validates, every field classed, owned by responsiblePerson", () => {
    expect(TABLE_NAMES).toContain(TABLE);
    const schema = loadTableSchema(TABLE);
    expect(schema["x-table"]).toBe("srih_personalview");
    expect(schema["x-owner-column"]).toBe("responsiblePerson");
    const properties = mergedProperties(schema);
    for (const [name, property] of Object.entries(properties)) expect(property["x-data-class"], name).toBeTruthy();
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const validate = ajv.compile({ ...schema, properties });
    expect(validate({ id: randomUUID(), ...row(ME) })).toBe(true);
    expect(validate({ id: randomUUID(), ...row(ME), other: "x" })).toBe(false);
  });

  it("fr_021 the record-store contract lists the entity set srih_personalviews", () => {
    const schemas = loadContract().document.components.schemas as Record<string, Record<string, unknown>>;
    expect(schemas.Record["x-schema-by-entity-set"]).toHaveProperty("srih_personalviews", "PersonalView");
    expect(entitySetOf(TABLE)).toBe("srih_personalviews");
  });

  describe("the records mock holds it and keeps it to its owner (RS-21)", () => {
    let harness: RegisterStoreHarness;
    beforeAll(async () => { harness = await startRegisterStoreHarness(); });
    afterAll(async () => { await harness.close(); });

    it("fr_023 the owner reads the row back; a create naming another user is answered as missing", async () => {
      const { id } = ok(await harness.connector.createRecord(harness.as(LEAD), TABLE, row(ME)));
      const read = ok(await harness.connector.readRecord(harness.as(LEAD), TABLE, id, ["name", "listId", "responsiblePerson"]));
      expect(read).toMatchObject({ name: "Synthetic view", listId: "stakeholders", responsiblePerson: ME });
      const forOther = await harness.connector.createRecord(harness.as(LEAD), TABLE, row(randomUUID()));
      expect(forOther.status === "failure" && forOther.error.category).toBe("not_found");
    });
  });
});
