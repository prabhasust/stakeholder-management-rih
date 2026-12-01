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

export interface LoadMockSeedOptions {
  seedDirectory?: string;
  packFile?: string;
}

const DEFAULT_SEED_DIRECTORY = "data/synthetic/seeds";
const DEFAULT_PACK_FILE = "data/synthetic/generated/pack.json";

/** Returns the date a seed item falls on: the simulation time plus the item's day offset (SYN-TIM-01). */
export function rebaseSeedDate(offsetDays: number, simulationNow: Date): string {
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  return new Date(simulationNow.getTime() + offsetDays * millisecondsPerDay).toISOString();
}

// A seed from another pack version would hold items the pack no longer has (SYN-SEED-04).
function assertSeedMatchesPack(seed: MockSeed, packFile: string): void {
  if (seed.packVersion === undefined || !existsSync(packFile)) return;
  const pack = JSON.parse(readFileSync(packFile, "utf8")) as { packVersion?: string };
  if (pack.packVersion !== undefined && pack.packVersion !== seed.packVersion) {
    throw new Error(
      `Synthetic seed pack version ${seed.packVersion} differs from the pack version ${pack.packVersion}; run npm run generate`,
    );
  }
}

/** Loads only a fixed approved synthetic seed. */
export function loadMockSeed(seedName: string, options: LoadMockSeedOptions = {}): MockSeed {
  if (!/^[-A-Za-z0-9]+$/.test(seedName) || seedName.length > 128) {
    throw new Error("Synthetic seed name is invalid");
  }
  const seedDirectory = options.seedDirectory ?? DEFAULT_SEED_DIRECTORY;
  const seedPath = existsSync(`${seedDirectory}/${seedName}.json`)
    ? `${seedDirectory}/${seedName}.json`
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
  assertSeedMatchesPack(seed, options.packFile ?? DEFAULT_PACK_FILE);
  return seed;
}
