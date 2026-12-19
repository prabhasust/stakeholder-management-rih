// F-031: the data quality answer key as the door tests read it (data/synthetic/answer-key/data-quality-answer-key.json, FR-026). It is
// written by its own generator from the seed and the access rule, never from the hub's code, so a test that compares a door with it is
// a second reading, not a copy. Test-only: nothing under services/, mocks/ or apps/ imports it.
import { readFileSync } from "node:fs";
import { seedRow, type SeedRow } from "./seed-rows";

const KEY_PATH = "data/synthetic/answer-key/data-quality-answer-key.json";

export type ListId = "reviews-due" | "stale" | "unverified" | "no-steward" | "leaver-handover";
export type RecordTypeName = "person" | "organisation" | "issue" | "position";

export interface KeyCase { caseId: string; recordType: string; recordId: string; scope: string; sensitivity: string }
export interface KeyListItem { caseId: string; reasons: string[] }
export interface KeyPage {
  user: string; view: "mine" | "all" | "none"; refused: boolean; lists: Record<ListId, KeyListItem[]>;
  measures: Record<"completeness" | "currency" | "stewardCoverage" | "unverified", { count: number; total: number; percent: number | null }>;
}
export interface KeyFlag { caseId: string; user: string; visible: boolean; stewardState: string; reviewState: string; staleReasons: string[] }
/** What the directory change of a case (the pack's leaver, mover or rejoiner) must leave the internal person showing. */
export interface KeyDirectoryChange { caseId: string; event: "left" | "moved" | "active"; expectedStatus: "left" | "moved" | "active"; handoverParts: string[] }
export interface DataQualityKey {
  users: Record<string, string>; cases: KeyCase[]; dataQualityPage: KeyPage[]; recordFlags: KeyFlag[]; directoryChanges: KeyDirectoryChange[];
}

let loaded: DataQualityKey | undefined;
export function dataQualityKey(): DataQualityKey {
  loaded ??= JSON.parse(readFileSync(KEY_PATH, "utf8")) as DataQualityKey;
  return loaded;
}

/** The hub user id of a seeded user type (the key's `users`). */
export function keyUser(alias: string): string {
  const found = dataQualityKey().users[alias];
  if (found === undefined) throw new Error(`The data quality key has no user ${alias}.`);
  return found;
}

export function keyCase(caseId: string): KeyCase {
  const found = dataQualityKey().cases.find((one) => one.caseId === caseId);
  if (found === undefined) throw new Error(`The data quality key has no case ${caseId}.`);
  return found;
}

export function keyDirectoryChange(caseId: string): KeyDirectoryChange {
  const found = dataQualityKey().directoryChanges.find((one) => one.caseId === caseId);
  if (found === undefined) throw new Error(`The data quality key has no directory change ${caseId}.`);
  return found;
}

/** The key's page for one user type: in the view asked for, or (no view) the first the key holds, which is the "mine" view. */
export function keyPageOf(alias: string, view?: "mine" | "all"): KeyPage {
  const found = dataQualityKey().dataQualityPage.find((page) => page.user === alias && (view === undefined || page.view === view));
  if (found === undefined) throw new Error(`The data quality key has no page for ${alias}.`);
  return found;
}

// INT: since the 18 Dec base merge the digest key also holds F-022's interactions (DQ-REC-INT-6nnnn), an earlier feature's records.
const TABLE_PREFIX: Record<string, string> = { ORG: "5eed0001", PER: "5eed0002", INT: "5eed0003", ISS: "5eed0006", POS: "5eed0007" };

/**
 * The record a key item names. A planted case has an id of its own; an ordinary record the plan did not plant (a record of an earlier
 * feature that a list also holds) is named `DQ-REC-<table>-<number>`, and its id is that table's prefix and the number (A-13).
 */
export function recordIdOfKeyItem(caseId: string): string {
  const planted = dataQualityKey().cases.find((one) => one.caseId === caseId);
  if (planted) return planted.recordId;
  const match = /^DQ-REC-([A-Z]+)-(\d+)$/.exec(caseId);
  if (!match || TABLE_PREFIX[match[1]] === undefined) throw new Error(`The data quality key item ${caseId} names no record.`);
  return `${TABLE_PREFIX[match[1]]}-0000-4000-8000-${match[2].padStart(12, "0")}`;
}

/** Whether a key item is a planted case (the plan's counts are over those; A-13). */
export const isPlantedCase = (caseId: string): boolean => dataQualityKey().cases.some((one) => one.caseId === caseId);

/** The record ids of a key page's list. */
export const keyListIds = (alias: string, list: ListId, view?: "mine" | "all"): string[] =>
  keyPageOf(alias, view).lists[list].map((item) => recordIdOfKeyItem(item.caseId));

/** The stored steward of a seeded record, from the records seed (undefined when it has none). */
export function seededStewardOf(recordId: string): string | undefined {
  const row: SeedRow | undefined = seedRow(recordId);
  const steward = row?.row._srih_steward_value;
  return typeof steward === "string" ? steward : undefined;
}

/** Four seeded users hold the data steward or S&E lead role; the page's doors are theirs alone (data-model section 10). */
export const PAGE_USER_ALIASES = ["networkSteward", "retailSteward", "leadA", "leadB"] as const;
