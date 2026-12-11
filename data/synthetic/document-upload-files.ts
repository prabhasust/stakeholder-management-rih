// F-024 T019 (FR-027 item 12; SIM-DAT-07, SIM-DAT-09, SYN-SAF-10): the files a test uploads, made as bytes. One file for each
// upload input of the document plan: real Word, Excel and PowerPoint files (small zip packages of XML parts, stored
// uncompressed so the text can be read as it is), a PDF, a text file, a comma separated file, and the size cases: exactly
// 4,194,304 bytes, one byte more, and empty. Each file ends with the SIMULATED DATA footer, and a letter also carries the
// watermark. They hold no address of any kind. The same layout always gives the same bytes.
import { crc32 } from "node:zlib";
import type { DocumentLayout, LaidUpload } from "./document-layout";
import { SIMULATED_FOOTER, SIMULATED_WATERMARK } from "./simulated-markings";

export interface UploadFile { name: string; bytes: Buffer }

const LETTER_TEXT = "Dear Sir or Madam, this is a synthetic letter made to test the upload of a file. It states no fact about any real person or place.";
const PLAIN_TEXT = "This is a synthetic file made to test the upload of a file. It holds no real content.";
const FILLER_LINE = "Synthetic filler line for a file of an exact size.\n";

const xmlEscape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The lines of text a file shows, footer last. */
function linesOf(upload: LaidUpload): string[] {
  return [upload.title, upload.isLetter ? LETTER_TEXT : PLAIN_TEXT, ...(upload.isLetter ? [SIMULATED_WATERMARK] : []), SIMULATED_FOOTER].filter((line) => line !== "");
}

// ---------------------------------------------------------------------------------------------
// A zip package with every part stored, not compressed (method 0)

