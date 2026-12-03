// T052 (T-CAN-01, T-CAN-02, SC-003; FR-008, FR-009, SIM-DAT-06): the canary sweep through AccessControlledRecords over
// the records mock. Every seeded user lists, pages, asks for changes, exports, searches for each phrase and opens each
// canary-bearing record by id; no canary phrase reaches a user the answer key says may not see its record. The
// hub-wide `sensitive` and `restricted` canaries reach users cleared to their level and no one else.
// The pack's 40 canaries are placed by the generator in interaction items (held by the records store) and in source
// items of other systems; only those the records store holds can reach a user through these routes, and the test
// counts both so a change in placement is seen. Synthetic data only.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { tableOfEntitySet } from "../../connectors/record-store/mapping";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import type { TableName } from "../../packages/canonical-model/types";
import type { AccessControlledRecords } from "../../services/bff/src/access/access-controlled-records";
import { storeTableOf } from "../../services/bff/src/access/access-controlled-records";
import { startAccessRecords, type AccessRecordsWorld } from "../support/access-backend";

interface SeedRecord { itemId: string; mockSeedForm: Record<string, unknown> }
const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
  seededHubUsers: SeededHubUserEntry[];
  accessExpectations: { recordVisibility: Array<{ hubUserId: string; recordId: string; visible: boolean; emptyFields: string[] }> };
};
const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: SeedRecord[] };
const plants = JSON.parse(readFileSync("data/synthetic/generated/plants.json", "utf8")) as { canaries: Array<{ phrase: string; itemId: string }> };
const N2_PHRASE = /CANARY-N2-[A-Z0-9-]+/g;
const HUB_WIDE = 100000003;

interface Canary { phrase: string; table: TableName; id: string; hubWide: boolean }

function canaryOf(record: SeedRecord, phrase: string): Canary {
  const table = tableOfEntitySet(String(record.mockSeedForm["@srih.entitySet"])) as TableName;
  return { phrase, table, id: String(record.mockSeedForm[`${storeTableOf(table)}id`]), hubWide: record.mockSeedForm.srih_scope === HUB_WIDE };
}

const packCanariesInStore = plants.canaries.flatMap((plant) => {
  const record = seed.records.find((candidate) => candidate.itemId === plant.itemId);
  return record ? [canaryOf(record, plant.phrase)] : [];
});
const n2Canaries = seed.records.flatMap((record) => [...new Set(JSON.stringify(record.mockSeedForm).match(N2_PHRASE) ?? [])].map((phrase) => canaryOf(record, phrase)));
const canaries = [...packCanariesInStore, ...n2Canaries];
const tables = [...new Set(seed.records.map((record) => record.mockSeedForm["@srih.entitySet"]))]
  .filter((entitySet): entitySet is string => typeof entitySet === "string")
  .filter((entitySet) => !["srih_settings", "srih_roles", "srih_stakeholdergroups", "srih_documents"].includes(entitySet))
  .map((entitySet) => tableOfEntitySet(entitySet) as TableName);

function visibilityOf(user: SeededHubUserEntry, recordId: string) {
  return key.accessExpectations.recordVisibility.find((row) => row.hubUserId === user.hubUserId && row.recordId === recordId);
}

/** Every reply the user can get on every route, as one text. */
async function everythingSeenBy(records: AccessControlledRecords): Promise<string> {
  const replies: unknown[] = [];
  for (const table of tables) {
    let cursor: string | undefined;
    do {
      const page = await records.list(table, { pageSize: 100, cursor });
      replies.push(page);
      cursor = page.status === "success" ? page.value.nextCursor : undefined;
    } while (cursor);
    replies.push(await records.changesSince(table), await records.exportRows(table, { pageSize: 100 }));
  }
  for (const canary of canaries) replies.push(await records.search(canary.phrase), await records.read(canary.table, canary.id));
  return JSON.stringify(replies);
}

let world: AccessRecordsWorld;
beforeAll(async () => { world = await startAccessRecords(); });
afterAll(async () => { await world.close(); });

describe("T-CAN-01 and T-CAN-02 the canary sweep (SC-003)", () => {
  it("has the canaries in place before any user is checked", () => {
    expect(plants.canaries).toHaveLength(40);
    // The pack's canaries the records store holds, and the 12 N2 and 2 hub-wide canaries of the records seed.
    expect(packCanariesInStore.length).toBeGreaterThan(0);
    expect(n2Canaries.filter((canary) => !canary.hubWide)).toHaveLength(12);
    expect(n2Canaries.filter((canary) => canary.hubWide)).toHaveLength(2);
  });

  it("returns no canary phrase to a user who may not see its record, on any route; hub-wide ones reach cleared users", async () => {
    const leaks: string[] = [];
    const missing: string[] = [];
    for (const user of key.seededHubUsers) {
      const seen = await everythingSeenBy(world.recordsFor(user));
      for (const canary of canaries) {
        const visibility = visibilityOf(user, canary.id);
        const mayFind = visibility?.visible === true && visibility.emptyFields.length === 0;
        if (!visibility?.visible && seen.includes(canary.phrase)) leaks.push(`${user.personaKey} ${user.hubUserId} ${canary.phrase}`);
        if (canary.hubWide && mayFind && !seen.includes(canary.phrase)) missing.push(`${user.personaKey} ${canary.phrase}`);
      }
    }
    expect(leaks).toEqual([]);
    // The sweep is not vacuous: a cleared user does get the hub-wide canary.
    expect(missing).toEqual([]);
  }, 600_000);
});
