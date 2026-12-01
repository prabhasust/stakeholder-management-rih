// Catalogue and seed reconciliation for FR-008 and FR-014.
import { readFileSync } from "node:fs";
import { selectItemsForTarget } from "./derive-seeds";
import type { PackItem } from "./types";

/** Reads catalogue system and connector identifiers from the repository catalogue. */
export function reconcileCatalogueSeeds(cataloguePath: string, seedPaths: readonly string[]): {
  isReconciled: boolean;
  missingTargets: string[];
  seededTargets: string[];
  mismatchedTargets: string[];
} {
  const catalogue = readFileSync(cataloguePath, "utf8");
  const catalogueTargets = [...catalogue.matchAll(/^\s+- id: (SYS-[0-9]+)[\s\S]*?^\s+connector: "(CON-[0-9]+)"/gm)]
    .map((match) => ({ systemId: match[1], connectorId: match[2] }))
    .filter((target) => target.systemId !== "SYS-011" && target.systemId !== "SYS-012");
  let pack: { packId: string; packVersion: string; items: PackItem[] } | undefined;
  try {
    pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as {
      packId: string;
      packVersion: string;
      items: PackItem[];
    };
  } catch {
    pack = undefined;
  }
  const systemIds = catalogueTargets.map((target) => target.systemId);
  const seedNames = seedPaths.map((path) => path.match(/(sys-[0-9]+)\.json$/)?.[1]?.toUpperCase()).filter((value): value is string => Boolean(value));
  const missingTargets = systemIds.filter((systemId) => !seedNames.includes(systemId));
  const mismatchedTargets: string[] = [];
  for (const seedPath of seedPaths) {
    const seedName = seedPath.match(/(sys-[0-9]+)\.json$/)?.[1]?.toUpperCase();
    if (!seedName) {
      mismatchedTargets.push(seedPath);
      continue;
    }
    const target = catalogueTargets.find((entry) => entry.systemId === seedName);
    if (!target) {
      mismatchedTargets.push(seedName);
      continue;
    }
    try {
      const seed = JSON.parse(readFileSync(seedPath, "utf8")) as {
        seedName?: string;
        packId?: string;
        packVersion?: string;
        targetSysId?: string;
        targetConId?: string;
        records?: Array<{ itemId?: string }>;
      };
      if (!pack) {
        mismatchedTargets.push(seedName);
        continue;
      }
      if (seed.seedName !== seedName.toLowerCase()) mismatchedTargets.push(seedName);
      if (seed.packId !== pack.packId || seed.packVersion !== pack.packVersion) mismatchedTargets.push(seedName);
      if (seed.targetSysId !== target.systemId || seed.targetConId !== target.connectorId) mismatchedTargets.push(seedName);
      // A target holds the pack items chosen for it (ADR-004), plus the fault fixtures SYS-006 alone has.
      const selected = selectItemsForTarget(target.systemId, pack.items);
      const faultFixtureCount = Array.isArray(seed.records)
        ? seed.records.filter((record) => record?.itemId?.startsWith("FAULT-SYS006-")).length
        : 0;
      if (!Array.isArray(seed.records) || seed.records.length - faultFixtureCount !== selected.length) mismatchedTargets.push(seedName);
      if (Array.isArray(seed.records)) {
        const packIds = new Set(selected.map((item) => item.itemId));
        if (seed.records.some((record) => !record || typeof record.itemId !== "string"
          || (!packIds.has(record.itemId) && !record.itemId.startsWith("FAULT-SYS006-")))) {
          mismatchedTargets.push(seedName);
        }
      }
    } catch {
      mismatchedTargets.push(seedName);
    }
  }
  return {
    isReconciled: missingTargets.length === 0 && mismatchedTargets.length === 0,
    missingTargets,
    seededTargets: seedNames,
    mismatchedTargets: [...new Set(mismatchedTargets)],
  };
}