function zipOf(parts: ReadonlyArray<[string, string]>): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of parts) {
    const nameBytes = Buffer.from(name, "utf8");
    const data = Buffer.from(text, "utf8");
    const checksum = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    // Flags 0, method 0 (stored), a fixed date and time so two builds give the same bytes.
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0x21, 12);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x21, 14);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBytes, data);
    centrals.push(central, nameBytes);
    offset += local.length + nameBytes.length + data.length;
  }
  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(parts.length, 8);
  end.writeUInt16LE(parts.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const RELS = "http://schemas.openxmlformats.org/package/2006/relationships";
const OFFICE_RELS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const CONTENT_TYPES = "http://schemas.openxmlformats.org/package/2006/content-types";

const packageRelationships = (target: string) =>
  `${XML}<Relationships xmlns="${RELS}"><Relationship Id="rId1" Type="${OFFICE_RELS}/officeDocument" Target="${target}"/></Relationships>`;
const contentTypes = (overrides: ReadonlyArray<[string, string]>) =>
  `${XML}<Types xmlns="${CONTENT_TYPES}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>`
  + `${overrides.map(([part, type]) => `<Override PartName="${part}" ContentType="${type}"/>`).join("")}</Types>`;

function docxOf(lines: string[]): Buffer {
  const paragraphs = lines.map((line) => `<w:p><w:r><w:t>${xmlEscape(line)}</w:t></w:r></w:p>`).join("");
  return zipOf([
    ["[Content_Types].xml", contentTypes([["/word/document.xml", "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"]])],
    ["_rels/.rels", packageRelationships("word/document.xml")],
    ["word/document.xml", `${XML}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs}</w:body></w:document>`],
  ]);
}

function xlsxOf(lines: string[]): Buffer {
  const rows = lines.map((line, index) => `<row r="${index + 1}"><c r="A${index + 1}" t="inlineStr"><is><t>${xmlEscape(line)}</t></is></c></row>`).join("");
  const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  return zipOf([
    ["[Content_Types].xml", contentTypes([
      ["/xl/workbook.xml", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"],
      ["/xl/worksheets/sheet1.xml", "application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"],
    ])],
    ["_rels/.rels", packageRelationships("xl/workbook.xml")],
    ["xl/workbook.xml", `${XML}<workbook xmlns="${main}" xmlns:r="${OFFICE_RELS}"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${XML}<Relationships xmlns="${RELS}"><Relationship Id="rId1" Type="${OFFICE_RELS}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`],
    ["xl/worksheets/sheet1.xml", `${XML}<worksheet xmlns="${main}"><sheetData>${rows}</sheetData></worksheet>`],
  ]);
}

function pptxOf(lines: string[]): Buffer {
  const drawing = "http://schemas.openxmlformats.org/drawingml/2006/main";
  const presentation = "http://schemas.openxmlformats.org/presentationml/2006/main";
  const paragraphs = lines.map((line) => `<a:p><a:r><a:t>${xmlEscape(line)}</a:t></a:r></a:p>`).join("");
  const emptyTree = '<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>';
  const relationship = (id: string, type: string, target: string) => `<Relationship Id="${id}" Type="${OFFICE_RELS}/${type}" Target="${target}"/>`;
  const rels = (...items: string[]) => `${XML}<Relationships xmlns="${RELS}">${items.join("")}</Relationships>`;
  return zipOf([
    ["[Content_Types].xml", contentTypes([
      ["/ppt/presentation.xml", "application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"],
      ["/ppt/slides/slide1.xml", "application/vnd.openxmlformats-officedocument.presentationml.slide+xml"],
      ["/ppt/slideLayouts/slideLayout1.xml", "application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"],
      ["/ppt/slideMasters/slideMaster1.xml", "application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"],
      ["/ppt/theme/theme1.xml", "application/vnd.openxmlformats-officedocument.theme+xml"],
    ])],
    ["_rels/.rels", packageRelationships("ppt/presentation.xml")],
    ["ppt/presentation.xml", `${XML}<p:presentation xmlns:p="${presentation}" xmlns:r="${OFFICE_RELS}" xmlns:a="${drawing}"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst><p:sldId id="256" r:id="rId2"/></p:sldIdLst><p:sldSz cx="9144000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`],
    ["ppt/_rels/presentation.xml.rels", rels(relationship("rId1", "slideMaster", "slideMasters/slideMaster1.xml"), relationship("rId2", "slide", "slides/slide1.xml"))],
    ["ppt/slides/slide1.xml", `${XML}<p:sld xmlns:p="${presentation}" xmlns:a="${drawing}">${emptyTree}<p:sp><p:nvSpPr><p:cNvPr id="2" name="Text"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/>${paragraphs}</p:txBody></p:sp></p:spTree></p:cSld></p:sld>`],
    ["ppt/slides/_rels/slide1.xml.rels", rels(relationship("rId1", "slideLayout", "../slideLayouts/slideLayout1.xml"))],
    ["ppt/slideLayouts/slideLayout1.xml", `${XML}<p:sldLayout xmlns:p="${presentation}" xmlns:a="${drawing}">${emptyTree}</p:spTree></p:cSld></p:sldLayout>`],
    ["ppt/slideLayouts/_rels/slideLayout1.xml.rels", rels(relationship("rId1", "slideMaster", "../slideMasters/slideMaster1.xml"))],
    ["ppt/slideMasters/slideMaster1.xml", `${XML}<p:sldMaster xmlns:p="${presentation}" xmlns:a="${drawing}" xmlns:r="${OFFICE_RELS}">${emptyTree}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`],
    ["ppt/slideMasters/_rels/slideMaster1.xml.rels", rels(relationship("rId1", "slideLayout", "../slideLayouts/slideLayout1.xml"), relationship("rId2", "theme", "../theme/theme1.xml"))],
    ["ppt/theme/theme1.xml", `${XML}<a:theme xmlns:a="${drawing}" name="Synthetic"><a:themeElements><a:clrScheme name="Synthetic"><a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="1F1F1F"/></a:dk2><a:lt2><a:srgbClr val="EEEEEE"/></a:lt2><a:accent1><a:srgbClr val="4472C4"/></a:accent1><a:accent2><a:srgbClr val="ED7D31"/></a:accent2><a:accent3><a:srgbClr val="A5A5A5"/></a:accent3><a:accent4><a:srgbClr val="FFC000"/></a:accent4><a:accent5><a:srgbClr val="5B9BD5"/></a:accent5><a:accent6><a:srgbClr val="70AD47"/></a:accent6><a:hlink><a:srgbClr val="0563C1"/></a:hlink><a:folHlink><a:srgbClr val="954F72"/></a:folHlink></a:clrScheme><a:fontScheme name="Synthetic"><a:majorFont><a:latin typeface="Calibri"/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/></a:minorFont></a:fontScheme><a:fmtScheme name="Synthetic"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`],
  ]);
}

// ---------------------------------------------------------------------------------------------
// A PDF with one page of plain text (offsets are worked out, so a reader opens it without repair)

const pdfEscape = (text: string) => text.replace(/[\\()]/g, (character) => `\\${character}`).replace(/–/g, "-");

function pdfOf(lines: string[]): Buffer {
  const show = lines.map((line, index) => `BT /F1 12 Tf 72 ${720 - index * 20} Td (${pdfEscape(line)}) Tj ET`).join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${Buffer.byteLength(show, "latin1")} >>\nstream\n${show}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  // The footer is also a comment line in its own words, so its bytes are in the file exactly as written (the dash included).
  let body = `%PDF-1.4\n% ${lines.at(-1)}\n`;
  const offsets = objects.map((object, index) => {
    const at = Buffer.byteLength(body, "utf8");
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return at;
  });
  const tableAt = Buffer.byteLength(body, "utf8");
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((at) => `${String(at).padStart(10, "0")} 00000 n \n`).join("")}`;
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${tableAt}\n%%EOF\n`;
  return Buffer.from(body, "utf8");
}

// ---------------------------------------------------------------------------------------------

/** A text file of exactly `size` bytes that ends with the footer: filler lines, cut to fit, then the footer. */
function exactSizeText(size: number): Buffer {
  if (size === 0) return Buffer.alloc(0);
  const footer = Buffer.from(`\n${SIMULATED_FOOTER}`, "utf8");
  const fillerLength = size - footer.length;
  const filler = Buffer.from(FILLER_LINE.repeat(Math.ceil(fillerLength / FILLER_LINE.length) + 1), "utf8").subarray(0, fillerLength);
  return Buffer.concat([filler, footer]);
}

function bytesOf(upload: LaidUpload): Buffer {
  if (upload.exactBytes !== null) return exactSizeText(upload.exactBytes);
  const lines = linesOf(upload);
  switch (upload.format) {
    case "docx": return docxOf(lines);
    case "xlsx": return xlsxOf(lines);
    case "pptx": return pptxOf(lines);
    case "pdf": return pdfOf(lines);
    case "csv": return Buffer.from(`${lines.map((line) => `"${line.replace(/"/g, '""')}"`).join("\n")}\n`, "utf8");
    default: return Buffer.from(`${lines.join("\n")}\n`, "utf8");
  }
}

/** One file for each upload input, named as the plan names it. */
export function uploadFilesOf(layout: DocumentLayout): UploadFile[] {
  return layout.uploads.map((upload) => ({ name: upload.file, bytes: bytesOf(upload) }));
}
