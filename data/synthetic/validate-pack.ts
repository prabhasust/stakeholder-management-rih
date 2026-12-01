// F-003 pack validation entry point for FR-004, FR-006 and FR-010.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { reconcileCatalogueSeeds } from "./reconcile-seeds";
import { validatePackSafety } from "./validate-safety";
import type { SyntheticDataPack } from "./types";

/** Validates a generated pack and catalogue reconciliation. */
export function validatePack(packPath: string, cataloguePath: string): { isValid: boolean; reasons: string[] } {
  if (!existsSync(packPath)) return { isValid: false, reasons: ["pack path is missing"] };
  const pack = JSON.parse(readFileSync(packPath, "utf8")) as SyntheticDataPack;
  const safety = validatePackSafety(pack);
  const seedPaths = existsSync("data/synthetic/seeds")
    ? readdirSync("data/synthetic/seeds").filter((name) => name.endsWith(".json")).map((name) => `data/synthetic/seeds/${name}`)
    : [];
  const reconciliation = reconcileCatalogueSeeds(cataloguePath, seedPaths);
  const reasons = [...safety.reasons];
  if (!reconciliation.isReconciled) reasons.push(`missing seeds: ${reconciliation.missingTargets.join(", ")}`);
  if (reconciliation.mismatchedTargets.length > 0) {
    reasons.push(`mismatched seeds: ${reconciliation.mismatchedTargets.join(", ")}`);
  }
  if (pack.review.status !== "pending" && pack.review.status !== "approved") reasons.push("invalid pack review status");
  return { isValid: reasons.length === 0, reasons };
}

const args = process.argv.slice(2);
if (process.argv[1]?.endsWith("validate-pack.ts")) {
  const packFile = `${args[args.indexOf("--pack") + 1]}/pack.json`;
  const cataloguePath = args[args.indexOf("--catalogue") + 1];
  const result = validatePack(packFile, cataloguePath);
  if (!result.isValid) {
    process.stderr.write(`Pack validation failed: ${result.reasons.join("; ")}\n`);
    process.exit(1);
  }
  process.stdout.write("Pack validation passed; showcase remains pending\n");
}
