// T021 / T022 (T-EXP-07; ADR-F030-03; FR-020, FR-035, NFR-SEC-D03, SIM-PRN-08): `pdfOf` over fixed content. The PDF is read back the way a
// reader would: its cross-reference table is followed, and the text of each page is taken out of its content stream and compared with
// the text that went in. Nothing here starts the system.
import { describe, expect, it } from "vitest";
import type { ExportContent } from "../../../services/bff/src/reports/export-content";
import { pdfOf, wrapped } from "../../../services/bff/src/reports/pdf/pdf";
import { textWidth } from "../../../services/bff/src/reports/pdf/helvetica-widths";

const HEADER = "Sensitivity: Ministerial – restricted";
const FOOTER = `${HEADER} · SIMULATED DATA`;

const content = (changes: Partial<ExportContent> = {}): ExportContent => ({
  title: "Briefing: a test pack", notes: ["Filters: last 6 months, all roles."], header: HEADER, footer: FOOTER, sensitivity: "restricted",
  tables: [{ title: "Key contacts", columns: ["Line", "Label"], rows: [["Ada Example, Director. Roles: owner.", "From records"]] }],
  ...changes,
});

/** The strings a page's content stream shows, unescaped, in order. A byte above ASCII is WinAnsi, which is Windows-1252. */
function stringsOf(stream: string): string[] {
  const found: string[] = [];
  const pattern = /\((?:\\.|[^\\)])*\)\s*Tj/g;
  for (const match of stream.matchAll(pattern)) {
    const inner = match[0].slice(1, match[0].lastIndexOf(")"));
    const bytes = inner.replace(/\\([0-7]{3}|.)/g, (_all, escape: string) => (/^[0-7]{3}$/.test(escape) ? String.fromCharCode(parseInt(escape, 8)) : escape));
    found.push(new TextDecoder("windows-1252").decode(Buffer.from(bytes, "latin1")));
  }
  return found;
}

/** The content stream of each page, in page order. */
const pagesOf = (file: string): string[] => [...file.matchAll(/stream\n([\s\S]*?)\nendstream/g)].map((match) => match[1]);

describe("T-EXP-07 pdfOf", () => {
  it("is a PDF whose cross-reference table points at every object and whose page count is right", () => {
    const { bytes, pages } = pdfOf(content());
    const file = bytes.toString("latin1");
    expect(file.startsWith("%PDF-1.4")).toBe(true);
    expect(file.trimEnd().endsWith("%%EOF")).toBe(true);
    const xrefAt = Number(/startxref\n(\d+)\n/.exec(file)![1]);
    expect(file.slice(xrefAt, xrefAt + 4)).toBe("xref");
    const entries = [...file.slice(xrefAt).matchAll(/^(\d{10}) 00000 n $/gm)].map((match) => Number(match[1]));
    expect(entries.length).toBeGreaterThanOrEqual(5);
    entries.forEach((offset, index) => expect(file.slice(offset, offset + `${index + 1} 0 obj`.length), `object ${index + 1}`).toBe(`${index + 1} 0 obj`));
    expect(Number(/\/Count (\d+)/.exec(file)![1])).toBe(pages);
  });

  it("prints the marking at the top and 'SIMULATED DATA' at the foot of every page, and says the PDF is not tagged on the first", () => {
    const rows = Array.from({ length: 150 }, (_, at) => [`Line ${at + 1} of the briefing`, "From records"]);
    const { bytes, pages } = pdfOf(content({ tables: [{ title: "Recent interactions", columns: ["Line", "Label"], rows }] }));
    const streams = pagesOf(bytes.toString("latin1"));
    expect(pages).toBeGreaterThan(2);
    expect(streams).toHaveLength(pages);
    streams.forEach((stream, at) => {
      const shown = stringsOf(stream);
      expect(shown, `page ${at + 1} header`).toContain(HEADER);
      expect(shown.some((text) => text.includes("SIMULATED DATA")), `page ${at + 1} footer`).toBe(true);
    });
    expect(stringsOf(streams[0]).some((text) => text.startsWith("This PDF is not tagged"))).toBe(true);
    expect(streams.slice(1).flatMap(stringsOf).some((text) => text.startsWith("This PDF is not tagged"))).toBe(false);
  });

  it("holds all the text that went in, in order, across the page breaks", () => {
    const rows = Array.from({ length: 120 }, (_, at) => [`Row number ${at + 1}`, `Source ${at + 1}`]);
    const { bytes } = pdfOf(content({ tables: [{ title: "T", columns: ["A", "B"], rows }] }));
    const body = pagesOf(bytes.toString("latin1")).flatMap(stringsOf).filter((text) => text !== HEADER && text !== FOOTER).join("\n");
    rows.forEach(([first, second], at) => expect(body, `row ${at + 1}`).toContain(`${first} | ${second}`));
    expect(body.indexOf("Row number 1 |")).toBeLessThan(body.indexOf("Row number 120 |"));
  });

  it("wraps a long line so no line is wider than the text area, and loses no word", () => {
    const long = Array.from({ length: 80 }, (_, at) => `word${at}`).join(" ");
    const lines = wrapped(long, 10, 483);
    expect(lines.length).toBeGreaterThan(2);
    lines.forEach((line) => expect(textWidth(line, 10)).toBeLessThanOrEqual(483));
    expect(lines.join(" ")).toBe(long);
    // A word wider than a line is broken between characters, and nothing is lost.
    const unbroken = "x".repeat(300);
    expect(wrapped(unbroken, 10, 483).join("")).toBe(unbroken);
  });

  it("escapes ( ) and \\ so a line with them parses back to the text it was given", () => {
    const text = "A line (with brackets) and a back\\slash, and )(";
    const { bytes } = pdfOf(content({ notes: [text] }));
    expect(stringsOf(pagesOf(bytes.toString("latin1"))[0])).toContain(text);
  });

  it("keeps the dashes, quotes and accents WinAnsi holds, and counts what it cannot hold instead of losing it silently", () => {
    const kept = pdfOf(content({ notes: ["Café – “quoted” · done"] }));
    expect(kept.charactersReplaced).toBe(0);
    expect(stringsOf(pagesOf(kept.bytes.toString("latin1"))[0]).some((text) => text.includes("Café"))).toBe(true);

    const lost = pdfOf(content({ notes: ["Name 日本 here"] }));
    expect(lost.charactersReplaced).toBe(2);
    expect(stringsOf(pagesOf(lost.bytes.toString("latin1"))[0])).toContain("Name ?? here");
  });

  it("is plain ASCII, so a byte above 0x7E is never in the file", () => {
    const { bytes } = pdfOf(content({ notes: ["Café – “x”"] }));
    expect([...bytes].every((byte) => byte < 0x7f)).toBe(true);
  });
});
