// Synthetic seed loading for FR-008 and FR-011.
import { readFileSync, existsSync } from "node:fs";

export interface MockSeed {
  seedName: string;
  marker?: "SIMULATED DATA";
  records?: readonly unknown[];
  questionSet?: readonly unknown[];
  packId?: string;
  packVersion?: string;
  targetSysId?: string;
  targetConId?: string;
}

/** Loads only a fixed approved synthetic seed. */
export function loadMockSeed(seedName: string): MockSeed {
  if (!/^[-A-Za-z0-9]+$/.test(seedName) || seedName.length > 128) {
    throw new Error("Synthetic seed name is invalid");
  }
  const seedPath = existsSync(`data/synthetic/seeds/${seedName}.json`)
    ? `data/synthetic/seeds/${seedName}.json`
    : `data/synthetic/${seedName}.json`;
  if (!existsSync(seedPath)) {
    throw new Error(`Synthetic seed not found: ${seedName}`);
  }
  const seed = JSON.parse(readFileSync(seedPath, "utf8")) as MockSeed;
  if (seed.seedName !== seedName) {
    throw new Error("Synthetic seed name does not match the fixed seed");
  }
  if (seed.marker !== undefined && seed.marker !== "SIMULATED DATA") {
    throw new Error("Synthetic seed marker is missing");
  }
  if (!Array.isArray(seed.records) || seed.records.length === 0) {
    throw new Error("Synthetic seed records are invalid");
  }
  return seed;
}
