// Catalogue and seed reconciliation for FR-008, FR-014 and F-048 FR-007: a seed holds the items routed to it.
import { readFileSync } from "node:fs";
import { isFaultFixture, reconcileSeedWithPack } from "./derive-seeds";
import { APP_TARGET, DYNAMICS_TARGET, PORTAL_TARGET } from "./f039-items";
import { isOutlookTarget } from "./mail-calendar-forms";
import { MESSAGING_TARGET } from "./messaging-seed";
import type { MockSeed } from "./seed-access";
import type { SyntheticDataPack } from "./types";

interface PackSummary {
  packId: string;
  packVersion: string;
  items: Array<{ itemId: string; seedTargets: string[] }>;
}

interface SeedFile {
  seedName?: string;
  packId?: string;
  packVersion?: string;
  targetSysId?: string;
  targetConId?: string;
  records?: Array<{ itemId?: string; mockSeedForm?: Record<string, unknown> }>;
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
  let pack: PackSummary | undefined;
  try {
    pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as PackSummary;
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
      const seed = JSON.parse(readFileSync(seedPath, "utf8")) as SeedFile;
      if (!pack) {
        mismatchedTargets.push(seedName);
        continue;
      }
      if (seed.seedName !== seedName.toLowerCase()) mismatchedTargets.push(seedName);
      if (seed.packId !== pack.packId || seed.packVersion !== pack.packVersion) mismatchedTargets.push(seedName);
      if (seed.targetSysId !== target.systemId || seed.targetConId !== target.connectorId) mismatchedTargets.push(seedName);
      // A seed holds exactly the items routed to its target; flow runs are routed to SYS-007 (F-012).
      if (!Array.isArray(seed.records) || !hasExactlyTheRoutedItems(seed, pack)) mismatchedTargets.push(seedName);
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

/** Fault fixtures are listed, so they stay out of the comparison (FR-006). */
function hasExactlyTheRoutedItems(seed: SeedFile, pack: PackSummary): boolean {
  // F-017: a mail or calendar seed holds one copy per owner (`SRC-006-U003`), so it is checked against the copies its
  // routed items give, by the same derivation the generator used.
  // F-027: the reports seed is built from the records seed, not from routed items; its own reconcile checks it.
  // F-040: the messaging seed likewise: only the routed messages are records, not the source records routed with them.
  // F-039: the Dynamics 365, portal and Power App seeds are compared by content too, so a hand edit of a value is reported (T-SEED-06).
  const isF039Target = [DYNAMICS_TARGET, PORTAL_TARGET, APP_TARGET].includes(seed.targetSysId ?? "");
  if (isOutlookTarget(seed.targetSysId ?? "") || seed.targetSysId === "SYS-008" || seed.targetSysId === MESSAGING_TARGET || isF039Target) {
    return reconcileSeedWithPack(pack as unknown as SyntheticDataPack, seed as unknown as MockSeed);
  }
  const routed = pack.items.filter((item) => item.seedTargets.includes(seed.targetSysId ?? "")).map((item) => item.itemId).sort();
  const found = (seed.records ?? [])
    .filter((record) => !isFaultFixture({ mockSeedForm: record.mockSeedForm ?? {} }))
    .map((record) => record.itemId ?? "")
    .sort();
  return routed.length === found.length && routed.every((itemId, index) => itemId === found[index]);
}
