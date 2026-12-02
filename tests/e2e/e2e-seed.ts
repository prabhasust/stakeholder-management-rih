// The identity seed for the end-to-end tests: the fixture seed plus a second hub user, so one test can sign user A out
// and user B in. Synthetic data only. Written once, when Playwright loads its configuration.
import { mkdirSync, writeFileSync } from "node:fs";
import { buildMiniIdentitySeed, miniAccountObjectId } from "../helpers/mini-identity-seed";

type SeedRecord = { itemId: string };

function asUserFive(record: SeedRecord): SeedRecord {
  const text = JSON.stringify(record)
    .replaceAll("DIR-USER-001", "DIR-USER-005")
    .replaceAll("DIR-MEMBER-001", "DIR-MEMBER-005")
    .replaceAll("test.user01@", "test.user05@")
    .replaceAll("Test User 01", "Test User 05")
    .replaceAll("User 01", "User 05")
    .replaceAll(miniAccountObjectId(1), miniAccountObjectId(5));
  return JSON.parse(text) as SeedRecord;
}

/** Writes `.local/e2e/sys-001.json` and returns its path. */
export function writeE2eIdentitySeed(): string {
  const seed = buildMiniIdentitySeed();
  const records = seed.records as SeedRecord[];
  const userOne = records.find((record) => record.itemId === "DIR-USER-001")!;
  const membershipOne = records.find((record) => record.itemId === "DIR-MEMBER-001")!;
  seed.records = [...records, asUserFive(userOne), asUserFive(membershipOne)] as typeof seed.records;
  mkdirSync(".local/e2e", { recursive: true });
  const path = ".local/e2e/sys-001.json";
  writeFileSync(path, JSON.stringify(seed, null, 2));
  return path;
}
