// F-027 (FR-020; ADR-F027-03): the parts a presentation cannot be opened without but that say nothing: one slide master,
// one blank layout and one theme (ECMA-376 part 1, PresentationML). Plain colours; the slides place their own boxes.
import { RELATIONSHIPS_NAMESPACE, relationshipsPart, xml, type Part } from "./office-package";

export const PRESENTATION_TYPE = "application/vnd.openxmlformats-officedocument.presentationml";
export const SLIDE_NAMESPACES = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
  + `xmlns:r="${RELATIONSHIPS_NAMESPACE}" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"`;

/** The start of every shape tree: the group that holds the shapes. */
export const SHAPE_TREE_START = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>';

const MASTER = xml(`<p:sldMaster ${SLIDE_NAMESPACES}><p:cSld><p:spTree>${SHAPE_TREE_START}</p:spTree></p:cSld>`
  + '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" '
  + 'accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>'
  + '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>');

const LAYOUT = xml(`<p:sldLayout ${SLIDE_NAMESPACES} type="blank"><p:cSld name="Blank"><p:spTree>${SHAPE_TREE_START}</p:spTree></p:cSld>`
  + "<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>");

const COLOURS: Array<[string, string]> = [
  ["dk1", "000000"], ["lt1", "FFFFFF"], ["dk2", "1F2937"], ["lt2", "F3F4F6"], ["accent1", "1D4E89"], ["accent2", "2E7D6B"],
  ["accent3", "8A6D1D"], ["accent4", "7A3E65"], ["accent5", "4B5563"], ["accent6", "9B2C2C"], ["hlink", "1D4E89"], ["folHlink", "7A3E65"],
];

const FONT = '<a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/>';
/** The format asks for three of each style, from subtle to strong. They are all plain here. */
const thrice = (item: string) => item.repeat(3);
const SOLID = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';

const THEME = xml('<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Report"><a:themeElements>'
  + `<a:clrScheme name="Report">${COLOURS.map(([name, value]) => `<a:${name}><a:srgbClr val="${value}"/></a:${name}>`).join("")}</a:clrScheme>`
  + `<a:fontScheme name="Report"><a:majorFont>${FONT}</a:majorFont><a:minorFont>${FONT}</a:minorFont></a:fontScheme>`
  + `<a:fmtScheme name="Report"><a:fillStyleLst>${thrice(SOLID)}</a:fillStyleLst><a:lnStyleLst>${thrice(`<a:ln w="9525">${SOLID}</a:ln>`)}</a:lnStyleLst>`
  + `<a:effectStyleLst>${thrice("<a:effectStyle><a:effectLst/></a:effectStyle>")}</a:effectStyleLst>`
  + `<a:bgFillStyleLst>${thrice(SOLID)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`);

export const TEMPLATE_PARTS: Part[] = [
  { name: "ppt/slideMasters/slideMaster1.xml", contentType: `${PRESENTATION_TYPE}.slideMaster+xml`, xml: MASTER },
  relationshipsPart("ppt/slideMasters/_rels/slideMaster1.xml.rels", [
    { id: "rId1", type: "slideLayout", target: "../slideLayouts/slideLayout1.xml" },
    { id: "rId2", type: "theme", target: "../theme/theme1.xml" },
  ]),
  { name: "ppt/slideLayouts/slideLayout1.xml", contentType: `${PRESENTATION_TYPE}.slideLayout+xml`, xml: LAYOUT },
  relationshipsPart("ppt/slideLayouts/_rels/slideLayout1.xml.rels", [{ id: "rId1", type: "slideMaster", target: "../slideMasters/slideMaster1.xml" }]),
  { name: "ppt/theme/theme1.xml", contentType: "application/vnd.openxmlformats-officedocument.theme+xml", xml: THEME },
];
