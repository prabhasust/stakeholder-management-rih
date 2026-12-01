// Builds the Local pack in memory once per test file, from the committed inputs and the committed test list.
// Nothing is written to disk.
import { buildLocalPack } from "../../data/synthetic/generate-pack";
import type { BuiltPack } from "../../data/synthetic/generate-pack";

let cached: BuiltPack | undefined;

export function builtLocalPack(): BuiltPack {
  cached ??= buildLocalPack({ fixedSeed: "2026-12-01", configPath: "data/synthetic/config/pack.json" });
  return cached;
}
