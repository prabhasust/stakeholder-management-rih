// F-017 test support: reads the mail and calendar seeds, the pack and the values the implementation notes record, so
// the seed tests take every expected count from a file at run time and never from a literal (tasks feedback 1 item 7).
import { readFileSync } from "node:fs";

export const NOTES_PATH = "specs/017-outlook-mail-and-calendar/implementation-notes.md";

export interface SeedRecord {
  itemId: string;
  ownerUserId: string;
  scope: string;
  sensitivity: string;
  dataClass: string;
  responsiblePersonId: string;
  permittedViewers: string[];
  dateOffset: number;
  plant?: { kind: string; id: string; hiddenFromUserId?: string };
  mockSeedForm: Record<string, unknown>;
  realInterfaceForm: Record<string, unknown>;
  [field: string]: unknown;
}

export interface OutlookSeed {
  marker: string;
  packId: string;
  packVersion: string;
  seedName: string;
  targetSysId: string;
  records: SeedRecord[];
}

export function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

export const readSeed = (name: "sys-002" | "sys-021"): OutlookSeed => readJson<OutlookSeed>(`data/synthetic/seeds/${name}.json`);

export function isFixture(record: { itemId: string }): boolean {
  return record.itemId.startsWith("FAULT-");
}

/** The pack item a seed record copies: the record id without its `-Unnn` owner suffix. */
export function packItemIdOf(recordId: string): string {
  return recordId.replace(/-U\d{3}$/, "");
}

/**
 * A value from the "Base values" table of the implementation notes: the re-read column when T016 filled it, else
 * T004's. The first whole number in the cell is the value.
 */
export function recordedBaseValue(rowStart: string): number {
  const row = readFileSync(NOTES_PATH, "utf8").split("\n").find((line) => line.startsWith(`| ${rowStart}`));
  if (!row) throw new Error(`The notes have no base-value row "${rowStart}"`);
  const [, , atT004, reRead] = row.split("|").map((cell) => cell.trim());
  const cell = reRead && /\d/.test(reRead) ? reRead : atT004;
  const match = /\d+/.exec(cell.replace(/`[^`]*`/g, ""));
  if (!match) throw new Error(`The notes row "${rowStart}" holds no number`);
  return Number(match[0]);
}

/** The pack version the notes record for this feature (T004, refreshed before T016): the version after the arrow. */
export function recordedNewPackVersion(): string {
  const row = readFileSync(NOTES_PATH, "utf8").split("\n").find((line) => line.startsWith("| `packVersion` on the base"));
  if (!row) throw new Error("The notes have no packVersion row");
  const versions = [...row.matchAll(/\*\*(\d+\.\d+\.\d+)\*\*/g)].map((match) => match[1]);
  if (versions.length === 0) throw new Error("The notes packVersion row names no new version in bold");
  return versions[versions.length - 1];
}
