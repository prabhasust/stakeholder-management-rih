// F-030 T022 (ADR-F030-03; FR-020, FR-035, NFR-SEC-D03, SIM-PRN-08, BRU-012): the PDF of an export, written by hand from F-027's
// `ExportContent`, so no package is added. A4, Helvetica, text only, no compression (so the text can be checked by reading the file).
// The marking and "SIMULATED DATA" words are the content's own header and footer, printed on every page. The PDF is not tagged:
// the first page says so, and Word is the accessible format (DEC-F030-13). A character that WinAnsi cannot hold is written as "?"
// and counted, so nothing is lost silently; the count (never the text) goes to the diagnostic `pdf_characters_replaced`.
import type { ExportContent } from "../export-content";
import { textWidth } from "./helvetica-widths";

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;
const MARGIN = 56;
const TEXT_WIDTH = PAGE_WIDTH - 2 * MARGIN;
const BODY_SIZE = 10;
const BODY_LEADING = 13;
const HEADING_SIZE = 12;
const TITLE_SIZE = 16;
const EDGE_SIZE = 8;
/** The lowest and highest line positions of the body, between the header and the footer. */
const TOP = PAGE_HEIGHT - MARGIN - 20;
const BOTTOM = MARGIN + 20;
const NOT_TAGGED_NOTE = "This PDF is not tagged for screen readers. The Word file is the accessible format.";
// One space each side: the wrapping treats any run of spaces as one.
const CELL_SEPARATOR = " | ";

/** Unicode characters in WinAnsi's 0x80 to 0x9F block, by their byte. The rest of WinAnsi is Latin-1 (0x20 to 0x7E and 0xA0 to 0xFF). */
const WIN_ANSI_HIGH: Record<string, number> = {
  "€": 0x80, "‚": 0x82, "ƒ": 0x83, "„": 0x84, "…": 0x85, "†": 0x86, "‡": 0x87, "ˆ": 0x88, "‰": 0x89, "Š": 0x8a, "‹": 0x8b, "Œ": 0x8c, "Ž": 0x8e,
  "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "–": 0x96, "—": 0x97, "˜": 0x98, "™": 0x99, "š": 0x9a, "›": 0x9b, "œ": 0x9c, "ž": 0x9e, "Ÿ": 0x9f,
};

export interface PdfResult {
  bytes: Buffer;
  pages: number;
  /** How many characters WinAnsi could not hold and were written as "?". A count only: never the text. */
  charactersReplaced: number;
}

/** The WinAnsi byte of a character, or undefined when it has none. A line break or tab becomes a space. */
function winAnsiByteOf(character: string): number | undefined {
  const code = character.codePointAt(0)!;
  if (character === "\n" || character === "\r" || character === "\t") return 0x20;
  if (code >= 0x20 && code <= 0x7e) return code;
  if (code >= 0xa0 && code <= 0xff) return code;
  return WIN_ANSI_HIGH[character];
}

/** Text as a PDF string: `(` `)` and `\` escaped, every byte above ASCII as an octal escape, so the file stays plain ASCII. */
function pdfString(text: string, counter: { replaced: number }): string {
  let out = "";
  for (const character of text) {
    const byte = winAnsiByteOf(character);
    if (byte === undefined) { counter.replaced += 1; out += "?"; continue; }
    if (byte === 0x28 || byte === 0x29 || byte === 0x5c) out += `\\${String.fromCharCode(byte)}`;
    else if (byte > 0x7e) out += `\\${byte.toString(8)}`;
    else out += String.fromCharCode(byte);
  }
  return `(${out})`;
}

