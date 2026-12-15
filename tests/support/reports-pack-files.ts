// F-027: the committed pack files the reports seed tests read, and the fixed viewer keys of A-05. A test reads the
// committed files, not a fresh build, because the seed and the answer key are what the mock and the other tests load.
import { readFileSync } from "node:fs";
import type { MockSeed, MockSeedItem } from "../../data/synthetic/seed-access";
import type { PlantsFile } from "../../data/synthetic/test-plants";

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

export const REPORTS_SEED_PATH = "data/synthetic/seeds/sys-008.json";
export const REPORTS_KEY_PATH = "data/synthetic/answer-key/reports-answer-key.json";

export const reportsSeed = () => readJson<MockSeed>(REPORTS_SEED_PATH);
export const recordsSeed = () => readJson<MockSeed>("data/synthetic/seeds/sys-006.json");
export const packPlants = () => readJson<PlantsFile>("data/synthetic/generated/plants.json");
export const packConfig = () => readJson<{ packVersion: string; packId: string; calendarAnchorT: string }>("data/synthetic/config/pack.json");

export interface ReportsKeyItem {
  seedItemId: string;
  itemKind: string;
  table?: string;
  seededBackends: Array<{ sysId: string; itemId: string }>;
  plantStatements?: string[];
  visibleTo?: string;
  hiddenFrom?: string;
  fault?: string;
  expectedFaultOutcome?: string;
  connectorTests: Array<{ testId: string; expectedByViewer: Record<string, "returned" | "not-returned"> }>;
}
export interface ReportsKeyFigure {
  view: string;
  viewer: string;
  filterCaseId: string;
  outcome: "view" | "refused";
  figures?: Record<string, number>;
  keyRelationshipOrder?: string[];
  escalatedOrder?: string[];
  leftOut?: number;
}
export interface ReportsKey {
  packVersion: string;
  viewers: Record<string, string>;
  filterCases: Array<{ filterCaseId: string; role?: string; topic?: string; organisation?: string; owner?: string; fromOffsetDays?: number; toOffsetDays?: number }>;
  items: ReportsKeyItem[];
  figures: ReportsKeyFigure[];
}
export const reportsKey = () => readJson<ReportsKey>(REPORTS_KEY_PATH);

/** The columns of a seed row, by table. */
export const columnsOf = (row: MockSeedItem) => row.mockSeedForm.columns as Record<string, string | number | null>;
export const tableOf = (row: MockSeedItem) => String(row.mockSeedForm.table);
export const isFixtureRow = (row: MockSeedItem) => typeof row.mockSeedForm.faultFixtureId === "string";
export const ordinaryRows = (seed: MockSeed) => seed.records.filter((row) => !isFixtureRow(row));
