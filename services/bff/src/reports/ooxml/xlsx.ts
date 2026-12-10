// F-027 (FR-017, FR-018; ADR-F027-03): the Excel workbook of a report: one sheet for each area and a "Filters" sheet.
// Every word is an inline string and no cell ever holds a formula, so nothing in a title can run (threat X-01).
import type { ExportContent, ExportTable } from "../export-content";
import { escapeXml, officePackage, RELATIONSHIPS_NAMESPACE, relationshipsPart, xml, type Part } from "./office-package";

const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml";
/** A first character that a spreadsheet may read as the start of a formula. */
const STARTS_LIKE_A_FORMULA = /^[=+\-@]/;
const HEADING_STYLE = 1;
const FIRST_COLUMN_WIDTH = 60;
const COLUMN_WIDTH = 24;

/** Plain and bold, the only two looks a cell has. */
const STYLES = `<styleSheet xmlns="${MAIN}">`
  + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
  + '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
  + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
  + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
  + '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
  + '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>'
  + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

function cell(value: string | number, style: number): string {
  if (typeof value === "number") return `<c s="${style}"><v>${value}</v></c>`;
  const text = STARTS_LIKE_A_FORMULA.test(value) ? `'${value}` : value;
  return `<c s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(text)}</t></is></c>`;
}

const row = (values: ReadonlyArray<string | number>, style = 0) => `<row>${values.map((value) => cell(value, style)).join("")}</row>`;

/** A page header or footer, centred. "&" starts a code there, so a real one is written twice. */
const centred = (words: string) => escapeXml(`&C${words.replaceAll("&", "&&")}`);

function worksheet({ columns, rows }: ExportTable, content: ExportContent): string {
  const widths = columns.map((_, index) => `<col min="${index + 1}" max="${index + 1}" width="${index === 0 ? FIRST_COLUMN_WIDTH : COLUMN_WIDTH}" customWidth="1"/>`);
  return xml(`<worksheet xmlns="${MAIN}"><cols>${widths.join("")}</cols>`
    + `<sheetData>${row(columns, HEADING_STYLE)}${rows.map((values) => row(values)).join("")}</sheetData>`
    + '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>'
    + `<headerFooter><oddHeader>${centred(content.header)}</oddHeader><oddFooter>${centred(content.footer)}</oddFooter></headerFooter>`
    + "</worksheet>");
}

export function xlsxOf(content: ExportContent): Buffer {
  const filters: ExportTable = { title: "Filters", columns: [content.title], rows: content.notes.map((note) => [note]) };
  const sheets = [...content.tables, filters];
  const sheetParts: Part[] = sheets.map((sheet, index) => ({
    name: `xl/worksheets/sheet${index + 1}.xml`, contentType: `${TYPE}.worksheet+xml`, xml: worksheet(sheet, content),
  }));
  const listed = sheets.map((sheet, index) => `<sheet name="${escapeXml(sheet.title)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`);
  const workbook = xml(`<workbook xmlns="${MAIN}" xmlns:r="${RELATIONSHIPS_NAMESPACE}"><sheets>${listed.join("")}</sheets></workbook>`);
  const relationships = relationshipsPart("xl/_rels/workbook.xml.rels", [
    ...sheets.map((_, index) => ({ id: `rId${index + 1}`, type: "worksheet", target: `worksheets/sheet${index + 1}.xml` })),
    { id: `rId${sheets.length + 1}`, type: "styles", target: "styles.xml" },
  ]);
  return officePackage("xl/workbook.xml", [
    { name: "xl/workbook.xml", contentType: `${TYPE}.sheet.main+xml`, xml: workbook },
    relationships,
    { name: "xl/styles.xml", contentType: `${TYPE}.styles+xml`, xml: xml(STYLES) },
    ...sheetParts,
  ], content);
}
