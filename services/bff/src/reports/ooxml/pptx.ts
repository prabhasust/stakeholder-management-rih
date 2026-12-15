// F-027 (FR-017, FR-018, FR-020; ADR-F027-03): the presentation of a report: a title slide with the notes, then a slide
// for each table (more than one for a long table), each with the marking at its top and foot.
import type { ExportContent, ExportTable } from "../export-content";
import { escapeXml, officePackage, relationshipsPart, xml, type Part } from "./office-package";
import { PRESENTATION_TYPE, SHAPE_TREE_START, SLIDE_NAMESPACES, TEMPLATE_PARTS } from "./pptx-template";

// Positions and sizes are in EMU (914,400 to the inch) on a 16:9 slide.
const SLIDE_WIDTH = 12_192_000;
const SLIDE_HEIGHT = 6_858_000;
const MARGIN = 457_200;
const BOX_WIDTH = SLIDE_WIDTH - 2 * MARGIN;
const EDGE_HEIGHT = 274_320;
const TABLE_TOP = 1_280_000;
const TABLE_HEIGHT = 5_000_000;
const MOST_ROW_HEIGHT = 300_000;
const EMU_PER_POINT = 12_700;
// Font sizes are in hundredths of a point.
const LARGEST_CELL_FONT = 1200;
const SMALLEST_CELL_FONT = 500;
const TITLE_FONT = 2800;
const TEXT_FONT = 1400;
const EDGE_FONT = 1000;
const FIRST_COLUMN_SHARE = 0.55;
/** More rows than this would need text too small to read, and would run off the foot of the slide. */
const MOST_ROWS_PER_SLIDE = 40;

const run = (text: string, size: number, bold = false) =>
  `<a:r><a:rPr lang="en-AU" sz="${size}"${bold ? ' b="1"' : ""}/><a:t>${escapeXml(text)}</a:t></a:r>`;

interface TextBox {
  id: number;
  name: "Header" | "Title" | "Notes" | "Footer";
  top: number;
  height: number;
  size: number;
  lines: string[];
}

function textBox({ id, name, top, height, size, lines }: TextBox): string {
  const paragraphs = lines.map((line) => `<a:p>${run(line, size, name === "Title")}</a:p>`).join("");
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>`
    + `<p:spPr><a:xfrm><a:off x="${MARGIN}" y="${top}"/><a:ext cx="${BOX_WIDTH}" cy="${height}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>`
    + `<p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>${paragraphs}</p:txBody></p:sp>`;
}

/** A longer table is drawn smaller, so that the rows of one slide stay on it. */
function tableFrame({ columns, rows }: ExportTable): string {
  const rowHeight = Math.min(MOST_ROW_HEIGHT, Math.floor(TABLE_HEIGHT / (rows.length + 1)));
  const fitting = Math.floor((rowHeight / EMU_PER_POINT / 1.2) * 100);
  const size = Math.max(SMALLEST_CELL_FONT, Math.min(LARGEST_CELL_FONT, fitting));
  const first = Math.round(BOX_WIDTH * FIRST_COLUMN_SHARE);
  const other = Math.floor((BOX_WIDTH - first) / Math.max(1, columns.length - 1));
  const grid = columns.map((_, index) => `<a:gridCol w="${index === 0 ? first : other}"/>`).join("");
  const line = (values: ReadonlyArray<string | number>, heading: boolean) => {
    const cells = values.map((value) => `<a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p>${run(String(value), size, heading)}</a:p></a:txBody>`
      + '<a:tcPr marT="0" marB="0"/></a:tc>');
    return `<a:tr h="${rowHeight}">${cells.join("")}</a:tr>`;
  };
  return '<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="5" name="Table"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>'
    + `<p:xfrm><a:off x="${MARGIN}" y="${TABLE_TOP}"/><a:ext cx="${BOX_WIDTH}" cy="${rowHeight * (rows.length + 1)}"/></p:xfrm>`
    + '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table">'
    + `<a:tbl><a:tblPr firstRow="1"/><a:tblGrid>${grid}</a:tblGrid>${line(columns, true)}${rows.map((values) => line(values, false)).join("")}</a:tbl>`
    + "</a:graphicData></a:graphic></p:graphicFrame>";
}

