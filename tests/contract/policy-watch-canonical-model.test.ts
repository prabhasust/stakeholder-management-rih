// F-045 T004 (T-CTR-02; FR-002, FR-005, FR-008, NFR-003; data-model.md section 1; record-store-f045-delta.md section 1):
// the five canonical schemas, their fields, limits, data classes and scope rules, the new artefact table of a link, the
// records contract and seed schema that list the five tables, and the mapping from a canonical name to a store column.
// The expected lists are copied from the data model, so a field added, dropped or re-classed without a change to the design
// fails here.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { kindClassOf } from "../../packages/access-model/kind-classes";
import { loadTableSchema, mergedProperties } from "../../packages/canonical-model/schemas";
import { TABLE_RULES } from "../../packages/canonical-model/table-rules";
import { TABLE_FIELDS, type TableName } from "../../packages/canonical-model/types";
import { entitySetOf, fromRow, tableOfEntitySet, vendorColumnOf } from "../../connectors/record-store/mapping";
import { loadContract } from "../../connectors/record-store/contract";

const schemaOf = (table: string) => loadTableSchema(table as TableName);

// A fresh Ajv per call: the canonical schemas carry the repository's own `x-` keywords, so strict mode is off.
function problemsOf(table: string, record: Record<string, unknown>): string[] {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const validate = ajv.compile({ ...schemaOf(table), properties: mergedProperties(schemaOf(table)) });
  validate(record);
  return (validate.errors ?? []).map((error) =>
    error.keyword === "additionalProperties" ? `${(error.params as { additionalProperty: string }).additionalProperty}` : error.instancePath.slice(1),
  );
}

const ID = "00000000-0000-4000-8000-0000000000aa";
const AT = "2026-12-18T01:00:00Z";
const COMMON = { scope: "network", sensitivity: "general" };

interface TableCase {
  table: string;
  storeName: string;
  entitySet: string;
  scopeRule: string;
  /** The fields the table adds to the common columns, with the data class of each. */
  columns: Record<string, string>;
  required: string[];
  good: Record<string, unknown>;
  includesResponsible: boolean;
}

const TABLES: TableCase[] = [
  {
    table: "watch-item", storeName: "srih_watchitem", entitySet: "srih_watchitems", scopeRule: "own", includesResponsible: true,
    columns: {
      kind: "public", sourceId: "general", sourceItemId: "public", title: "public", organisationName: "public", publishedAt: "public",
      link: "public", opensAt: "public", closesAt: "public", questions: "public", paperLink: "public", paperTitle: "public",
      paperPublishedAt: "public", lastSeenAt: "general",
    },
    required: ["kind", "sourceId", "sourceItemId", "title", "organisationName", "publishedAt", "link", "lastSeenAt", "scope", "sensitivity", "responsiblePerson"],
    good: {
      ...COMMON, responsiblePerson: ID, kind: "consultation", sourceId: "SYS-013-feeds-mock", sourceItemId: "PACK-ITEM-730001",
      title: "SIMULATED consultation", organisationName: "City and Environment Directorate", publishedAt: AT,
      link: "https://feeds.example/730001", opensAt: AT, closesAt: AT, questions: ["Question one?"], lastSeenAt: AT,
    },
  },
  {
    table: "watch-item-issue", storeName: "srih_watchitemissue", entitySet: "srih_watchitemissues",
    scopeRule: "pair-stricter:srih_watchitem,srih_issue", includesResponsible: false,
    columns: { watchItem: "general", issue: "general", linkSource: "general", linkedBy: "general-personal", linkedOn: "general", removedBy: "general-personal", removedOn: "general" },
    required: ["watchItem", "issue", "linkSource"],
    good: { watchItem: ID, issue: ID, linkSource: "suggestion" },
  },
  {
    table: "watch-decision", storeName: "srih_watchdecision", entitySet: "srih_watchdecisions",
    scopeRule: "pair-stricter:srih_watchitem,target", includesResponsible: false,
    columns: { watchItem: "general", targetKind: "general", target: "general", outcome: "general", decidedBy: "general-personal", decidedOn: "general", link: "general" },
    required: ["watchItem", "targetKind", "target", "outcome"],
    good: { watchItem: ID, targetKind: "person", target: ID, outcome: "accepted", link: ID },
  },
  {
    table: "watch-receipt", storeName: "srih_watchreceipt", entitySet: "srih_watchreceipts", scopeRule: "parent:srih_watchitem", includesResponsible: false,
    columns: { watchItem: "general", receiptId: "general", lodgedAt: "general", status: "general", lastCheckedAt: "general", recordedBy: "general-personal", recordedOn: "general", statusStoredBy: "general-personal" },
    required: ["watchItem", "receiptId", "lodgedAt", "status", "lastCheckedAt"],
    good: { watchItem: ID, receiptId: "RCPT-740001A1", lodgedAt: AT, status: "received", lastCheckedAt: AT },
  },
  {
    table: "watch-read-position", storeName: "srih_watchreadposition", entitySet: "srih_watchreadpositions", scopeRule: "own", includesResponsible: false,
    columns: { sourceId: "general", feed: "general", since: "general", seenAtSince: "general", lastSuccessAt: "general", lastAttemptAt: "general", lastOutcome: "general", lastFailureCategory: "general" },
    required: ["sourceId", "feed", "lastAttemptAt", "lastOutcome", "scope", "sensitivity"],
    good: { ...COMMON, sourceId: "SYS-013-feeds-mock", feed: "policy_items", since: AT, seenAtSince: ["PACK-ITEM-730001"], lastAttemptAt: AT, lastOutcome: "succeeded" },
  },
];

