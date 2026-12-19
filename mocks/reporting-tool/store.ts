// What one run of the reporting mock holds: the report and dataset of its seed, the rows the last push left in the dataset
// (WM-06), the rows its seed says it may be sent, and the run's test-only settings. A reset builds all of it again from the
// seed: the dataset is empty and the status is `no_data`. Rows live in memory only.
import { loadMockSeed } from "../shared/seed-loader";
import type { WiderLogEntry, WiderRunState } from "../shared/wider-backend-core";

export const SEED_NAME = "sys-026";

/** A row as the reporting tool holds it (contract `ReportRow`). */
export interface HeldReportRow {
  rowId: string;
  sourceTable: string;
  scope: string;
  sensitivity: string;
  fields: Record<string, unknown>;
}

export type ReportStatusValue = "no_data" | "ready" | "refreshing" | "failed";

/** The run settings only a test changes. A reset restores the defaults. */
export interface ReportingRunSettings {
  approvedDataClasses: string[];
  /** The seeded `access.ringFencedScopes`: a row in one of these scopes is never to be received (WM-03). */
  ringFencedScopes: string[];
}

export const DEFAULT_SETTINGS: ReportingRunSettings = { approvedDataClasses: [], ringFencedScopes: ["retail-facing"] };

interface SeedRecord {
  itemId: string;
  realInterfaceForm: { rowId?: string };
  mockSeedForm: { mustExclude?: boolean; reportId?: string; datasetId?: string; fault?: string };
}

export class ReportingState implements WiderRunState {
  public readonly log: WiderLogEntry[] = [];
  public readonly packVersion: string;
  public readonly settings: ReportingRunSettings = structuredClone(DEFAULT_SETTINGS);
  public readonly reportId: string;
  public readonly datasetId: string;
  /** `rowId` of each seed row whose item is `mustExclude: true` (WM-03). */
  public readonly mustExclude = new Set<string>();
  public status: ReportStatusValue = "no_data";
  /** The dataset's rows. A push replaces them all, one per `rowId`. */
  public rows = new Map<string, HeldReportRow>();
  /** How many rows the last push delivered, repeats included. */
  public lastDelivered = 0;

  public constructor(seedsFolder?: string) {
    const seed = loadMockSeed(SEED_NAME, { seedsFolder });
    this.packVersion = seed.packVersion ?? "";
    // The two fault fixtures are not rows: a fault is made when one is switched on.
    const records = (seed.records as SeedRecord[]).filter((record) => record.mockSeedForm.fault === undefined);
    const withReport = records.find((record) => record.mockSeedForm.reportId !== undefined);
    this.reportId = withReport?.mockSeedForm.reportId ?? "RPT-EXEC-001";
    this.datasetId = withReport?.mockSeedForm.datasetId ?? "DS-EXEC-001";
    for (const record of records) if (record.mockSeedForm.mustExclude && record.realInterfaceForm.rowId) this.mustExclude.add(record.realInterfaceForm.rowId);
  }

  /** WM-06: the dataset now holds exactly these rows, and the report is ready when there is one. */
  public replaceRows(rows: readonly HeldReportRow[], delivered: number): void {
    this.rows = new Map(rows.map((row) => [row.rowId, row]));
    this.lastDelivered = delivered;
    this.status = this.rows.size > 0 ? "ready" : "no_data";
  }
}
