// F-042: the rows each CT- test must find, read from `data/synthetic/answer-key/export-expectations.json` (FR-029). Tests read
// the answer key only through here, and only from `tests/` (T-KEY-03); every test that checks seeded records counts its
// cases through `answer-key-cases.ts` and fails on 0 (P10).
import { readFileSync } from "node:fs";
import { contentChecksum } from "../../data/synthetic/export-checksum";
import { canberraDateOf } from "../../packages/commitment-rules/canberra-date";

export interface Expectation {
  kind: string;
  test: string;
  requester?: string;
  target?: string;
  table?: string | null;
  itemId?: string;
  queryName?: string;
  params?: Record<string, unknown>;
  sourceRecordIds?: string[];
  rowIds?: string[];
  retiredRowIds?: string[];
  rowCount?: number;
  rowsByTable?: Record<string, number>;
  contentChecksum?: string;
  notExportableCount?: number;
  notExportableInAudienceCount?: number;
  refusal?: { category: string; ruleId: string };
  refused?: Array<{ sourceRecordId: string; reason: string }>;
  passingFields?: Record<string, string>;
  droppedClasses?: string[];
}

interface ExpectationsFile {
  packVersion: string;
  requesters: Record<string, string>;
  entries: Expectation[];
}

const file = JSON.parse(readFileSync("data/synthetic/answer-key/export-expectations.json", "utf8")) as ExpectationsFile;

/** The seeded hub user id of a requester such as `net-G` or `exec-S`. */
export function requesterId(name: string): string {
  const id = file.requesters[name];
  if (id === undefined) throw new Error(`The answer key names no requester ${name}.`);
  return id;
}

/** Every entry of one CT- test (more than one when the test has an entry for each table). */
export function expectationsFor(test: string): Expectation[] {
  return file.entries.filter((entry) => entry.test === test);
}

export const packVersionOfKey = (): string => file.packVersion;

/**
 * `contentChecksum` of rows a target holds, compared with the key's. The records mock moves the pack by whole days, from T to the
 * Canberra day of the start (`daysFromPackAnchor`), so the anchor for the moved dates is that day: the offsets are the ones the
 * pack says (SYN-TIM-01).
 */
export function contentChecksumOfHeld(rows: ReadonlyArray<{ sourceRecordId: string; sourceTable: string; scope: string; sensitivity: string; fields: Record<string, unknown> }>, simulationNow: Date): string {
  return contentChecksum(rows, canberraDateOf(simulationNow));
}
