// F-017 test support: reads the mail and calendar seeds, the pack and the values the implementation notes record, so
// the seed tests take every expected count from a file at run time and never from a literal (tasks feedback 1 item 7).
import { readFileSync } from "node:fs";
import { directoryRecordsOfSeed } from "../../data/synthetic/derive-seeded-hub-users";
import type { MockSeed } from "../../data/synthetic/seed-access";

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

/** The hub account kinds the generator turns into seeded hub users (`derive-seeded-hub-users.ts`). */
const HUB_ACCOUNT_KINDS = new Set(["hub_user_active", "no_hub_group"]);

/**
 * The number of engager hub accounts, counted from the identity seed (`sys-001`) through the generator's own
 * `directoryRecordsOfSeed`, the input the generator derives the seeded hub users from. Mid-build decision 3 replaced
 * the read of the notes' "Base values" table with this.
 */
export function engagerAccountCount(): number {
  const identitySeed = readJson<MockSeed>("data/synthetic/seeds/sys-001.json");
  return directoryRecordsOfSeed(identitySeed)
    .filter((record) => record.itemKind === "user" && HUB_ACCOUNT_KINDS.has(record.accountKind ?? ""))
    .filter((record) => (record.personaKey ?? record.storylineRole) === "engager").length;
}

/**
 * The pack version the notes record for this feature (T004, refreshed before T016): the version after the arrow.
 * Kept as a notes read: mid-build decision 2 leaves the version to the coordinator at the code gate, and the two
 * version tests that use it are to stay failing until then.
 */
export function recordedNewPackVersion(): string {
  const row = readFileSync(NOTES_PATH, "utf8").split("\n").find((line) => line.startsWith("| `packVersion` on the base"));
  if (!row) throw new Error("The notes have no packVersion row");
  const versions = [...row.matchAll(/\*\*(\d+\.\d+\.\d+)\*\*/g)].map((match) => match[1]);
  if (versions.length === 0) throw new Error("The notes packVersion row names no new version in bold");
  return versions[versions.length - 1];
}