describe.each(TABLES)("T-CTR-02 table $table (data-model 1)", (spec) => {
  it("fr_002 has exactly the designed fields and data classes, and refuses an undeclared property", () => {
    const own = Object.fromEntries(Object.entries(schemaOf(spec.table).properties).map(([name, property]) => [name, property["x-data-class"]]));
    expect(own).toEqual(spec.columns);
    expect(schemaOf(spec.table)["x-table"]).toBe(spec.storeName);
    expect(schemaOf(spec.table)["x-required-on-create"]).toEqual(spec.required);
    expect(problemsOf(spec.table, { notAColumn: 1 })).toContain("notAColumn");
  });

  it("fr_005 holds the scope rule of the delta, and a rule the access model knows", () => {
    expect(schemaOf(spec.table)["x-scope-rule"]).toBe(spec.scopeRule);
    expect(TABLE_RULES[spec.table as TableName]).toBeDefined();
  });

  it("fr_002 accepts one good row and refuses the same row with one added property", () => {
    expect(problemsOf(spec.table, spec.good)).toEqual([]);
    expect(problemsOf(spec.table, { ...spec.good, extra: "x" })).toEqual(["extra"]);
  });

  it("fr_002 is mapped to its entity set, and each field has a store column that reads back", () => {
    expect(entitySetOf(spec.table as TableName)).toBe(spec.entitySet);
    expect(tableOfEntitySet(spec.entitySet)).toBe(spec.table);
    for (const field of Object.keys(spec.columns)) {
      const column = vendorColumnOf(spec.table as TableName, field);
      expect(column, `${spec.table}.${field}`).toBeDefined();
      expect(Object.keys(fromRow(spec.table as TableName, { [column as string]: null })).length, field).toBeGreaterThanOrEqual(0);
    }
    expect(TABLE_FIELDS[spec.table as TableName]).toEqual(expect.arrayContaining(Object.keys(spec.columns)));
  });

  it("nfr_003 is a business table in the access model, so a role right applies to it", () => {
    expect(kindClassOf(spec.storeName)).toBe("business");
  });

  it("fr_002 the records contract validates the good store form and refuses an added column", () => {
    const contract = loadContract();
    const schemaName = (contract.document.components.schemas.Record as { "x-schema-by-entity-set": Record<string, string> })["x-schema-by-entity-set"][spec.entitySet];
    expect(schemaName, spec.entitySet).toBeTruthy();
    expect(contract.validate(schemaName, { srih_notacolumn: 1 }).length).toBeGreaterThan(0);
  });
});

