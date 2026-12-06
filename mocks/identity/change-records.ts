// Loads the planned directory changes (`sys-001-changes.json`, pack 2.5.0; FR-017, FR-023; data-model.md §2).
// Like the identity seed, a change-records file in the seeds folder is used only once a person has recorded an approved
// review of that exact file (F-004 FR-033): the check is the control itself, not a test aid. A file outside the folder,
// such as a test's own, needs no review.
import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import type { ChangeRecordsFile } from "../../data/synthetic/directory/generate-directory-changes";
import { DEFAULT_GENERATION_LOG, assertSeedReviewed } from "../shared/seed-review-check";

export const DEFAULT_CHANGE_RECORDS_PATH = "data/synthetic/seeds/sys-001-changes.json";
const DEFAULT_SEEDS_FOLDER = "data/synthetic/seeds";

/** Where the review check looks. Tests give a temporary folder and log; everything else uses the repository's. */
export interface ChangeRecordsChecks {
  seedsFolder?: string;
  logPath?: string;
}

export class ChangeRecordsRefused extends Error {}

const isInside = (folder: string, path: string): boolean => {
  const fromFolder = relative(resolve(folder), resolve(path));
  return fromFolder !== "" && !fromFolder.startsWith("..");
};

/** Reads the file and, when it is the pack's own, refuses it without an approved review. Throws SeedReviewRefused. */
export function loadChangeRecords(path: string = DEFAULT_CHANGE_RECORDS_PATH, checks: ChangeRecordsChecks = {}): ChangeRecordsFile {
  let file: ChangeRecordsFile;
  try {
    file = JSON.parse(readFileSync(path, "utf8")) as ChangeRecordsFile;
  } catch {
    throw new ChangeRecordsRefused("The change records could not be read.");
  }
  if (file.seedName !== "sys-001-changes" || file.simulated !== true || !Array.isArray(file.changes)) {
    throw new ChangeRecordsRefused("The file is not a simulated change-records seed.");
  }
  if (isInside(checks.seedsFolder ?? DEFAULT_SEEDS_FOLDER, path)) {
    assertSeedReviewed(path, file.generation.reviewRecordId, checks.logPath ?? DEFAULT_GENERATION_LOG, "changeRecordGenerations");
  }
  return file;
}
