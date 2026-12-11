// T009 (T-LOG-05 schema part; FR-015, FR-017, NFR-DAT-02, NFR-SEC-L04): the access log entry and the held move are
// canonical tables. Data-model section 8 (log) and section 13 (held move) are the source of every field.
// The log's detail keys are those of section 8 after convergence feedback 1 rule 2: `count` and `repair` became `action`.
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { loadTableSchema, mergedProperties } from "../../packages/canonical-model/schemas";
import { TABLE_RULES } from "../../packages/canonical-model/table-rules";
import { ACCESS_TABLE_NAMES, TABLE_FIELDS } from "../../packages/canonical-model/types";

const LOG_FIELDS = [
  "id", "time", "writer", "actingUser", "requestId", "action", "outcome", "receipt", "recordTable", "recordIds", "recordCount",
  "partNumber", "partCount", "fieldNames", "settingKey", "oldValue", "newValue", "oldValueHash", "newValueHash", "oldScope", "newScope",
  "oldSensitivity", "newSensitivity", "childrenReset", "linksReset", "documentsHeld", "queryRecord", "queryFrom", "queryTo",
  "entriesReturned", "detail", "page",
];
const MOVE_FIELDS = ["id", "documentId", "fromScope", "fromSensitivity", "toScope", "toSensitivity", "requestId", "state"];

const validEntry = {
  id: "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b11",
  actingUser: "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b12",
  requestId: "r1",
  action: "read",
  outcome: "refused",
  receipt: "scope",
  recordTable: "srih_interaction",
  recordCount: 0,
  partNumber: 1,
  partCount: 1,
};

function logValidator() {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const schema = loadTableSchema("access-log-entry");
  return ajv.compile({ ...schema, properties: mergedProperties(schema) });
}

describe("T-LOG-05 the access log entry has exactly the fields of data-model section 8", () => {
  it("fr_015 the canonical model names two access tables", () => {
    expect([...ACCESS_TABLE_NAMES]).toEqual(["access-log-entry", "incomplete-move"]);
  });

  it("fr_015 the schema fields equal section 8 and the type's field list", () => {
    expect(Object.keys(mergedProperties(loadTableSchema("access-log-entry"))).sort()).toEqual([...LOG_FIELDS].sort());
    expect([...TABLE_FIELDS["access-log-entry"]].sort()).toEqual([...LOG_FIELDS].sort());
  });

  it("nfr_dat_02 every field is data class security", () => {
    const classes = Object.values(mergedProperties(loadTableSchema("access-log-entry"))).map((field) => field["x-data-class"]);
    expect(new Set(classes)).toEqual(new Set(["security"]));
  });

  it("fr_015 the store table is srih_accesslogentry", () => {
    expect(loadTableSchema("access-log-entry")["x-table"]).toBe("srih_accesslogentry");
  });

  it("nfr_sec_l04 time and writer are set by the store, never sent", () => {
    const properties = mergedProperties(loadTableSchema("access-log-entry"));
    expect(properties.time.readOnly).toBe(true);
    expect(properties.writer.readOnly).toBe(true);
  });
});

describe("T-LOG-05 the entry's patterns (AM-15, FR-017)", () => {
  const validate = logValidator();

  it("fr_017 a valid entry is accepted", () => {
    expect(validate(validEntry)).toBe(true);
  });

  it.each(["srih_interaction", "invalid:5000"])("fr_017 recordTable accepts %s", (recordTable) => {
    expect(validate({ ...validEntry, recordTable })).toBe(true);
  });

  it("fr_017 recordTable refuses a value with a space and a quote", () => {
    expect(validate({ ...validEntry, recordTable: "srih interaction'" })).toBe(false);
  });

  it("fr_017 detail accepts door and requestId", () => {
    expect(validate({ ...validEntry, detail: "door=backend-for-frontend;requestId=r1" })).toBe(true);
  });

  it.each(["adminRole=hub_administrator", "lateWrite=true", "mode=repair", "action=repair_restore", "action=repair_map_group", "refusal=action"])(
    "fr_017 detail accepts the section 8 key in %s",
    (detail) => {
      expect(validate({ ...validEntry, detail })).toBe(true);
    },
  );

  it.each(["count=101", "repair=restore", "reason=out_of_scope", "door=backend-for-frontend;note=free text"])(
    "fr_017 detail refuses %s: the key is not in section 8, or the value is free text",
    (detail) => {
      expect(validate({ ...validEntry, detail })).toBe(false);
    },
  );

  it.each(["createdon", "createdby"])("nfr_sec_l04 a row sent with %s is refused", (column) => {
    expect(validate({ ...validEntry, [column]: "2026-12-03T00:00:00Z" })).toBe(false);
  });
});

describe("the held move has the fields of data-model section 13 (DEC-F006-21)", () => {
  it("fr_015 the schema fields equal section 13 and the type's field list", () => {
    expect(Object.keys(mergedProperties(loadTableSchema("incomplete-move"))).sort()).toEqual([...MOVE_FIELDS].sort());
    expect([...TABLE_FIELDS["incomplete-move"]].sort()).toEqual([...MOVE_FIELDS].sort());
  });

  it("fr_015 the store table is srih_incompletemove and its state is held or completed", () => {
    const schema = loadTableSchema("incomplete-move");
    expect(schema["x-table"]).toBe("srih_incompletemove");
    expect(schema.properties.state.enum).toEqual(["held", "completed"]);
  });
});

describe("table-rules give the two tables their rules", () => {
  it("nfr_dat_02 the log is append-only: hub-wide, general, no update, no archive, created by the service identity", () => {
    expect(TABLE_RULES["access-log-entry"]).toEqual({
      kind: "append-only-log", scope: "hub-wide", sensitivity: "general", allowsUpdate: false, allowsArchive: false, createdBy: "service-identity",
    });
  });

  it("fr_015 a held move takes the scope and sensitivity of the Document it holds", () => {
    expect(TABLE_RULES["incomplete-move"]).toEqual({ kind: "held-move", documentField: "documentId" });
  });
});
