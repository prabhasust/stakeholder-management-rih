// The pack identity as the configuration holds it, so a test never carries a pack version of its own.
import { readFileSync } from "node:fs";
import { HELD_AT_REVIEWED_VERSION } from "../../data/synthetic/held-seeds";

const config = JSON.parse(readFileSync("data/synthetic/config/pack.json", "utf8")) as { packId: string; packVersion: string };

export const PACK_ID = config.packId;
export const PACK_VERSION = config.packVersion;

/**
 * The version a seed file must name: the pack's, except the seeds held at their reviewed generation
 * (data/synthetic/held-seeds.ts). Accepts "sys-001" or "sys-001.json".
 */
export function expectedSeedVersion(seedFile: string): string {
  return HELD_AT_REVIEWED_VERSION[seedFile.replace(/\.json$/, "")] ?? PACK_VERSION;
}
