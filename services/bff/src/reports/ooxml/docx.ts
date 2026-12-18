// F-027 (FR-017, FR-018; ADR-F027-03): the Word document of a report: the title, the notes, then a heading and a table
// for each area, with the marking at the top and foot of every page.
import type { ExportContent, ExportTable } from "../export-content";
import { escapeXml, officePackage, RELATIONSHIPS_NAMESPACE, relationshipsPart, xml } from "./office-package";

const MAIN = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml";
const NAMESPACES = `xmlns:w="${MAIN}" xmlns:r="${RELATIONSHIPS_NAMESPACE}"`;

// A4 with 2 cm margins, in twentieths of a point.
const PAGE = '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/>';
const TEXT_WIDTH = 9638;
const FIRST_COLUMN_SHARE = 0.5;

const style = (id: string, name: string, halfPoints: number, bold: boolean) =>
  `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/>`
  + `<w:pPr><w:spacing w:before="200" w:after="120"/></w:pPr><w:rPr>${bold ? "<w:b/>" : ""}<w:sz w:val="${halfPoints}"/></w:rPr></w:style>`;

const STYLES = `<w:styles xmlns:w="${MAIN}">`
  + '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="20"/></w:rPr></w:style>'
  + `${style("Title", "Title", 36, true)}${style("Heading1", "heading 1", 28, true)}</w:styles>`;

const run = (text: string, bold = false) => `<w:r>${bold ? "<w:rPr><w:b/></w:rPr>" : ""}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;
const paragraph = (text: string, properties = "") => `<w:p>${properties ? `<w:pPr>${properties}</w:pPr>` : ""}${run(text)}</w:p>`;
const styled = (text: string, styleId: string) => paragraph(text, `<w:pStyle w:val="${styleId}"/>`);

function table({ columns, rows }: ExportTable): string {
  const first = Math.round(TEXT_WIDTH * FIRST_COLUMN_SHARE);
  const other = Math.floor((TEXT_WIDTH - first) / Math.max(1, columns.length - 1));
  const grid = columns.map((_, index) => `<w:gridCol w:w="${index === 0 ? first : other}"/>`).join("");
  const borders = ["top", "left", "bottom", "right", "insideH", "insideV"]
    .map((side) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="808080"/>`).join("");
  const line = (values: ReadonlyArray<string | number>, heading: boolean) => {
    const cells = values.map((value) => `<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/></w:tcPr><w:p>${run(String(value), heading)}</w:p></w:tc>`);
    // A heading row is repeated at the top of every page the table runs onto.
    return `<w:tr>${heading ? "<w:trPr><w:tblHeader/></w:trPr>" : ""}${cells.join("")}</w:tr>`;
  };
  return `<w:tbl><w:tblPr><w:tblW w:w="${TEXT_WIDTH}" w:type="dxa"/><w:tblBorders>${borders}</w:tblBorders></w:tblPr>`
    + `<w:tblGrid>${grid}</w:tblGrid>${line(columns, true)}${rows.map((values) => line(values, false)).join("")}</w:tbl>`;
}

/** The header or footer part: one centred line. */
const edge = (element: "hdr" | "ftr", words: string) => xml(`<w:${element} ${NAMESPACES}>${paragraph(words, '<w:jc w:val="center"/>')}</w:${element}>`);

export function docxOf(content: ExportContent): Buffer {
  const body = [
    styled(content.title, "Title"),
    ...content.notes.map((note) => paragraph(note)),
    // The empty paragraph keeps one table from joining the next.
    ...content.tables.map((entry) => `${styled(entry.title, "Heading1")}${table(entry)}<w:p/>`),
  ];
  const section = `<w:sectPr><w:headerReference w:type="default" r:id="rId2"/><w:footerReference w:type="default" r:id="rId3"/>${PAGE}</w:sectPr>`;
  const document = xml(`<w:document ${NAMESPACES}><w:body>${body.join("")}${section}</w:body></w:document>`);
  const relationships = relationshipsPart("word/_rels/document.xml.rels", [
    { id: "rId1", type: "styles", target: "styles.xml" },
    { id: "rId2", type: "header", target: "header1.xml" },
    { id: "rId3", type: "footer", target: "footer1.xml" },
  ]);
  return officePackage("word/document.xml", [
    { name: "word/document.xml", contentType: `${TYPE}.document.main+xml`, xml: document },
    relationships,
    { name: "word/styles.xml", contentType: `${TYPE}.styles+xml`, xml: xml(STYLES) },
    { name: "word/header1.xml", contentType: `${TYPE}.header+xml`, xml: edge("hdr", content.header) },
    { name: "word/footer1.xml", contentType: `${TYPE}.footer+xml`, xml: edge("ftr", content.footer) },
  ], content);
}
