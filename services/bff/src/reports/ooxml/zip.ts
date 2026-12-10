// F-027 (FR-017; ADR-F027-03): the zip container of an Office file, written with node:zlib only. The layout is the one in
// PKWARE's APPNOTE: each entry's header and data, then a central directory listing them, then its end record.
import { crc32, deflateRawSync } from "node:zlib";

export interface ZipEntry {
  name: string;
  content: string;
}

const LOCAL_SIGNATURE = 0x04034b50;
const DIRECTORY_SIGNATURE = 0x02014b50;
const END_SIGNATURE = 0x06054b50;
const ZIP_VERSION = 20;
/** Bit 11: the entry's name is UTF-8. */
const UTF8_NAMES = 0x0800;
const DEFLATE = 8;
// A fixed date (1 January 1980, the format's first): the file's own time says nothing the document does not.
const DOS_TIME = 0;
const DOS_DATE = 0x0021;

/** Numbers written little-endian at their widths (2 or 4 bytes), as every zip record is. */
function record(fields: Array<[width: 2 | 4, value: number]>): Buffer {
  const buffer = Buffer.alloc(fields.reduce((total, [width]) => total + width, 0));
  let at = 0;
  for (const [width, value] of fields) at = width === 2 ? buffer.writeUInt16LE(value, at) : buffer.writeUInt32LE(value, at);
  return buffer;
}

export function zipOf(entries: readonly ZipEntry[]): Buffer {
  const bodies: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;

  for (const { name, content } of entries) {
    const nameBytes = Buffer.from(name, "utf8");
    const data = Buffer.from(content, "utf8");
    const packed = deflateRawSync(data);
    // The twelve bytes' worth of facts both headers repeat: method, time, date, checksum and the two sizes.
    const facts: Array<[2 | 4, number]> = [[2, DEFLATE], [2, DOS_TIME], [2, DOS_DATE], [4, crc32(data)], [4, packed.length], [4, data.length]];
    const local = record([[4, LOCAL_SIGNATURE], [2, ZIP_VERSION], [2, UTF8_NAMES], ...facts, [2, nameBytes.length], [2, 0]]);
    const listed = record([
      [4, DIRECTORY_SIGNATURE], [2, ZIP_VERSION], [2, ZIP_VERSION], [2, UTF8_NAMES], ...facts,
      // Name length; no extra field, comment, disk number or attributes; where the local header starts.
      [2, nameBytes.length], [2, 0], [2, 0], [2, 0], [2, 0], [4, 0], [4, offset],
    ]);
    bodies.push(local, nameBytes, packed);
    directory.push(listed, nameBytes);
    offset += local.length + nameBytes.length + packed.length;
  }

  const directorySize = directory.reduce((total, part) => total + part.length, 0);
  const end = record([
    [4, END_SIGNATURE], [2, 0], [2, 0], [2, entries.length], [2, entries.length], [4, directorySize], [4, offset], [2, 0],
  ]);
  return Buffer.concat([...bodies, ...directory, end]);
}
