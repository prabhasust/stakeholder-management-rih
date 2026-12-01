// Seeded random stream for FR-004: the same fixed seed and person always give the same draws.
import { createHash } from "node:crypto";

/** Returns a function that gives numbers from 0 up to (not including) 1, one stream per person. */
export function createSeededRandom(fixedSeed: string, personId: string): () => number {
  // The first 32 bits of the SHA-256 of the seed and person start the stream.
  let state = createHash("sha256").update(`${fixedSeed}|${personId}`).digest().readUInt32BE(0);
  return () => {
    // mulberry32: a small 32-bit generator, enough for picking names.
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Picks one entry of a list using the stream. */
export function pickFrom<T>(next: () => number, entries: readonly T[]): T {
  return entries[Math.floor(next() * entries.length)];
}
