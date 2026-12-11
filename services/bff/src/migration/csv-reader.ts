// F-033 T040 (FR-001; ADR-F033-04: no CSV package): reads the text of a CSV file into a header and rows.
// Quotes, doubled quotes, commas and line breaks inside quoted fields, LF and CRLF line ends and empty fields are
// handled. Every value stays plain text: nothing is evaluated, trimmed or changed, so `=SUM(…)` is stored as typed.
// A file is refused, never repaired, and a refusal carries a reason only, never a value from the file (P-02).

/** DEC-F033-06: a CSV file holds at most 1,000 rows (a workbook table holds up to 2,000). */
export const MAX_CSV_ROWS = 1000;

export type CsvRefusal = "empty" | "too_many_rows" | "unclosed_quote" | "row_too_wide";

export type CsvRead =
  | { ok: true; columns: string[]; rows: string[][] }
  | { ok: false; refusal: CsvRefusal };

const BYTE_ORDER_MARK = "﻿";

/** Splits the text into records of fields, or says a quote was never closed. A blank line is not a record. */
function splitRecords(text: string): string[][] | "unclosed_quote" {
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let inQuotes = false;

  const endRecord = (): void => {
    record.push(field);
    // A line with nothing on it is a gap in the file, not a row of one empty field.
    if (!(record.length === 1 && record[0] === "")) records.push(record);
    record = [];
    field = "";
  };

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (inQuotes) {
      if (character !== "\"") field += character;
      else if (text[index + 1] === "\"") { field += "\""; index += 1; } // a doubled quote is one quote
      else inQuotes = false;
    } else if (character === "\"" && field === "") {
      // A quote opens a quoted field only at the start of a field; inside an unquoted field it is just a character.
      inQuotes = true;
    } else if (character === ",") {
      record.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      endRecord();
    } else {
      field += character;
    }
  }
  if (inQuotes) return "unclosed_quote";
  if (field !== "" || record.length > 0) endRecord();
  return records;
}

export function readCsv(text: string): CsvRead {
  const records = splitRecords(text.startsWith(BYTE_ORDER_MARK) ? text.slice(1) : text);
  if (records === "unclosed_quote") return { ok: false, refusal: "unclosed_quote" };
  const [columns, ...rows] = records;
  // A file with no header, or a header and no rows, has nothing to import.
  if (columns === undefined || rows.length === 0) return { ok: false, refusal: "empty" };
  if (rows.length > MAX_CSV_ROWS) return { ok: false, refusal: "too_many_rows" };
  if (rows.some((row) => row.length > columns.length)) return { ok: false, refusal: "row_too_wide" };
  // A short row is padded, so every row has one value for every column.
  return { ok: true, columns, rows: rows.map((row) => [...row, ...Array<string>(columns.length - row.length).fill("")]) };
}