/** Splits text into lines no wider than `width`. A word wider than a line is broken between characters. */
export function wrapped(text: string, fontSize: number, width: number, bold = false): string[] {
  const lines: string[] = [];
  let line = "";
  const fits = (candidate: string) => textWidth(candidate, fontSize, bold) <= width;
  for (const word of text.replace(/\s+/g, " ").trim().split(" ")) {
    if (word === "") continue;
    const joined = line === "" ? word : `${line} ${word}`;
    if (fits(joined)) { line = joined; continue; }
    if (line !== "") { lines.push(line); line = ""; }
    let rest = word;
    while (!fits(rest)) {
      let cut = rest.length - 1;
      while (cut > 1 && !fits(rest.slice(0, cut))) cut -= 1;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    line = rest;
  }
  return line === "" ? lines : [...lines, line];
}

interface Row { text: string; size: number; bold: boolean; gapBefore: number }

/** Every line of the body, in order, as it will be printed: title, the not-tagged note, the notes, then each table. */
function bodyRowsOf(content: ExportContent): Row[] {
  const rows: Row[] = [];
  const add = (text: string, size: number, bold: boolean, gapBefore: number) => {
    for (const [at, line] of wrapped(text, size, TEXT_WIDTH, bold).entries()) rows.push({ text: line, size, bold, gapBefore: at === 0 ? gapBefore : 0 });
  };
  add(content.title, TITLE_SIZE, true, 0);
  add(NOT_TAGGED_NOTE, BODY_SIZE, false, 6);
  for (const note of content.notes) add(note, BODY_SIZE, false, 4);
  for (const table of content.tables) {
    add(table.title, HEADING_SIZE, true, 12);
    add(table.columns.join(CELL_SEPARATOR), BODY_SIZE, true, 4);
    for (const values of table.rows) add(values.map(String).join(CELL_SEPARATOR), BODY_SIZE, false, 3);
  }
  return rows;
}

/** The content stream of one page: the header, the footer and the rows that fit. Returns the rows that were left for the next page. */
function pageStream(content: ExportContent, rows: Row[], counter: { replaced: number }): { stream: string; rest: Row[] } {
  const centred = (text: string, y: number) => {
    const x = Math.max(MARGIN, (PAGE_WIDTH - textWidth(text, EDGE_SIZE)) / 2);
    return `BT /F1 ${EDGE_SIZE} Tf ${x.toFixed(1)} ${y} Td ${pdfString(text, counter)} Tj ET`;
  };
  const commands = [centred(content.header, PAGE_HEIGHT - MARGIN), centred(content.footer, MARGIN - 20)];
  let y = TOP;
  let taken = 0;
  for (const row of rows) {
    const needed = row.gapBefore + (row.size > BODY_SIZE ? row.size + 3 : BODY_LEADING);
    if (y - needed < BOTTOM && taken > 0) break;
    y -= needed;
    commands.push(`BT /${row.bold ? "F2" : "F1"} ${row.size} Tf ${MARGIN} ${y.toFixed(1)} Td ${pdfString(row.text, counter)} Tj ET`);
    taken += 1;
  }
  return { stream: commands.join("\n"), rest: rows.slice(taken) };
}

export function pdfOf(content: ExportContent): PdfResult {
  const counter = { replaced: 0 };
  const streams: string[] = [];
  let rows = bodyRowsOf(content);
  do {
    const page = pageStream(content, rows, counter);
    streams.push(page.stream);
    rows = page.rest;
  } while (rows.length > 0);

  // Objects: 1 catalog, 2 page list, 3 and 4 the fonts, then a page and its content for each page.
  const pageObjectOf = (index: number) => 5 + index * 2;
  const objects: string[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${streams.map((_, index) => `${pageObjectOf(index)} 0 R`).join(" ")}] /Count ${streams.length} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
  ];
  streams.forEach((stream, index) => {
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pageObjectOf(index) + 1} 0 R >>`);
    objects.push(`<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`);
  });

  let file = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(file, "latin1"));
    file += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefAt = Buffer.byteLength(file, "latin1");
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}`;
  file += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`;
  return { bytes: Buffer.from(file, "latin1"), pages: streams.length, charactersReplaced: counter.replaced };
}
