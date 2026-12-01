// Catalogue and seed reconciliation for FR-008 and FR-014, and the SYS-010 check of FR-033 (SYN-CHK-15, SYN-CHK-16).
import { readFileSync } from "node:fs";
import { canonicalJson } from "./canonical-json";
import { createSys010Items, reconcileSeedWithPack } from "./derive-seeds";
import type { MockSeed } from "./seed-access";
import type { PackItem, SyntheticDataPack } from "./types";

type PackForReconciliation = Pick<SyntheticDataPack, "packId" | "packVersion" | "items">;

/**
 * The SYS-010 seed holds the audit events and document labels, not the generic pack items, so it is checked
 * against that item set. The set is rebuilt and put into canonical key order, as the seed file is written.
 */
function isSys010SeedReconciled(pack: PackForReconciliation, seed: MockSeed): boolean {
  const expectedItems = JSON.parse(canonicalJson(createSys010Items(pack.items))) as PackItem[];
  return reconcileSeedWithPack({ packId: pack.packId, packVersion: pack.packVersion, items: expectedItems }, seed);
}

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
  let pack: PackForReconciliation | undefined;
  try {
    pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as PackForReconciliation;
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
      if (target.systemId === "SYS-010") {
        if (!isSys010SeedReconciled(pack, seed as MockSeed)) mismatchedTargets.push(seedName);
        continue;
      }
      if (!Array.isArray(seed.records) || seed.records.length !== pack.items.length) mismatchedTargets.push(seedName);
      if (Array.isArray(seed.records)) {
        const packIds = new Set(pack.items.map((item) => item.itemId));
        if (seed.records.some((record) => !record || typeof record.itemId !== "string" || !packIds.has(record.itemId))) {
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
