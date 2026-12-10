// The two icons of the Teams package (F-018 FR-026; capture-ports.md section 7), made from the product mark: a rounded
// square with the product's initial "S". No image file and no organisation's logo is used. A PNG is written by hand
// with Node's own compression, so no image library is added.
import { deflateSync } from "node:zlib";

/** The letter "S" as a 5 by 7 grid; "#" is part of the letter. */
const LETTER = [
  ".###.",
  "#...#",
  "#....",
  ".###.",
  "....#",
  "#...#",
  ".###.",
];

type Colour = [red: number, green: number, blue: number, alpha: number];

const WHITE: Colour = [255, 255, 255, 255];
const CLEAR: Colour = [0, 0, 0, 0];

/** Whether a pixel is inside a square of this size whose corners are rounded. */
function isInRoundedSquare(x: number, y: number, size: number, radius: number): boolean {
  const nearestX = Math.min(Math.max(x, radius), size - 1 - radius);
  const nearestY = Math.min(Math.max(y, radius), size - 1 - radius);
  return Math.hypot(x - nearestX, y - nearestY) <= radius;
}

/** Whether a pixel is part of the letter, drawn in the middle with each grid cell `cell` pixels wide. */
function isInLetter(x: number, y: number, size: number, cell: number): boolean {
  const column = Math.floor((x - (size - cell * 5) / 2) / cell);
  const row = Math.floor((y - (size - cell * 7) / 2) / cell);
  return LETTER[row]?.[column] === "#";
}

/** One part of a PNG file: its length, name, content and check sum. */
function chunk(name: string, content: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(name, "ascii"), content]);
  let checkSum = 0xffffffff;
  for (const byte of body) {
    checkSum ^= byte;
    for (let bit = 0; bit < 8; bit++) checkSum = (checkSum >>> 1) ^ (checkSum & 1 ? 0xedb88320 : 0);
  }
  const length = Buffer.alloc(4);
  length.writeUInt32BE(content.length);
  const end = Buffer.alloc(4);
  end.writeUInt32BE((checkSum ^ 0xffffffff) >>> 0);
  return Buffer.concat([length, body, end]);
}

/** A square PNG whose pixels `colourAt` chooses. */
function png(size: number, colourAt: (x: number, y: number) => Colour): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8); // 8 bits a channel, with transparency
  // Each row starts with a 0: its bytes are stored as they are.
  const rows = Array.from({ length: size }, (_, y) => Buffer.from([0, ...Array.from({ length: size }, (_, x) => colourAt(x, y)).flat()]));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** The colour icon, 192 by 192: a white letter on a rounded square of the product's colour. `hex` is "#rrggbb". */
export function colourIcon(hex: string): Buffer {
  const product: Colour = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), 255];
  return png(192, (x, y) => {
    if (!isInRoundedSquare(x, y, 192, 40)) return CLEAR;
    return isInLetter(x, y, 192, 18) ? WHITE : product;
  });
}

/** The outline icon, 32 by 32: Teams asks for white and transparent only. */
export function outlineIcon(): Buffer {
  return png(32, (x, y) => (isInLetter(x, y, 32, 4) ? WHITE : CLEAR));
}
