// What one run of the warehouse mock holds: the loads it has received (rows per `loadId`, WM-05), the rows its seed says it may
// be sent, and the run's test-only settings. A reset builds all of it again from the seed (SIM-MCK-06). No value is
// ever written to a log; the rows live only here, in memory.
import { loadMockSeed, rebaseSeedDate } from "../shared/seed-loader";
import type { WiderLogEntry, WiderRunState } from "../shared/wider-backend-core";
import type { SeededRowMarks } from "./rules";

export const SEED_NAME = "sys-016";

/** A row as the warehouse holds it (contract `WarehouseRow`). */
export interface HeldRow {
  sourceRecordId: string;
  sourceTable: string;
  scope: string;
  sensitivity: string;
  loadTime: string;
  fields: Record<string, unknown>;
}

export interface HeldLoad {
  status: "complete" | "failed";
  rows: Map<string, HeldRow>;
  /** How many rows were delivered, repeats included (`duplicate` delivers the last one twice). */
  delivered: number;
}

/** The run settings only a test changes (mock specification section 3). A reset restores the defaults. */
export interface WarehouseRunSettings {
  approvedDataClasses: string[];
  failAfterRows?: number;
  reconciliationFault?: "extra_row" | "changed_value";
  /** The seeded `access.ringFencedScopes`: a row in one of these scopes is never to be received (WM-03). */
  ringFencedScopes: string[];
}

export const DEFAULT_SETTINGS: WarehouseRunSettings = { approvedDataClasses: [], ringFencedScopes: ["retail-facing"] };

/** One item of the seed: a row the mock may be sent, with the date its offset gives at this run's start (T-SEED-04). */
export interface SeedItem {
  itemId: string;
  sourceRecordId: string;
  mustExclude: boolean;
  plantId?: string;
  /** The item's day offset from T, re-based to the run's day. */
  datedAt: string;
}

interface SeedRecord {
  itemId: string;
  dateOffset: number;
  realInterfaceForm: { sourceRecordId?: string };
  mockSeedForm: { mustExclude?: boolean; plantId?: string; fault?: string };
}

export class WarehouseState implements WiderRunState {
  public readonly log: WiderLogEntry[] = [];
  public readonly packVersion: string;
  public readonly settings: WarehouseRunSettings = structuredClone(DEFAULT_SETTINGS);
  public readonly loads = new Map<string, HeldLoad>();
  public readonly seedItems: SeedItem[] = [];
  public readonly marks: SeededRowMarks;

  public constructor(simulationNow: Date, seedsFolder?: string) {
    const seed = loadMockSeed(SEED_NAME, { seedsFolder });
    this.packVersion = seed.packVersion ?? "";
    const mustExclude = new Set<string>();
    // The two fault fixtures are not rows: a fault is made when one is switched on.
    for (const record of (seed.records as SeedRecord[]).filter((candidate) => candidate.mockSeedForm.fault === undefined)) {
      const sourceRecordId = record.realInterfaceForm.sourceRecordId ?? "";
      if (record.mockSeedForm.mustExclude) mustExclude.add(sourceRecordId);
      this.seedItems.push({
        itemId: record.itemId, sourceRecordId, mustExclude: record.mockSeedForm.mustExclude === true,
        plantId: record.mockSeedForm.plantId, datedAt: rebaseSeedDate(record.dateOffset, simulationNow),
      });
    }
    this.marks = { mustExclude };
  }

  /** WM-05: the same `loadId` replaces that load's rows. */
  public hold(loadId: string, status: HeldLoad["status"], rows: readonly HeldRow[]): void {
    this.loads.set(loadId, { status, rows: new Map(rows.map((row) => [row.sourceRecordId, row])), delivered: rows.length });
  }
}
