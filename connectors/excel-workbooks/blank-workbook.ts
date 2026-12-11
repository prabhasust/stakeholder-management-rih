// The blank workbook the export uploads once, when the user's workbook does not exist yet (F-033 FR-030, ADR-F033-04;
// contracts/excel-graph.openapi.yaml `createWorkbookFile`). It is an .xlsx file with two empty sheets, `List` and `About`, built
// here from nothing but `node:zlib`'s CRC and plain text parts, so no spreadsheet package is needed and the bytes are the same
// every time (so the mock can check their SHA-256, XW-04). The workbook holds no data: the export writes the cells and the
// tables afterwards through the workbook session.
import { crc32 } from "node:zlib";

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

const PARTS: ReadonlyArray<readonly [name: string, text: string]> = [
  ["[Content_Types].xml", `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`],
  ["_rels/.rels", `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
  ["xl/workbook.xml", `${XML}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="List" sheetId="1" r:id="rId1"/><sheet name="About" sheetId="2" r:id="rId2"/></sheets></workbook>`],
  ["xl/_rels/workbook.xml.rels", `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/></Relationships>`],
  ["xl/worksheets/sheet1.xml", `${XML}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData/></worksheet>`],
  ["xl/worksheets/sheet2.xml", `${XML}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData/></worksheet>`],
];

/** 1 January 2026 in the ZIP format's own date and time words, so the bytes never change with the clock. */
const DOS_TIME = 0;
const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;

function uint16(value: number): Buffer {
  const bytes = Buffer.alloc(2);
  bytes.writeUInt16LE(value);
  return bytes;
}

function uint32(value: number): Buffer {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32LE(value >>> 0);
  return bytes;
}

/** A ZIP file of stored (not compressed) parts: local headers and data, then the central directory, then the end record. */
function zipOf(parts: ReadonlyArray<readonly [name: string, text: string]>): Buffer {
  const locals: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of parts) {
    const nameBytes = Buffer.from(name, "utf8");
    const data = Buffer.from(text, "utf8");
    const checksum = crc32(data);
    const common = [uint16(20), uint16(0), uint16(0), uint16(DOS_TIME), uint16(DOS_DATE), uint32(checksum), uint32(data.length), uint32(data.length), uint16(nameBytes.length), uint16(0)];
    const local = Buffer.concat([uint32(0x04034b50), ...common, nameBytes, data]);
    // The central entry has the version made by in front, and a comment length, disk, attributes and the offset after the name length.
    central.push(Buffer.concat([
      uint32(0x02014b50), uint16(20), ...common, uint16(0), uint16(0), uint16(0), uint32(0), uint32(offset), nameBytes,
    ]));
    locals.push(local);
    offset += local.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.concat([uint32(0x06054b50), uint16(0), uint16(0), uint16(parts.length), uint16(parts.length), uint32(directory.length), uint32(offset), uint16(0)]);
  return Buffer.concat([...locals, directory, end]);
}

/** The blank workbook's bytes. At most 65,536 (the contract's limit); about 2 KB. */
export function blankWorkbook(): Buffer {
  return zipOf(PARTS);
}
