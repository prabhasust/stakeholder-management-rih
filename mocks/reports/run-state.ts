// What one run of the reports mock holds (F-027 mock specification "Seed and start", "State per run"): the seed's report,
// rows and row rules, the last refresh, and the two logs. A reset builds it again from the seed (RPT-12).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import type { MockRequestLogEntry } from "../shared/request-log";
import { loadMockSeed } from "../shared/seed-loader";
import type { RowRule } from "./row-rules";

export const SEED_NAME = "sys-008";
const SEED_SCHEMA_PATH = "specs/027-dashboards-and-role-based/contracts/reports-seed.schema.json";
const MILLISECONDS_PER_MINUTE = 60_000;
/** The seed holds these columns as minutes from T (SYN-TIM-01); the first two are served as a date with its time. */
const DATE_TIME_COLUMN = /\[(occurredOn|escalatedOn)\]$/;
const DATE_ONLY_COLUMN = /\[(dueDate|raisedOn)\]$/;
/** The longest the logs grow; the oldest entries go first. */
const LOG_LIMIT = 2000;

/** A row as the reporting service returns it: keyed `"<Table>[<column>]"`. */
export type VendorRow = Record<string, string | number | null>;

export interface SeedReport {
  groupId: string;
  reportId: string;
  datasetId: string;
  name: string;
  lastRefreshOffsetMinutes: number;
  lastRefreshStatus: "Completed";
}

interface ReportsSeed {
  report: SeedReport;
  rowRules: RowRule[];
  records: Array<{ realInterfaceForm: VendorRow; mockSeedForm: { table: string; fault?: string } }>;
}

/** One line of the status view: who asked what, and what came of it. Never a row's content (P-02, RPT-09). */
export interface ReportsRequestEntry {
  at: string;
  viewerId: string;
  requestId: string;
  operation: string;
  report: string;
  table: string | null;
  outcome: string;
  rowCount: number;
  faultMode: string;
}

/** Reads the seed, refusing one of another pack version (RPT-12) or one that does not fit the reports profile. */
export function loadReportsSeed(seedsFolder?: string): ReportsSeed {
  const seed = loadMockSeed(SEED_NAME, { seedsFolder });
  const ajv = new Ajv2020({ strict: true, allowUnionTypes: true, allErrors: true });
  ajv.addKeyword({ keyword: "x-data-class", schemaType: "string" });
  addFormats(ajv);
  const fitsProfile = ajv.compile(JSON.parse(readFileSync(SEED_SCHEMA_PATH, "utf8")) as object);
  if (!fitsProfile(seed)) throw new Error(`Seed ${SEED_NAME} does not fit the reports profile at ${fitsProfile.errors?.[0]?.instancePath || "/"}.`);
  return seed as unknown as ReportsSeed;
}

/** The run's day at midnight UTC is T. The records mock shifts its dates by the same whole days. */
function rebased(row: VendorRow, simulationNow: Date): VendorRow {
  const startOfRunDay = Date.UTC(simulationNow.getUTCFullYear(), simulationNow.getUTCMonth(), simulationNow.getUTCDate());
  return Object.fromEntries(Object.entries(row).map(([key, value]) => {
    const isDateOnly = DATE_ONLY_COLUMN.test(key);
    if (typeof value !== "number" || !(isDateOnly || DATE_TIME_COLUMN.test(key))) return [key, value];
    const instant = new Date(startOfRunDay + value * MILLISECONDS_PER_MINUTE).toISOString();
    return [key, isDateOnly ? instant.slice(0, 10) : instant];
  }));
}

export class ReportsRunState {
  public readonly report: SeedReport;
  public readonly rowRules: readonly RowRule[];
  /** A test-only route may change the status for this run (RPT-08). */
  public refresh: { status: "Completed" | "Failed"; endTime: string };
  public readonly requests: ReportsRequestEntry[] = [];
  public readonly fieldLog: MockRequestLogEntry[] = [];
  private readonly rowsByTable = new Map<string, VendorRow[]>();

  public constructor(seed: ReportsSeed, public readonly simulationNow: Date) {
    this.report = seed.report;
    this.rowRules = seed.rowRules;
    const endTime = new Date(simulationNow.getTime() + seed.report.lastRefreshOffsetMinutes * MILLISECONDS_PER_MINUTE);
    this.refresh = { status: seed.report.lastRefreshStatus, endTime: endTime.toISOString() };
    // The two fault fixtures are not rows of the dataset; a fault is made when one is switched on.
    for (const record of seed.records.filter((candidate) => candidate.mockSeedForm.fault === undefined)) {
      const rows = this.rowsByTable.get(record.mockSeedForm.table) ?? [];
      rows.push(rebased(record.realInterfaceForm, simulationNow));
      this.rowsByTable.set(record.mockSeedForm.table, rows);
    }
  }

  public rowsOf(table: string): readonly VendorRow[] {
    return this.rowsByTable.get(table) ?? [];
  }

  public log(request: ReportsRequestEntry, fields: MockRequestLogEntry): void {
    this.requests.push(request);
    this.fieldLog.push(fields);
    if (this.requests.length > LOG_LIMIT) this.requests.shift();
    if (this.fieldLog.length > LOG_LIMIT) this.fieldLog.shift();
  }
}
