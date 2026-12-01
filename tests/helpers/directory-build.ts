// Builds the Local pack with its directory step in memory, for the F-004 directory tests. Nothing is written
// except where a test passes a temporary folder. The pack version is read from the pack configuration, never typed.
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildLocalPack, type BuildOptions, type BuiltPack } from "../../data/synthetic/generate-pack";

export const PACK_CONFIG = "data/synthetic/config/pack.json";
export const DIRECTORY_CONFIG = "data/synthetic/config/directory.json";

export const currentPackVersion = (): string => (JSON.parse(readFileSync(PACK_CONFIG, "utf8")) as { packVersion: string }).packVersion;

export const temporaryFolder = (): string => mkdtempSync(join(tmpdir(), "srih-directory-"));

let committed: BuiltPack | undefined;

/** The build from the committed inputs, made once per test file. The log is empty, so the generation is GEN-001. */
export function builtDirectoryPack(): BuiltPack {
  committed ??= buildLocalPack({ fixedSeed: "2026-12-01", configPath: PACK_CONFIG });
  return committed;
}

/** A build with its own log and review folder, so a test can repeat, regenerate and add a review record. */
export function buildWithLog(directory: NonNullable<BuildOptions["directory"]>): BuiltPack {
  return buildLocalPack({ fixedSeed: "2026-12-01", configPath: PACK_CONFIG, directory });
}

/** The identity seed of a build, as written to data/synthetic/seeds/sys-001.json. */
export function identitySeedOf(built: BuiltPack) {
  const seed = built.seeds.find((candidate) => candidate.seedName === "sys-001");
  if (!seed) throw new Error("The build has no sys-001 seed.");
  return seed;
}
