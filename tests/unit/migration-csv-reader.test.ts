// F-033 T033, CSV part (TS-05 unit part; FR-001, FS-DM-07, NFR-PRV-02, US1-s1, US1-s10): the CSV reader handles quotes,
// doubled quotes, commas and newlines inside fields, CRLF and empty fields; keeps `=SUM(…)` as text; and refuses a file
// of 1,001 rows (DEC-F033-06: a CSV file holds at most 1,000 rows).
import { describe, expect, it } from "vitest";
import { MAX_CSV_ROWS, readCsv } from "../../services/bff/src/migration/csv-reader";

const ok = (text: string) => {
  const result = readCsv(text);
  if (!result.ok) throw new Error(`The file was refused: ${result.refusal}`);
  return result;
};

describe("fr_001 reading a CSV file", () => {
  it("reads a header and rows, and does not make a row of the final line break", () => {
    expect(ok("A,B\n1,2\n3,4\n")).toEqual({ ok: true, columns: ["A", "B"], rows: [["1", "2"], ["3", "4"]] });
    expect(ok("A,B\n1,2").rows).toEqual([["1", "2"]]);
  });

  it("reads CRLF line endings the same as LF", () => {
    expect(ok("A,B\r\n1,2\r\n3,4\r\n")).toEqual(ok("A,B\n1,2\n3,4\n"));
  });

  it("keeps a comma inside a quoted field in that field", () => {
    expect(ok('Name,Org\n"Smith, J","Dept, Branch"\n').rows).toEqual([["Smith, J", "Dept, Branch"]]);
  });

  it("reads a doubled quote inside a quoted field as one quote", () => {
    expect(ok('Note\n"She said ""yes"" twice"\n').rows).toEqual([['She said "yes" twice']]);
  });

  it("keeps a line break inside a quoted field in that field, for LF and CRLF", () => {
    expect(ok('Note,Id\n"line one\nline two",1\n').rows).toEqual([["line one\nline two", "1"]]);
    expect(ok('Note,Id\r\n"line one\r\nline two",1\r\n').rows).toEqual([["line one\r\nline two", "1"]]);
  });

  it("reads an empty field as an empty string, in the middle, at the start and at the end of a row", () => {
    expect(ok("A,B,C\n1,,3\n,2,\n").rows).toEqual([["1", "", "3"], ["", "2", ""]]);
  });

  it("pads a row that has fewer fields than the header with empty strings", () => {
    expect(ok("A,B,C\n1,2\n").rows).toEqual([["1", "2", ""]]);
  });

  it("drops a byte order mark at the start of the file", () => {
    expect(ok("﻿A,B\n1,2\n").columns).toEqual(["A", "B"]);
  });

  it("us1_s10 keeps a value that starts with = as plain text, never evaluated or changed", () => {
    expect(ok('A,B\n=SUM(1+1),"=HYPERLINK(""x"")"\n').rows).toEqual([["=SUM(1+1)", '=HYPERLINK("x")']]);
  });
});

describe("fs_dm_07 the 1,000 row limit", () => {
  const file = (rows: number) => `A,B\n${Array.from({ length: rows }, (_, index) => `${index + 1},x`).join("\n")}\n`;

  it("accepts 1,000 rows and gives the thousandth its place", () => {
    const result = ok(file(MAX_CSV_ROWS));
    expect(MAX_CSV_ROWS).toBe(1000);
    expect(result.rows).toHaveLength(1000);
    expect(result.rows[999]).toEqual(["1000", "x"]);
  });

  it("refuses 1,001 rows as too_many_rows", () => {
    expect(readCsv(file(1001))).toEqual({ ok: false, refusal: "too_many_rows" });
  });
});

describe("us1_s10 files the reader refuses, each with a reason and never a value", () => {
  it("refuses an empty file, a file of blank lines and a file with a header and no rows as empty", () => {
    for (const text of ["", "\n\n", "A,B\n", "A,B"]) expect(readCsv(text), JSON.stringify(text)).toEqual({ ok: false, refusal: "empty" });
  });

  it("refuses a quoted field that is never closed as unclosed_quote", () => {
    expect(readCsv('A,B\n1,"never closed\n2,3\n')).toEqual({ ok: false, refusal: "unclosed_quote" });
  });

  it("refuses a row with more fields than the header as row_too_wide", () => {
    expect(readCsv("A,B\n1,2,3\n")).toEqual({ ok: false, refusal: "row_too_wide" });
  });
});