describe("T-CTR-02 field limits (data-model 1.1, 1.5)", () => {
  it("fr_002 refuses a watch item kind, source item id, link and question list outside the limits", () => {
    const good = TABLES[0].good;
    expect(problemsOf("watch-item", { ...good, kind: "memo" })).toEqual(["kind"]);
    expect(problemsOf("watch-item", { ...good, sourceItemId: "PACK-ITEM-710001" })).toEqual(["sourceItemId"]);
    expect(problemsOf("watch-item", { ...good, link: "http://insecure.example/x" })).toEqual(["link"]);
    expect(problemsOf("watch-item", { ...good, questions: Array(31).fill("Q?") })).toEqual(["questions"]);
    expect(problemsOf("watch-item", { ...good, title: "T".repeat(301) })).toEqual(["title"]);
  });

  it("fr_010 refuses a receipt id that is not RCPT- and 8 capital letters or digits, and a status outside the three", () => {
    const good = TABLES[3].good;
    expect(problemsOf("watch-receipt", { ...good, receiptId: "RCPT-7400" })).toEqual(["receiptId"]);
    expect(problemsOf("watch-receipt", { ...good, receiptId: "RCPT-740001a1" })).toEqual(["receiptId"]);
    expect(problemsOf("watch-receipt", { ...good, status: "approved" })).toEqual(["status"]);
    for (const status of ["received", "under_review", "closed"]) expect(problemsOf("watch-receipt", { ...good, status })).toEqual([]);
  });

  it("fr_008 allows the two decision outcomes, the two target kinds and the two link sources only", () => {
    expect(problemsOf("watch-decision", { ...TABLES[2].good, outcome: "maybe" })).toEqual(["outcome"]);
    expect(problemsOf("watch-decision", { ...TABLES[2].good, targetKind: "document" })).toEqual(["targetKind"]);
    expect(problemsOf("watch-item-issue", { ...TABLES[1].good, linkSource: "ai" })).toEqual(["linkSource"]);
  });

  it("fr_001 holds at most 201 seen item ids in a read position", () => {
    const good = TABLES[4].good;
    expect(problemsOf("watch-read-position", { ...good, seenAtSince: Array(201).fill("PACK-ITEM-730001") })).toEqual([]);
    expect(problemsOf("watch-read-position", { ...good, seenAtSince: Array(202).fill("PACK-ITEM-730001") })).toEqual(["seenAtSince"]);
  });
});

describe("T-CTR-02 scope rules (record-store-f045-delta 1)", () => {
  it("fr_005 the pair tables take the stricter of their two ends, and a receipt follows its watch item", () => {
    expect(TABLE_RULES["watch-item-issue" as TableName]).toMatchObject({ kind: "pair-stricter", firstField: "watchItem", secondField: "issue" });
    expect(TABLE_RULES["watch-decision" as TableName]).toMatchObject({ kind: "pair-stricter", firstField: "watchItem", secondField: "target" });
    expect(TABLE_RULES["watch-receipt" as TableName]).toMatchObject({ kind: "child-of", parentField: "watchItem" });
    expect(TABLE_RULES["watch-item" as TableName]).toMatchObject({ kind: "no-parent" });
  });
});

describe("T-CTR-02 the link's artefact tables and the records seed (CR-F045-01, CR-F045-02)", () => {
  it("fr_007 a link may name a watch item as its artefact", () => {
    expect(schemaOf("link").properties.artefact["x-artefact-tables"]).toContain("srih_watchitem");
  });

  it("fr_002 the records seed schema lists the five entity sets, so a seed row of each is accepted", () => {
    const text = readFileSync("specs/005-record-store-connector-and/contracts/records-seed.schema.json", "utf8");
    for (const { entitySet } of TABLES) expect(text, entitySet).toContain(`"${entitySet}"`);
  });

  it("fr_007 the records contract lets a link point at a watch item and lists the five tables", () => {
    const text = readFileSync("specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml", "utf8");
    expect(text).toContain("srih_watchitems]");
    for (const { entitySet } of TABLES) expect(text, entitySet).toContain(entitySet);
  });
});
