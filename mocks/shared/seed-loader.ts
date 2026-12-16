// Synthetic seed loading for FR-008 and FR-011.
// F-004 adds two checks for a seed in the seeds folder: it is at the pack's version (FR-028) and, when the generator gave
// it a `generationId`, a person has recorded an approved review of exactly that seed (FR-033).
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { assertSeedReviewed } from "./seed-review-check";

export interface MockSeed {
  seedName: string;
  marker?: "SIMULATED DATA";
  records?: readonly unknown[];
  questionSet?: readonly unknown[];
  /** The assistant mock's scripted capture proposals, one for each known source (F-020, AST-13). */
  captureProposals?: readonly unknown[];
  /** The assistant mock's scripted briefing lines, one entry for each subject, user, time frame and set of roles (F-030, AST-14). */
  briefingLines?: readonly unknown[];
  packId?: string;
  packVersion?: string;
  targetSysId?: string;
  targetConId?: string;
  /** Set by the directory step on the identity seed only. */
  generationId?: string;
}

export const DEFAULT_SEEDS_FOLDER = "data/synthetic/seeds";
// The pack as generated, which is what every seed was derived from. It is the file the flows mock and the smoke start read too.
const GENERATED_PACK = "data/synthetic/generated/pack.json";

export interface LoadSeedOptions {
  /** Where the seeds are. Tests give a temporary copy; everything else uses the default. */
  seedsFolder?: string;
  /** Where the generation log is. */
  logPath?: string;
  /**
   * Turned off only by the generator's own tests, which load a seed no person has reviewed yet. A test fails if any
   * other file sets it (tests/integration/identity-seed-review.test.ts).
   */
  reviewCheck?: "on" | "off";
}

/** The pack version the seeds must carry: the one of the generated pack. */
export function currentPackVersion(): string {
  return (JSON.parse(readFileSync(GENERATED_PACK, "utf8")) as { packVersion: string }).packVersion;
}

/** Refuses a seed built from another pack version (FR-028). The message names both versions, which are not secrets. */
export function assertSeedPackVersion(seedName: string, seedVersion: string | undefined): void {
  const expected = currentPackVersion();
  if (seedVersion !== expected) {
    throw new Error(`Seed ${seedName} was built from pack version ${seedVersion ?? "(none)"}, but the pack is at pack version ${expected}. Run npm run generate.`);
  }
}

const SIMULATION_SEED_FOLDER = "data/synthetic/generated/simulation";

interface SimulationSeedFile {
  packId: string;
  packVersion: string;
  marker: string;
  items: Array<{
    itemId: string; scope: string; sensitivity: string; dataClass: string;
    realInterfaceForm: unknown; mockSeedForm: unknown; simulatedMarking: boolean; rebasingRuleId: string;
  }>;
}

/** A `sim-` seed is a simulation-cast file; each item becomes a seed record (F-043 FR-032). */
function loadSimulationSeed(seedName: string): MockSeed {
  const seedPath = `${SIMULATION_SEED_FOLDER}/${seedName}.json`;
  if (!existsSync(seedPath)) throw new Error(`Synthetic seed not found: ${seedName}`);
  const file = JSON.parse(readFileSync(seedPath, "utf8")) as SimulationSeedFile;
  if (file.marker !== "SIMULATED DATA") throw new Error("Synthetic seed marker is missing");
  if (!Array.isArray(file.items) || file.items.length === 0) throw new Error("Synthetic seed records are invalid");
  return {
    seedName,
    marker: "SIMULATED DATA",
    packId: file.packId,
    packVersion: file.packVersion,
    // A one-element scope list is the form persona filtering reads.
    records: file.items.map((item) => ({ ...item, scope: [item.scope] })),
  };
}

export interface LoadMockSeedOptions {
  /** When given, a seed built from any other pack version is refused (SYN-SEED-04). */
  expectedPackVersion?: string;
}

/** Returns the date a seed item falls on: the simulation time plus the item's day offset (SYN-TIM-01). */
export function rebaseSeedDate(offsetDays: number, simulationNow: Date): string {
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  return new Date(simulationNow.getTime() + offsetDays * millisecondsPerDay).toISOString();
}

/**
 * Loads only a fixed approved synthetic seed. A seed from another pack version would hold items the pack no longer
 * has (SYN-SEED-04), so `assertSeedPackVersion` refuses it; F-005's records seed relies on the same check.
 */
export function loadMockSeed(seedName: string, options: LoadSeedOptions & LoadMockSeedOptions = {}): MockSeed {
  if (!/^[-A-Za-z0-9]+$/.test(seedName) || seedName.length > 128) {
    throw new Error("Synthetic seed name is invalid");
  }
  if (seedName.startsWith("sim-")) return loadSimulationSeed(seedName);
  const seedsFolder = options.seedsFolder ?? DEFAULT_SEEDS_FOLDER;
  const inSeedsFolder = existsSync(join(seedsFolder, `${seedName}.json`));
  const seedPath = inSeedsFolder ? join(seedsFolder, `${seedName}.json`) : `data/synthetic/${seedName}.json`;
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
  // F-008: a caller may name the pack version it expects; a seed with no recorded version counts as "".
  if (options.expectedPackVersion !== undefined && (seed.packVersion ?? "") !== options.expectedPackVersion) {
    throw new Error("Synthetic seed was built from another pack version");
  }
  if (inSeedsFolder) {
    assertSeedPackVersion(seedName, seed.packVersion);
    if (seed.generationId !== undefined && options.reviewCheck !== "off") assertSeedReviewed(seedPath, seed.generationId, options.logPath);
  }
  return seed;
}
