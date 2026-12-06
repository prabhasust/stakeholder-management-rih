// QuickXorHash: the content hash SharePoint gives a file (`file.hashes.quickXorHash`). The documents mock serves it, and
// the connector uses it in one place: a repeated store (store-once.ts) compares the hash of the file already there with
// the hash of the bytes it was asked to store, so "same bytes, stored by an earlier try" is told from "a different file
// with the same name" (FR-010, DS-08). The download path checks no hash. The algorithm follows
// Microsoft's published description [Confirm in sandbox, DEC-F007-11]: each byte is XORed into a 160-bit block at a
// position that moves 11 bits per byte and wraps round; the file length is then XORed into the last 8 bytes.
// No dependency is added for it (plan: no new packages).

const WIDTH_IN_BITS = 160;
const SHIFT_PER_BYTE = 11;
const BLOCK_BYTES = WIDTH_IN_BITS / 8;
const LENGTH_BYTES = 8;

/** Returns the base64 QuickXorHash of the bytes. */
export function quickXorHash(bytes: Uint8Array): string {
  const block = new Uint8Array(BLOCK_BYTES);
  for (let index = 0; index < bytes.length; index += 1) {
    const value = bytes[index];
    if (value === 0) continue;
    // Where this byte's lowest bit lands in the 160-bit block; its eight bits follow, wrapping at bit 160.
    const startBit = (index * SHIFT_PER_BYTE) % WIDTH_IN_BITS;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((value >> bit) & 1) {
        const position = (startBit + bit) % WIDTH_IN_BITS;
        block[position >> 3] ^= 1 << (position & 7);
      }
    }
  }
  // The length, as 8 little-endian bytes, is XORed into the last 8 bytes of the block.
  let length = BigInt(bytes.length);
  for (let index = 0; index < LENGTH_BYTES; index += 1) {
    block[BLOCK_BYTES - LENGTH_BYTES + index] ^= Number(length & 0xffn);
    length >>= 8n;
  }
  return Buffer.from(block).toString("base64");
}
