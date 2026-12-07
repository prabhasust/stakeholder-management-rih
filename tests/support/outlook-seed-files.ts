// F-017 test support: reads the mail and calendar seeds and the identity seed, so the seed tests take every expected
// count from data at run time and never from a literal (tasks feedback 1 item 7) or from the implementation notes
// (pr feedback 1 item d). The pack version is not read here: the two version tests assert the version that
// tests/helpers/pack-version.ts works out from the base (the F-014 pattern, code gate decision 2, pr feedback 2).
import { readFileSync } from "node:fs";
import { directoryRecordsOfSeed } from "../../data/synthetic/derive-seeded-hub-users";
import type { MockSeed } from "../../data/synthetic/seed-access";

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
