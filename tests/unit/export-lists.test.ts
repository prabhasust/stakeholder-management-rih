// F-033 T073 and T075 (FR-030, CR-F033-04; data-model §4.1): the export list registry. The nine lists are registered with the ids the
// data model names; every column's class is the canonical schema's, never typed in; the query a list makes from what a caller says is
// checked the way the list's own page checks it (a filter the list does not take, an over-long value, a sort that is not a column).
import { describe, expect, it } from "vitest";
import { loadTableSchema, mergedProperties } from "../../packages/canonical-model/schemas";
import { blankWorkbook } from "../../services/bff/src/exports/blank-workbook";
import { EXPORT_LISTS, exportListOf, storeQueryOf } from "../../services/bff/src/exports/export-lists";
import { blankWorkbook as connectorBlank } from "../../connectors/excel-workbooks/blank-workbook";

const NINE = ["stakeholders", "organisation-people", "risks", "escalated-risks", "commitments", "capture-inbox", "removed-interactions", "relationship-priority", "migration-batches"];

describe("the export registry", () => {
  it("fr_030 holds the nine lists of data-model §4.1, each with an id of the contract's pattern and at least one column", () => {
    expect(EXPORT_LISTS.map((list) => list.listId)).toEqual(NINE);
    for (const list of EXPORT_LISTS) {
      expect(list.listId).toMatch(/^[a-z][a-z0-9-]{0,49}$/);
      expect(list.columns.length, list.listId).toBeGreaterThan(0);
      expect(list.columns[0], "every list carries the record id first").toMatchObject({ field: "id", header: "Record id" });
    }
  });

  it("fs_acc_03 every column's class is the canonical schema's x-data-class", () => {
    for (const list of EXPORT_LISTS) {
      const properties = mergedProperties(loadTableSchema(list.table));
      for (const column of list.columns) expect(column.dataClass, `${list.listId}.${column.field}`).toBe(properties[column.field]["x-data-class"]);
    }
  });

  it("fs_acc_03 the lists that show a sensitive or opinion column keep it in the list, so the About table can name it as left out", () => {
    const classesOf = (listId: string) => exportListOf(listId)!.columns.map((column) => column.dataClass);
    expect(classesOf("risks")).toContain("sensitive");
    expect(classesOf("relationship-priority")).toContain("opinion");
    expect(classesOf("stakeholders").every((dataClass) => ["general", "general-personal"].includes(dataClass))).toBe(true);
  });

  it("fr_030 a list that is not registered is not found", () => {
    expect(exportListOf("no-such-list")).toBeUndefined();
    expect(exportListOf("__proto__")).toBeUndefined();
  });
});

describe("the query of a list", () => {
  const stakeholders = exportListOf("stakeholders")!;

  it("fr_030 always applies the list's own fixed filter, and the filters the caller may give", () => {
    const made = storeQueryOf(stakeholders, { filters: { personStatus: "active" }, sort: "-fullName" });
    expect(made).toMatchObject({ ok: true, value: { where: { personStatus: "active", personType: "external" }, orderBy: { field: "fullName", direction: "desc" }, pageSize: 100 } });
    expect(storeQueryOf(exportListOf("escalated-risks")!, undefined)).toMatchObject({ ok: true, value: { where: { escalated: true } } });
  });

  it("fr_030 a caller cannot undo the fixed filter: the fixed value wins over a filter of the same name", () => {
    const made = storeQueryOf(exportListOf("escalated-risks")!, { filters: { status: "open" } });
    expect(made.ok && made.value.where).toEqual({ status: "open", escalated: true });
  });

  it("nfr_int_13 refuses a filter the list does not take, a value over 200 characters, more than 10 filters, a sort that is not a column, and a keyword on a list that cannot search", () => {
    const refused = (query: Parameters<typeof storeQueryOf>[1]) => storeQueryOf(stakeholders, query);
    expect(refused({ filters: { workEmail: "a" } })).toEqual({ ok: false, field: "filters" });
    expect(refused({ filters: { personStatus: "a".repeat(201) } })).toEqual({ ok: false, field: "filters" });
    expect(refused({ filters: Object.fromEntries(Array.from({ length: 11 }, (_, index) => [`f${index}`, "x"])) })).toEqual({ ok: false, field: "filters" });
    expect(refused({ filters: { personStatus: 5 as unknown as string } })).toEqual({ ok: false, field: "filters" });
    expect(refused({ sort: "password" })).toEqual({ ok: false, field: "sort" });
    expect(refused({ sort: "-" })).toEqual({ ok: false, field: "sort" });
    expect(refused({ search: "x" })).toEqual({ ok: false, field: "search" });
    expect(storeQueryOf(exportListOf("removed-interactions")!, { search: "x" })).toMatchObject({ ok: true });
  });
});

describe("the blank workbook (ADR-F033-04)", () => {
  it("fr_034 is the one the connector sends: a zip whose first bytes are the local file signature, built with no spreadsheet package", () => {
    const bytes = blankWorkbook();
    expect(Buffer.compare(Buffer.from(bytes), Buffer.from(connectorBlank()))).toBe(0);
    expect([...bytes.subarray(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04]);
  });
});