function slide(content: ExportContent, title: string, body: string): string {
  const header = textBox({ id: 2, name: "Header", top: 91_440, height: EDGE_HEIGHT, size: EDGE_FONT, lines: [content.header] });
  const heading = textBox({ id: 3, name: "Title", top: 457_200, height: 640_000, size: TITLE_FONT, lines: [title] });
  const footer = textBox({ id: 6, name: "Footer", top: SLIDE_HEIGHT - 365_760, height: EDGE_HEIGHT, size: EDGE_FONT, lines: [content.footer] });
  return xml(`<p:sld ${SLIDE_NAMESPACES}><p:cSld><p:spTree>${SHAPE_TREE_START}${header}${heading}${body}${footer}</p:spTree></p:cSld>`
    + "<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>");
}

/** A table too long for one slide, cut into one table for each slide. A table with no row still has its slide. */
function pagesOf(table: ExportTable): ExportTable[] {
  const count = Math.max(1, Math.ceil(table.rows.length / MOST_ROWS_PER_SLIDE));
  return Array.from({ length: count }, (_, page) => ({
    title: page === 0 ? table.title : `${table.title} (continued)`,
    columns: table.columns,
    rows: table.rows.slice(page * MOST_ROWS_PER_SLIDE, (page + 1) * MOST_ROWS_PER_SLIDE),
  }));
}

function slidesOf(content: ExportContent): string[] {
  const notes = textBox({ id: 4, name: "Notes", top: TABLE_TOP, height: 2_000_000, size: TEXT_FONT, lines: content.notes });
  const tables = content.tables.flatMap(pagesOf);
  return [slide(content, content.title, notes), ...tables.map((table) => slide(content, table.title, tableFrame(table)))];
}

export function pptxOf(content: ExportContent): Buffer {
  const slides = slidesOf(content);
  const slideParts: Part[] = slides.flatMap((body, index) => [
    { name: `ppt/slides/slide${index + 1}.xml`, contentType: `${PRESENTATION_TYPE}.slide+xml`, xml: body },
    relationshipsPart(`ppt/slides/_rels/slide${index + 1}.xml.rels`, [{ id: "rId1", type: "slideLayout", target: "../slideLayouts/slideLayout1.xml" }]),
  ]);
  // rId1 is the master and rId2 the theme; the slides follow. A slide's own id starts at 256.
  const listed = slides.map((_, index) => `<p:sldId id="${256 + index}" r:id="rId${index + 3}"/>`).join("");
  const presentation = xml(`<p:presentation ${SLIDE_NAMESPACES}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>`
    + `<p:sldIdLst>${listed}</p:sldIdLst><p:sldSz cx="${SLIDE_WIDTH}" cy="${SLIDE_HEIGHT}"/><p:notesSz cx="${SLIDE_HEIGHT}" cy="9144000"/></p:presentation>`);
  const relationships = relationshipsPart("ppt/_rels/presentation.xml.rels", [
    { id: "rId1", type: "slideMaster", target: "slideMasters/slideMaster1.xml" },
    { id: "rId2", type: "theme", target: "theme/theme1.xml" },
    ...slides.map((_, index) => ({ id: `rId${index + 3}`, type: "slide", target: `slides/slide${index + 1}.xml` })),
  ]);
  return officePackage("ppt/presentation.xml", [
    { name: "ppt/presentation.xml", contentType: `${PRESENTATION_TYPE}.presentation.main+xml`, xml: presentation },
    relationships,
    ...TEMPLATE_PARTS,
    ...slideParts,
  ], content);
}
